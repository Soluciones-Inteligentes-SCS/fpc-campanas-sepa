'use client';

import React, { useEffect, useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import { AuthUser, ImportStatusMessage, ViewKey } from '../types/campanas.types';
import {
  FALLBACK_UBIGEO,
  normGeo,
  toTitleCaseGeo,
} from '../utils/campana.utils';
import {
  exportBeneficiariosToExcel,
  normalizeResultadoCell,
  normalizeSiNoCell,
} from '../utils/excel.utils';
import {
  API_BASE,
  apiFetchBootstrap,
  apiFetchEstablecimientos,
  apiGetSession,
  apiLogout,
  authFetch,
} from '../services/campanasApi';
import { LoginView } from '../components/auth/LoginView';
import { HeaderMasthead } from '../components/layout/HeaderMasthead';
import { DashboardView } from '../components/views/DashboardView';
import { CampanasView } from '../components/views/CampanasView';
import { BeneficiariosView } from '../components/views/BeneficiariosView';
import { MapasView } from '../components/views/MapasView';
import { MantenimientoView } from '../components/views/MantenimientoView';
import { CampanaFormModal } from '../components/modals/CampanaFormModal';
import { CampanaDetailModal } from '../components/modals/CampanaDetailModal';
import { SurveyPreviewModal } from '../components/modals/SurveyPreviewModal';
import { BeneficiarioEditModal } from '../components/modals/BeneficiarioEditModal';
import { ImportBeneficiariosModal } from '../components/modals/ImportBeneficiariosModal';

export default function FpcCampanasPortal() {
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [activeView, setActiveView] = useState<ViewKey>('dashboard');
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);

  // Catálogo dinámico de establecimientos del Mapa Didáctico por clave "REGION|PROVINCIA"
  const [centrosCache, setCentrosCache] = useState<Record<string, any[]>>({});

  // Filtros - Campañas
  const [buscarCampana, setBuscarCampana] = useState('');
  const [filtroTipoCampana, setFiltroTipoCampana] = useState('Todos los tipos');

  // Filtros - Beneficiarios
  const [filtroCampanaBen, setFiltroCampanaBen] = useState('ALL');
  const [filtroTextoBen, setFiltroTextoBen] = useState('');
  const [filtroEstadoBen, setFiltroEstadoBen] = useState('Todos los estados');
  const [selectedSepaIds, setSelectedSepaIds] = useState<string[]>([]);

  // Modales
  const [campanaModalOpen, setCampanaModalOpen] = useState(false);
  const [editingCampana, setEditingCampana] = useState<any>(null);
  const [detalleCampana, setDetalleCampana] = useState<any>(null);
  const [detalleTab, setDetalleTab] = useState<'resumen' | 'actividades'>('resumen');
  const [previewSurvey, setPreviewSurvey] = useState<any>(null);

  const [editingRecord, setEditingRecord] = useState<any>(null);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [parsedImportRows, setParsedImportRows] = useState<any[]>([]);
  const [importFileName, setImportFileName] = useState<string>('');
  const [importStatusMsg, setImportStatusMsg] =
    useState<ImportStatusMessage | null>(null);

  async function fetchBootstrap() {
    try {
      const json = await apiFetchBootstrap();
      setData(json);
    } catch (e: any) {
      if (e?.message === 'UNAUTHORIZED') {
        setAuthUser(null);
      } else {
        console.error('Error connecting to backend:', e);
      }
    } finally {
      setLoading(false);
    }
  }

  async function ensureCentrosForLocation(region?: string, provincia?: string) {
    if (!region) return;
    const key = `${normGeo(region)}|${normGeo(provincia || '')}`;
    if (centrosCache[key]) return;
    try {
      const json = await apiFetchEstablecimientos(region, provincia);
      if (json && Array.isArray(json.establecimientos)) {
        setCentrosCache((prev) => ({ ...prev, [key]: json.establecimientos }));
      }
    } catch {
      // Fallback silencioso a store.centrosSalud
    }
  }

  useEffect(() => {
    (async () => {
      try {
        const session = await apiGetSession();
        if (session?.authenticated && session?.user) {
          setAuthUser(session.user);
          await fetchBootstrap();
        }
      } catch {
        // Not authenticated
      } finally {
        setAuthChecking(false);
        setLoading(false);
      }
    })();
  }, []);

  const store = data?.store;
  useEffect(()=>setSelectedSepaIds([]),[filtroCampanaBen,filtroEstadoBen,filtroTextoBen]);
  useEffect(()=>{
    if (!authUser || !data?.sync?.configured) return;
    const pending=store?.records.some((r:any)=>['QUEUED','SENDING'].includes(r.delivery));
    const id=setTimeout(()=>{if(!document.hidden) void fetchBootstrap();},pending?7000:300000);
    const visible=()=>{if(!document.hidden) void fetchBootstrap()};
    document.addEventListener('visibilitychange',visible);
    return ()=>{clearTimeout(id);document.removeEventListener('visibilitychange',visible)};
  },[data,authUser]);

  // Unifica el Ubigeo curado con las 25 regiones, 196 provincias y 1,874 distritos del Mapa Didáctico
  const ubigeoTree = useMemo(() => {
    const merged: Record<string, Record<string, string[]>> =
      structuredClone(FALLBACK_UBIGEO);
    const mapUbigeo = data?.ubigeoMapa;
    if (!mapUbigeo) return merged;

    const findKey = (obj: Record<string, any>, candidate: string) =>
      Object.keys(obj).find((k) => normGeo(k) === normGeo(candidate));

    for (const [depRaw, provObj] of Object.entries<any>(mapUbigeo)) {
      const depKey = findKey(merged, depRaw) || toTitleCaseGeo(depRaw);
      if (!merged[depKey]) merged[depKey] = {};

      for (const [provRaw, distList] of Object.entries<string[]>(provObj || {})) {
        const provKey =
          findKey(merged[depKey], provRaw) || toTitleCaseGeo(provRaw);
        if (!merged[depKey][provKey]) merged[depKey][provKey] = [];
        const existingNorm = new Set(merged[depKey][provKey].map(normGeo));

        for (const dRaw of distList || []) {
          if (!existingNorm.has(normGeo(dRaw))) {
            merged[depKey][provKey].push(toTitleCaseGeo(dRaw));
            existingNorm.add(normGeo(dRaw));
          }
        }
      }
    }
    return merged;
  }, [data?.ubigeoMapa]);

  const regionesDisponibles = useMemo(
    () => Object.keys(ubigeoTree).sort(),
    [ubigeoTree]
  );

  function getProvincias(region: string): string[] {
    const regKey =
      Object.keys(ubigeoTree).find((k) => normGeo(k) === normGeo(region)) ||
      region;
    return Object.keys(ubigeoTree[regKey] || {}).sort();
  }

  function getDistritos(region: string, provincia: string): string[] {
    const regKey =
      Object.keys(ubigeoTree).find((k) => normGeo(k) === normGeo(region)) ||
      region;
    const provObj = ubigeoTree[regKey] || {};
    const provKey =
      Object.keys(provObj).find((k) => normGeo(k) === normGeo(provincia)) ||
      provincia;
    return provObj[provKey] || [];
  }

  function getCentrosForSelect(
    region: string,
    provincia: string,
    distrito?: string
  ): any[] {
    const key = `${normGeo(region)}|${normGeo(provincia)}`;
    const fromApi = centrosCache[key] || [];
    const fromStore = (store?.centrosSalud || []).filter(
      (c: any) =>
        (!region || normGeo(c.region) === normGeo(region)) &&
        (!provincia || normGeo(c.provincia) === normGeo(provincia))
    );

    const byId = new Map<string, any>();
    for (const c of [...fromStore, ...fromApi]) {
      byId.set(c.id, c);
    }
    const allInProv = Array.from(byId.values());

    return allInProv.sort((a, b) => {
      const aInDist =
        distrito && normGeo(a.distrito) === normGeo(distrito) ? 0 : 1;
      const bInDist =
        distrito && normGeo(b.distrito) === normGeo(distrito) ? 0 : 1;
      if (aInDist !== bInDist) return aInDist - bInDist;
      return String(a.nombre).localeCompare(String(b.nombre));
    });
  }

  useEffect(() => {
    if (!editingCampana) return;
    ensureCentrosForLocation(editingCampana.region, editingCampana.provincia);
    for (const act of editingCampana.actividades || []) {
      ensureCentrosForLocation(act.region, act.provincia);
    }
  }, [
    editingCampana?.region,
    editingCampana?.provincia,
    editingCampana?.actividades?.length,
  ]);

  const filteredCampanas = useMemo(() => {
    if (!store?.campanas) return [];
    return store.campanas.filter((c: any) => {
      const matchText =
        c.nombre.toLowerCase().includes(buscarCampana.toLowerCase()) ||
        c.id.toLowerCase().includes(buscarCampana.toLowerCase()) ||
        c.distrito.toLowerCase().includes(buscarCampana.toLowerCase()) ||
        c.region.toLowerCase().includes(buscarCampana.toLowerCase());
      const matchType =
        filtroTipoCampana === 'Todos los tipos' || c.tipo === filtroTipoCampana;
      return matchText && matchType;
    });
  }, [store?.campanas, buscarCampana, filtroTipoCampana]);

  const filteredBeneficiarios = useMemo(() => {
    if (!store?.records) return [];
    return store.records.filter((r: any) => {
      const matchCamp =
        !filtroCampanaBen ||
        filtroCampanaBen === 'ALL' ||
        r.campaignId === filtroCampanaBen;
      const matchText =
        !filtroTextoBen ||
        r.dni.toLowerCase().includes(filtroTextoBen.toLowerCase()) ||
        r.fullName.toLowerCase().includes(filtroTextoBen.toLowerCase()) ||
        (r.phone || '').toLowerCase().includes(filtroTextoBen.toLowerCase());

      let matchEstado = true;
      if(filtroEstadoBen==='READY') matchEstado=['READY','INCOMPLETE'].includes(r.delivery);
      else if(filtroEstadoBen==='QUEUE') matchEstado=['QUEUED','SENDING'].includes(r.delivery);
      else if(['FAILED','ACCEPTED'].includes(filtroEstadoBen)) matchEstado=r.delivery===filtroEstadoBen;
      else if (filtroEstadoBen === 'Sospechoso o positivo') {
        matchEstado =
          r.screeningResult === 'SUSPECTED' || r.screeningResult === 'POSITIVE';
      } else if (filtroEstadoBen === 'Requieren contacto') {
        matchEstado = Boolean(r.followUp || r.appliesSepa);
      } else if (filtroEstadoBen === 'Por enviar a SEPA') {
        matchEstado = r.sepaStatus === 'PENDING_SEND';
      } else if (filtroEstadoBen === 'Enviado a SEPA') {
        matchEstado = r.sepaStatus === 'SENT';
      } else if (filtroEstadoBen === 'Enrolados SEPA') {
        matchEstado = r.sepaStatus === 'ENROLLED';
      }
      return matchCamp && matchText && matchEstado;
    });
  }, [store?.records, filtroCampanaBen, filtroTextoBen, filtroEstadoBen]);

  function openNewCampanaModal() {
    setEditingCampana({
      isNew: true,
      nombre: '',
      tipo: 'Campaña de salud',
      cecoCodigo: '804',
      visibleApp: true,
      intervenciones: ['SCREENING', 'AWARENESS'],
      screenings: { MAMA: ['examen_clínico', 'mamografía'] },
      surveyIds: ['ENC-001'],
      region: 'Lima',
      provincia: 'Lima',
      distrito: 'San Juan de Lurigancho',
      centroPoblado: '',
      centroSalud: {
        id: 'CS-LIM-001',
        nombre: 'Centro de Salud San Juan de Lurigancho',
        distrito: 'San Juan de Lurigancho',
      },
      fechaInicio: '2026-10-01',
      fechaFin: '2026-10-30',
      estado: 'Activa',
      registroBeneficiarios: true,
      consentimiento: true,
      resultados: true,
      actividades: [
        {
          id: 'ACT-NEW-1',
          dia: 1,
          nombre: 'Campaña médica',
          intervenciones: ['SCREENING'],
          screenings: { MAMA: ['examen_clínico'] },
          surveyIds: [],
          region: 'Lima',
          provincia: 'Lima',
          distrito: 'San Juan de Lurigancho',
          centroPoblado: '',
          centroSalud: {
            id: 'CS-LIM-001',
            nombre: 'Centro de Salud San Juan de Lurigancho',
            distrito: 'San Juan de Lurigancho',
          },
          fechaInicio: '2026-10-01',
          fechaFin: '2026-10-02',
          registroBeneficiarios: true,
          consentimiento: true,
          resultados: true,
        },
      ],
    });
    setCampanaModalOpen(true);
  }

  function openEditCampanaModal(c: any) {
    setEditingCampana({
      ...structuredClone(c),
      isNew: false,
      actividades:
        c.actividades && c.actividades.length > 0
          ? structuredClone(c.actividades)
          : [
              {
                id: `ACT-${c.id}-1`,
                dia: 1,
                nombre: 'Campaña médica',
                intervenciones:
                  c.intervenciones && c.intervenciones.length > 0
                    ? [...c.intervenciones]
                    : ['SCREENING'],
                screenings: structuredClone(c.screenings || {}),
                surveyIds: [...(c.surveyIds || [])],
                region: c.region || 'Lima',
                provincia: c.provincia || 'Lima',
                distrito: c.distrito || 'San Juan de Lurigancho',
                centroPoblado: c.centroPoblado || '',
                centroSalud: c.centroSalud,
                fechaInicio: c.fechaInicio,
                fechaFin: c.fechaFin,
                registroBeneficiarios: c.registroBeneficiarios ?? true,
                consentimiento: c.consentimiento ?? true,
                resultados: c.resultados ?? true,
              },
            ],
    });
    setCampanaModalOpen(true);
  }

  function updateActivity(idx: number, patch: Record<string, any>) {
    setEditingCampana((prev: any) => {
      const nextActs = [...(prev.actividades || [])];
      nextActs[idx] = { ...nextActs[idx], ...patch };
      return { ...prev, actividades: nextActs };
    });
  }

  async function saveCampanaForm() {
    if (!editingCampana.nombre.trim()) {
      alert('Ingrese el nombre de la campaña.');
      return;
    }
    if (editingCampana.tipo === 'Caravanas') {
      if (
        !editingCampana.actividades ||
        editingCampana.actividades.length === 0
      ) {
        alert('Agregue al menos una actividad diaria para la caravana.');
        return;
      }
      if (editingCampana.actividades.some((a: any) => !a.nombre?.trim())) {
        alert('Complete el nombre de cada actividad diaria de la caravana.');
        return;
      }
    }

    const url = editingCampana.isNew
      ? `${API_BASE}/api/web/campanas`
      : `${API_BASE}/api/web/campanas/${editingCampana.id}`;
    const method = editingCampana.isNew ? 'POST' : 'PUT';

    await authFetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editingCampana),
    });
    setCampanaModalOpen(false);
    setEditingCampana(null);
    await fetchBootstrap();
  }

  async function handleDerivarSepa() {
    if (selectedSepaIds.length === 0) {
      alert(
        'Seleccione al menos un beneficiario con resultado sospechoso o positivo.'
      );
      return;
    }
    const result = await authFetch(`${API_BASE}/api/web/sepa/derivar`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clientIds: selectedSepaIds }),
    });
    if (!result.ok) return alert("No se pudo solicitar la derivación.");
    const {results}=await result.json();
    alert(results.map((item:any)=>store.records.find((r:any)=>r.clientId===item.clientId)?.fullName+' · '+
      (item.existing?'Ya solicitado':item.reasons?.join(', ')||'En cola')).join('\n'));
    setSelectedSepaIds([]);
    await fetchBootstrap();
  }

  async function saveEditedRecord() {
    if (!editingRecord) return;
    const saved=await authFetch(`${API_BASE}/api/web/beneficiarios/${editingRecord.clientId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editingRecord),
    });
    if(!saved.ok) return alert('No se guardaron los cambios. Revise si existe una derivación pendiente o confirmada.');
    if(editingRecord.newSignature){
      const role=editingRecord.form==='CHILD'?'GUARDIAN':'SELF';
      const template=store.consentTemplates.find((t:any)=>t.type===role);
      const result=await authFetch(API_BASE+'/api/web/beneficiarios/'+editingRecord.clientId+'/consent',{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({templateId:template.id,version:template.version,signer:editingRecord.signer,
          signedAt:editingRecord.signedAt+'-05:00',signatureBase64:editingRecord.newSignature})});
      if(!result.ok) return alert('La ficha se guardó sin la nueva constancia. Revise la firma PNG, el firmante y la fecha.');
    }
    setEditingRecord(null);
    await fetchBootstrap();
  }

  function handleImportFileChange(file?: File | null) {
    if (!file) return;
    setImportFileName(file.name);
    setImportStatusMsg(null);

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const buffer = ev.target?.result;
        const wb = XLSX.read(buffer, { type: 'array' });
        const sheet = wb.Sheets[wb.SheetNames[0]];
        const matrix = XLSX.utils.sheet_to_json<any[]>(sheet, {
          header: 1,
          defval: '',
        });

        if (!matrix || matrix.length < 2) {
          setParsedImportRows([]);
          setImportStatusMsg({
            text: 'El archivo seleccionado está vacío o no contiene filas de datos.',
            isError: true,
          });
          return;
        }

        const header = (matrix[0] || []).map((h: any) =>
          String(h)
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .trim()
            .toLowerCase()
        );
        const findCol = (candidates: string[]) =>
          header.findIndex((h) => candidates.includes(h));

        const iDni = findCol(['documento_identidad', 'dni', 'documento']);
        const iNom = findCol([
          'nombres',
          'nombre',
          'beneficiario',
          'nombres_y_apellidos',
        ]);
        const iTel = findCol(['telefono', 'celular']);
        const iRes = findCol(['resultado', 'resultado_examen']);
        const iSeg = findCol(['seguimiento']);
        const iCon = findCol(['consentimiento']);

        if (iDni < 0 || iNom < 0 || iRes < 0) {
          setParsedImportRows([]);
          setImportStatusMsg({
            text: 'Faltan columnas obligatorias: documento_identidad, nombres y resultado. Descargue la plantilla oficial.',
            isError: true,
          });
          return;
        }

        const validRows: any[] = [];
        let invalidCount = 0;

        for (const r of matrix.slice(1)) {
          const dni = String(r[iDni] ?? '')
            .trim()
            .replace(/\.0$/, '');
          const nombres = String(r[iNom] ?? '').trim();
          if (!dni && !nombres) continue;
          const resultado = normalizeResultadoCell(r[iRes]);
          if (!dni || !nombres || !resultado) {
            invalidCount++;
            continue;
          }
          validRows.push({
            documento_identidad: dni,
            nombres,
            telefono:
              iTel >= 0 ? String(r[iTel] ?? '').trim().replace(/\.0$/, '') : '',
            resultado,
            seguimiento:
              iSeg >= 0
                ? normalizeSiNoCell(r[iSeg])
                : resultado === 'Sospecha' || resultado === 'Positivo'
                ? 'Sí'
                : 'No',
            consentimiento: iCon >= 0 ? normalizeSiNoCell(r[iCon]) : 'Sí',
          });
        }

        setParsedImportRows(validRows);
        setImportStatusMsg({
          text: `Archivo validado: ${validRows.length} registros listos para importar${
            invalidCount > 0
              ? ` (${invalidCount} filas omitidas por formato incompleto)`
              : ''
          }.`,
          isError: validRows.length === 0,
        });
      } catch {
        setParsedImportRows([]);
        setImportStatusMsg({
          text: 'No se pudo procesar el archivo. Verifique que sea un archivo Excel (.xlsx, .xls) o CSV válido.',
          isError: true,
        });
      }
    };
    reader.readAsArrayBuffer(file);
  }

  async function confirmImportBeneficiarios() {
    if (parsedImportRows.length === 0) {
      setImportStatusMsg({
        text: 'Seleccione primero un archivo Excel o CSV con registros válidos.',
        isError: true,
      });
      return;
    }
    const targetCampaignId =
      filtroCampanaBen === 'ALL'
        ? store?.campanas?.[0]?.id || 'CAM-026'
        : filtroCampanaBen;

    await authFetch(`${API_BASE}/api/web/beneficiarios/import`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        campaignId: targetCampaignId,
        rows: parsedImportRows,
      }),
    });
    setImportModalOpen(false);
    setParsedImportRows([]);
    setImportFileName('');
    setImportStatusMsg(null);
    await fetchBootstrap();
  }

  if (authChecking) {
    return (
      <div style={{ padding: 40, fontFamily: 'sans-serif' }}>
        Verificando sesión de seguridad FPC...
      </div>
    );
  }

  if (!authUser) {
    return (
      <LoginView
        onLoginSuccess={async (user) => {
          setAuthUser(user);
          setLoading(true);
          await fetchBootstrap();
        }}
      />
    );
  }

  if (loading || !store) {
    return (
      <div style={{ padding: 40, fontFamily: 'sans-serif' }}>
        Cargando Sistema de Gestión de Campañas FPC y Derivación al Programa SEPA...
      </div>
    );
  }

  const examNameById: Record<string, { cancerName: string; examName: string }> =
    {};
  for (const ct of store.cancerTypes) {
    for (const ex of ct.exams) {
      examNameById[ex.id] = { cancerName: ct.name, examName: ex.name };
    }
  }

  const currentCampanaBenObj = store.campanas.find(
    (c: any) => c.id === filtroCampanaBen
  );

  return (
    <div>
      <HeaderMasthead
        activeView={activeView}
        setActiveView={setActiveView}
        campanas={store.campanas}
        records={store.records}
        currentUser={authUser}
        onLogout={async () => {
          await apiLogout();
          setAuthUser(null);
          setData(null);
        }}
      />

      <main className="workspace">
        {activeView === 'dashboard' && (
          <DashboardView
            data={data}
            store={store}
            setActiveView={setActiveView}
            setFiltroCampanaBen={setFiltroCampanaBen}
            setFiltroEstadoBen={setFiltroEstadoBen}
            openNewCampanaModal={openNewCampanaModal}
          />
        )}

        {activeView === 'campanas' && (
          <CampanasView
            store={store}
            filteredCampanas={filteredCampanas}
            buscarCampana={buscarCampana}
            setBuscarCampana={setBuscarCampana}
            filtroTipoCampana={filtroTipoCampana}
            setFiltroTipoCampana={setFiltroTipoCampana}
            openNewCampanaModal={openNewCampanaModal}
            openEditCampanaModal={openEditCampanaModal}
            onSelectDetalleCampana={(c) => {
              setDetalleCampana(c);
              setDetalleTab('resumen');
            }}
          />
        )}

        {activeView === 'beneficiarios' && (
          <BeneficiariosView sync={data.sync} refresh={fetchBootstrap} manage={['Administrador','Coordinador'].includes(authUser.rol)}
            store={store}
            filteredBeneficiarios={filteredBeneficiarios}
            examNameById={examNameById}
            filtroCampanaBen={filtroCampanaBen}
            setFiltroCampanaBen={setFiltroCampanaBen}
            filtroTextoBen={filtroTextoBen}
            setFiltroTextoBen={setFiltroTextoBen}
            filtroEstadoBen={filtroEstadoBen}
            setFiltroEstadoBen={setFiltroEstadoBen}
            selectedSepaIds={selectedSepaIds}
            setSelectedSepaIds={setSelectedSepaIds}
            handleDerivarSepa={handleDerivarSepa}
            onOpenImportModal={() => {
              setParsedImportRows([]);
              setImportFileName('');
              setImportStatusMsg(null);
              setImportModalOpen(true);
            }}
            exportBeneficiariosExcel={() =>
              exportBeneficiariosToExcel(
                filteredBeneficiarios,
                store.campanas,
                filtroCampanaBen
              )
            }
            setEditingRecord={setEditingRecord}
          />
        )}

        {activeView === 'mapas' && <MapasView />}

        {activeView === 'mantenimiento' && (
          <MantenimientoView store={store} fetchBootstrap={fetchBootstrap} />
        )}
      </main>

      {campanaModalOpen && (
        <CampanaFormModal
          store={store}
          editingCampana={editingCampana}
          setEditingCampana={setEditingCampana}
          onClose={() => setCampanaModalOpen(false)}
          onSave={saveCampanaForm}
          regionesDisponibles={regionesDisponibles}
          getProvincias={getProvincias}
          getDistritos={getDistritos}
          getCentrosForSelect={getCentrosForSelect}
          ensureCentrosForLocation={ensureCentrosForLocation}
          updateActivity={updateActivity}
        />
      )}

      <CampanaDetailModal
        store={store}
        detalleCampana={detalleCampana}
        detalleTab={detalleTab}
        setDetalleTab={setDetalleTab}
        onClose={() => setDetalleCampana(null)}
        onPreviewSurvey={setPreviewSurvey}
      />

      <SurveyPreviewModal
        previewSurvey={previewSurvey}
        onClose={() => setPreviewSurvey(null)}
      />

      <BeneficiarioEditModal
        editingRecord={editingRecord}
        setEditingRecord={setEditingRecord}
        examNameById={examNameById}
        onClose={() => setEditingRecord(null)}
        onSave={saveEditedRecord}
      />

      <ImportBeneficiariosModal
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        currentCampanaBenObj={currentCampanaBenObj}
        fallbackCampanaName={store.campanas[0]?.nombre}
        importFileName={importFileName}
        importStatusMsg={importStatusMsg}
        parsedImportRows={parsedImportRows}
        onFileChange={handleImportFileChange}
        onConfirmImport={confirmImportBeneficiarios}
      />
    </div>
  );
}
