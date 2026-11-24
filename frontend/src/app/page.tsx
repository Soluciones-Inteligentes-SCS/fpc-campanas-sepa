'use client';

import React, { useEffect, useMemo, useState } from 'react';
import * as XLSX from 'xlsx';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

// Catálogo base de respaldo (se complementa dinámicamente con las 25 regiones, 196 provincias y 1,874 distritos del Mapa Didáctico)
const FALLBACK_UBIGEO: Record<string, Record<string, string[]>> = {
  Amazonas: {
    Chachapoyas: ['Chachapoyas', 'Asunción'],
    Bagua: ['Bagua', 'Aramango'],
  },
  Áncash: {
    Huaraz: ['Huaraz', 'Independencia'],
    Santa: ['Chimbote', 'Nuevo Chimbote'],
  },
  Apurímac: {
    Abancay: ['Abancay', 'Tamburco'],
    Andahuaylas: ['Andahuaylas', 'San Jerónimo'],
  },
  Arequipa: {
    Arequipa: ['Arequipa', 'Cayma', 'Cerro Colorado', 'Paucarpata', 'Socabaya', 'Hunter'],
    Camaná: ['Camaná', 'Samuel Pastor'],
  },
  Ayacucho: {
    Huamanga: ['Ayacucho', 'San Juan Bautista', 'Carmen Alto'],
  },
  Cajamarca: {
    Cajamarca: ['Cajamarca', 'Los Baños del Inca'],
    Jaén: ['Jaén'],
  },
  Callao: {
    Callao: ['Callao', 'Bellavista', 'La Perla', 'Ventanilla', 'La Punta', 'Carmen de la Legua'],
  },
  Cusco: {
    Cusco: ['Cusco', 'Santiago', 'Wanchaq', 'San Sebastián', 'San Jerónimo'],
  },
  Huancavelica: {
    Huancavelica: ['Huancavelica', 'Ascensión'],
  },
  Huánuco: {
    Huánuco: ['Huánuco', 'Amarilis'],
  },
  Ica: {
    Ica: ['Ica', 'Parcona', 'Los Aquijes'],
    Chincha: ['Chincha Alta', 'Pueblo Nuevo'],
  },
  Junín: {
    Huancayo: ['Huancayo', 'El Tambo', 'Chilca'],
    Tarma: ['Tarma'],
  },
  'La Libertad': {
    Trujillo: ['Trujillo', 'El Porvenir', 'La Esperanza', 'Florencia de Mora'],
    'Víctor Larco Herrera': ['Víctor Larco Herrera'],
  },
  Lambayeque: {
    Chiclayo: ['Chiclayo', 'José Leonardo Ortiz', 'La Victoria'],
    Ferreñafe: ['Ferreñafe'],
  },
  Lima: {
    Lima: [
      'Lima',
      'San Juan de Lurigancho',
      'El Agustino',
      'Villa El Salvador',
      'Comas',
      'Independencia',
      'Los Olivos',
      'San Martín de Porres',
      'Rímac',
      'Surquillo',
      'Chorrillos',
      'Ate',
      'San Juan de Miraflores',
      'Villa María del Triunfo',
      'Carabayllo',
      'Puente Piedra',
      'Breña',
      'Jesús María',
      'San Miguel',
      'Santiago de Surco',
    ],
    Huaral: ['Huaral', 'Chancay'],
    Cañete: ['San Vicente de Cañete', 'Imperial'],
  },
  Loreto: {
    Maynas: ['Iquitos', 'San Juan Bautista', 'Punchana'],
  },
  'Madre de Dios': {
    Tambopata: ['Tambopata', 'Las Piedras'],
  },
  Moquegua: {
    'Mariscal Nieto': ['Moquegua', 'Samegua'],
  },
  Pasco: {
    Pasco: ['Yanacancha', 'Chaupimarca'],
  },
  Piura: {
    Piura: ['Piura', 'Castilla', 'Catacaos'],
    Sullana: ['Sullana', 'Bellavista'],
  },
  Puno: {
    Puno: ['Puno', 'Acora'],
    'San Román': ['Juliaca'],
  },
  'San Martín': {
    'San Martín': ['Tarapoto', 'La Banda de Shilcayo'],
    Moyobamba: ['Moyobamba'],
  },
  Tacna: {
    Tacna: ['Tacna', 'Ciudad Nueva', 'Alto de la Alianza'],
  },
  Tumbes: {
    Tumbes: ['Tumbes', 'Corrales'],
  },
  Ucayali: {
    'Coronel Portillo': ['Callería', 'Yarinacocha', 'Manantay'],
  },
};

function normGeo(value?: string | null): string {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .trim();
}

function toTitleCaseGeo(str: string): string {
  if (!str) return '';
  if (str !== str.toUpperCase()) return str;
  const smallWords = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'y']);
  return str
    .toLowerCase()
    .split(' ')
    .map((word, idx) =>
      idx > 0 && smallWords.has(word)
        ? word
        : word.charAt(0).toUpperCase() + word.slice(1)
    )
    .join(' ');
}

function getCampaignAudienceLabel(camp: any): string {
  const mergedScreenings: Record<string, Set<string>> = {};
  const addScreenings = (scr: Record<string, string[]> | undefined) => {
    if (!scr) return;
    for (const [k, list] of Object.entries(scr)) {
      if (Array.isArray(list) && list.length > 0) {
        if (!mergedScreenings[k]) mergedScreenings[k] = new Set();
        list.forEach((item) => mergedScreenings[k].add(item));
      }
    }
  };
  addScreenings(camp?.screenings);
  if (camp?.tipo === 'Caravanas' && Array.isArray(camp?.actividades)) {
    camp.actividades.forEach((act: any) => addScreenings(act?.screenings));
  }

  const keys = Object.keys(mergedScreenings);
  const hasChild = keys.includes('INFANTIL');
  const hasAdult = keys.some((k) => k !== 'INFANTIL');

  if (hasAdult && hasChild) return 'Adulto y Pediátrico';
  if (hasChild) return 'Pediátrico';
  if (hasAdult) return 'Adulto';
  return 'Sensibilización';
}

function getRecordFormLabel(form?: string): string {
  if (form === 'ADULT') return 'Adulto';
  if (form === 'CHILD') return 'Pediátrico';
  if (form === 'AWARENESS') return 'Sensibilización';
  return form || 'Adulto';
}

function getInsuranceLabel(ins?: string | null): string {
  if (!ins) return '';
  if (ins === 'SIS') return 'SIS';
  if (ins === 'ESSALUD') return 'EsSalud';
  if (ins === 'OTHER') return 'Particular / Otro';
  return ins;
}

type ViewKey =
  | 'dashboard'
  | 'campanas'
  | 'beneficiarios'
  | 'mapas'
  | 'mantenimiento';

export default function FpcCampanasPortal() {
  const [activeView, setActiveView] = useState<ViewKey>('dashboard');
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);

  // Catálogo dinámico de establecimientos del Mapa Didáctico por clave "REGION|PROVINCIA"
  const [centrosCache, setCentrosCache] = useState<Record<string, any[]>>({});

  // Filtros - Campañas
  const [buscarCampana, setBuscarCampana] = useState('');
  const [filtroTipoCampana, setFiltroTipoCampana] = useState('Todos los tipos');

  // Filtros - Beneficiarios
  const [filtroCampanaBen, setFiltroCampanaBen] = useState('CAM-026');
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
  const [importStatusMsg, setImportStatusMsg] = useState<{
    text: string;
    isError?: boolean;
  } | null>(null);

  // Mantenimiento tabs
  const [mantTab, setMantTab] = useState<
    'usuarios' | 'tipos' | 'tamizajes' | 'cecos' | 'encuestas'
  >('usuarios');
  const [newUser, setNewUser] = useState({
    nombre: '',
    username: '',
    rol: 'Promotor',
    activo: true,
  });
  const [newTipoCamp, setNewTipoCamp] = useState('');
  const [newTamizaje, setNewTamizaje] = useState({ nombre: '', subdetalles: '' });
  const [newCeco, setNewCeco] = useState({ codigo: '', proyecto: '', descripcion: '' });
  const [newEncuesta, setNewEncuesta] = useState({
    nombre: '',
    preguntasRaw:
      '¿Ha escuchado hablar del cáncer de mama?|Sí/No\n¿Acudiría a un chequeo preventivo?|Sí/Tal vez/No',
  });

  async function fetchBootstrap() {
    try {
      const res = await fetch(`${API_BASE}/api/web/bootstrap`);
      const json = await res.json();
      setData(json);
    } catch (e) {
      console.error('Error connecting to backend:', e);
    } finally {
      setLoading(false);
    }
  }

  async function ensureCentrosForLocation(region?: string, provincia?: string) {
    if (!region) return;
    const key = `${normGeo(region)}|${normGeo(provincia || '')}`;
    if (centrosCache[key]) return;
    try {
      const params = new URLSearchParams();
      params.set('region', region);
      if (provincia) params.set('provincia', provincia);
      params.set('limit', '250');
      const res = await fetch(`${API_BASE}/api/web/establecimientos?${params.toString()}`);
      if (!res.ok) return;
      const json = await res.json();
      if (Array.isArray(json.establecimientos)) {
        setCentrosCache((prev) => ({ ...prev, [key]: json.establecimientos }));
      }
    } catch {
      // Fallback silencioso a store.centrosSalud
    }
  }

  useEffect(() => {
    fetchBootstrap();
  }, []);

  const store = data?.store;

  // Unifica el Ubigeo curado con las 25 regiones, 196 provincias y 1,874 distritos del Mapa Didáctico
  const ubigeoTree = useMemo(() => {
    const merged: Record<string, Record<string, string[]>> = structuredClone(FALLBACK_UBIGEO);
    const mapUbigeo = data?.ubigeoMapa;
    if (!mapUbigeo) return merged;

    const findKey = (obj: Record<string, any>, candidate: string) =>
      Object.keys(obj).find((k) => normGeo(k) === normGeo(candidate));

    for (const [depRaw, provObj] of Object.entries<any>(mapUbigeo)) {
      const depKey = findKey(merged, depRaw) || toTitleCaseGeo(depRaw);
      if (!merged[depKey]) merged[depKey] = {};

      for (const [provRaw, distList] of Object.entries<string[]>(provObj || {})) {
        const provKey = findKey(merged[depKey], provRaw) || toTitleCaseGeo(provRaw);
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

  const regionesDisponibles = useMemo(() => Object.keys(ubigeoTree).sort(), [ubigeoTree]);

  function getProvincias(region: string): string[] {
    const regKey =
      Object.keys(ubigeoTree).find((k) => normGeo(k) === normGeo(region)) || region;
    return Object.keys(ubigeoTree[regKey] || {}).sort();
  }

  function getDistritos(region: string, provincia: string): string[] {
    const regKey =
      Object.keys(ubigeoTree).find((k) => normGeo(k) === normGeo(region)) || region;
    const provObj = ubigeoTree[regKey] || {};
    const provKey =
      Object.keys(provObj).find((k) => normGeo(k) === normGeo(provincia)) || provincia;
    return provObj[provKey] || [];
  }

  function getCentrosForSelect(region: string, provincia: string, distrito?: string): any[] {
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

    // Ordenar poniendo primero los del distrito seleccionado
    return allInProv.sort((a, b) => {
      const aInDist = distrito && normGeo(a.distrito) === normGeo(distrito) ? 0 : 1;
      const bInDist = distrito && normGeo(b.distrito) === normGeo(distrito) ? 0 : 1;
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
  }, [editingCampana?.region, editingCampana?.provincia, editingCampana?.actividades?.length]);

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
      if (filtroEstadoBen === 'Sospechoso o positivo') {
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
      if (!editingCampana.actividades || editingCampana.actividades.length === 0) {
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

    await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editingCampana),
    });
    setCampanaModalOpen(false);
    setEditingCampana(null);
    await fetchBootstrap();
  }

  async function handleDerivarSepa(targetStatus: 'SENT' | 'ENROLLED' = 'SENT') {
    if (selectedSepaIds.length === 0) {
      alert('Seleccione al menos un beneficiario con resultado sospechoso o positivo.');
      return;
    }
    await fetch(`${API_BASE}/api/web/sepa/derivar`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clientIds: selectedSepaIds, targetStatus }),
    });
    setSelectedSepaIds([]);
    await fetchBootstrap();
  }

  async function saveEditedRecord() {
    if (!editingRecord) return;
    await fetch(`${API_BASE}/api/web/beneficiarios/${editingRecord.clientId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editingRecord),
    });
    setEditingRecord(null);
    await fetchBootstrap();
  }

  // Descargar plantilla oficial Excel (.xlsx) o CSV (.csv)
  function downloadBeneficiariosTemplate(format: 'xlsx' | 'csv' = 'xlsx') {
    const rows = [
      [
        'documento_identidad',
        'nombres',
        'telefono',
        'resultado',
        'seguimiento',
        'consentimiento',
      ],
      ['45871236', 'María López', '987654321', 'Sospecha', 'Sí', 'Sí'],
      ['40112233', 'Rosa Quispe', '912345678', 'Negativo', 'No', 'Sí'],
      ['48912045', 'Jorge Mendoza', '984333444', 'Positivo', 'Sí', 'Sí'],
    ];

    if (format === 'csv') {
      const csvContent = rows.map((r) => r.join(',')).join('\n');
      const blob = new Blob(['\uFEFF' + csvContent], {
        type: 'text/csv;charset=utf-8;',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'plantilla_beneficiarios_campana.csv';
      a.click();
      return;
    }

    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!cols'] = [
      { wch: 22 },
      { wch: 26 },
      { wch: 16 },
      { wch: 16 },
      { wch: 16 },
      { wch: 18 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Beneficiarios');
    XLSX.writeFile(wb, 'plantilla_beneficiarios_campana.xlsx');
  }

  function normalizeResultadoCell(val: any): 'Sospecha' | 'Positivo' | 'Negativo' | '' {
    const t = String(val ?? '')
      .trim()
      .toLowerCase();
    if (t.startsWith('sosp')) return 'Sospecha';
    if (t.startsWith('pos')) return 'Positivo';
    if (t.startsWith('neg') || t === 'normal') return 'Negativo';
    return '';
  }

  function normalizeSiNoCell(val: any): 'Sí' | 'No' {
    return /^(s[ií]|true|1|yes)$/i.test(String(val ?? '').trim()) ? 'Sí' : 'No';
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
        const iNom = findCol(['nombres', 'nombre', 'beneficiario', 'nombres_y_apellidos']);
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
            telefono: iTel >= 0 ? String(r[iTel] ?? '').trim().replace(/\.0$/, '') : '',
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
            invalidCount > 0 ? ` (${invalidCount} filas omitidas por formato incompleto)` : ''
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

    await fetch(`${API_BASE}/api/web/beneficiarios/import`, {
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

  function exportBeneficiariosExcel() {
    const rows = filteredBeneficiarios.map((r: any) => {
      const camp = store.campanas.find((c: any) => c.id === r.campaignId);
      const resText =
        r.screeningResult === 'POSITIVE'
          ? 'Positivo'
          : r.screeningResult === 'SUSPECTED'
          ? 'Sospecha'
          : r.screeningResult === 'NEGATIVE'
          ? 'Negativo'
          : 'Sin resultado';
      const sepaText =
        r.sepaStatus === 'ENROLLED'
          ? 'Enrolado SEPA'
          : r.sepaStatus === 'SENT'
          ? 'Enviado a SEPA'
          : r.sepaStatus === 'PENDING_SEND'
          ? 'Por enviar'
          : 'No aplica';
      return {
        documento_identidad: r.dni,
        nombres: r.fullName,
        telefono: r.phone || '',
        codigo_campana: r.campaignId,
        campana: camp?.nombre || r.campaignId,
        ceco: camp ? `${camp.cecoCodigo} · ${camp.cecoProyecto}` : '',
        ficha: getRecordFormLabel(r.form),
        resultado: resText,
        seguimiento: r.followUp ? 'Sí' : 'No',
        consentimiento: r.consentStatus === 'SIGNED' ? 'Sí' : 'No',
        estado_sepa: sepaText,
      };
    });
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Beneficiarios');
    const suffix = filtroCampanaBen === 'ALL' ? 'todas_las_campanas' : filtroCampanaBen;
    XLSX.writeFile(wb, `beneficiarios_${suffix}.xlsx`);
  }

  if (loading || !store) {
    return (
      <div style={{ padding: 40, fontFamily: 'sans-serif' }}>
        Cargando Sistema de Gestión de Campañas FPC y Derivación al Programa SEPA...
      </div>
    );
  }

  const examNameById: Record<string, { cancerName: string; examName: string }> = {};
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
      {/* Institutional Masthead */}
      <header className="masthead">
        <div className="masthead-inner">
          <div className="masthead-brand">
            <img
              src="/logo-fundacion.png"
              alt="Fundación Peruana de Cáncer"
              className="masthead-logo"
            />
            <div className="masthead-Rule" aria-hidden="true" />
            <div className="masthead-context">
              <h1 className="masthead-title">
                Gestión de Campañas Preventivas y Derivación al Programa SEPA
              </h1>
              <p className="masthead-subtitle">
                Coordinación territorial, tamizaje clínico y acompañamiento oncológico
              </p>
            </div>
          </div>

          <div className="masthead-status">
            <div className="sync-indicator" role="status" aria-atomic="true">
              <span className="sync-dot" aria-hidden="true" />
              <span>
                {store.campanas.filter((c: any) => c.visibleApp && c.estado === 'Activa').length}{' '}
                campañas activas en aplicativo móvil
              </span>
            </div>
            <span className="operator-badge">Coordinación FPC</span>
          </div>
        </div>

        {/* Horizontal Navigation Ribbon */}
        <nav className="nav-ribbon" aria-label="Secciones del sistema">
          <div className="nav-ribbon-inner">
            <div className="nav-list">
              <button
                className={`nav-item ${activeView === 'dashboard' ? 'active' : ''}`}
                onClick={() => setActiveView('dashboard')}
              >
                <span>Panorama y embudo SEPA</span>
              </button>
              <button
                className={`nav-item ${activeView === 'campanas' ? 'active' : ''}`}
                onClick={() => setActiveView('campanas')}
              >
                <span>Campañas</span>
                <span className="nav-item-count">{store.campanas.length}</span>
              </button>
              <button
                className={`nav-item ${activeView === 'beneficiarios' ? 'active' : ''}`}
                onClick={() => setActiveView('beneficiarios')}
              >
                <span>Padrón y derivación SEPA</span>
                <span className="nav-item-count">{store.records.length}</span>
              </button>
              <button
                className={`nav-item ${activeView === 'mapas' ? 'active' : ''}`}
                onClick={() => setActiveView('mapas')}
              >
                <span>Cobertura territorial</span>
              </button>
              <button
                className={`nav-item ${activeView === 'mantenimiento' ? 'active' : ''}`}
                onClick={() => setActiveView('mantenimiento')}
              >
                <span>Catálogos y mantenimiento</span>
              </button>
            </div>
          </div>
        </nav>
      </header>

      {/* Main Clinical Workspace */}
      <main className="workspace">
        {/* VIEW 1: DASHBOARD */}
        {activeView === 'dashboard' && (
          <div>
            <div className="page-header">
              <div>
                <h2 className="page-title">
                  Trazabilidad clínica desde el tamizaje hasta el Programa SEPA
                </h2>
                <p className="page-sub">
                  Seguimiento continuo de las personas atendidas en campañas de salud, caravanas regionales y jornadas comunitarias hasta su ingreso al acompañamiento oncológico.
                </p>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  className="btn"
                  onClick={() => {
                    setActiveView('beneficiarios');
                    setFiltroCampanaBen('ALL');
                    setFiltroEstadoBen('Sospechoso o positivo');
                  }}
                >
                  Revisar casos con sospecha ({data.kpis.requierenContacto})
                </button>
                <button
                  className="btn btn-primary"
                  onClick={() => {
                    setActiveView('campanas');
                    openNewCampanaModal();
                  }}
                >
                  + Nueva campaña
                </button>
              </div>
            </div>

            {/* Connected Clinical Referral Pipeline Ledger */}
            <section className="clinical-ledger" aria-label="Flujo de conversión clínica SEPA">
              <div className="clinical-ledger-header">
                <div>
                  <h3 className="clinical-ledger-title">
                    Embudo de campaña y derivación al Programa SEPA
                  </h3>
                  <p className="clinical-ledger-desc">
                    Consolidado de fichas registradas en jornadas preventivas y padrón de beneficiarios.
                  </p>
                </div>
                <button
                  className="btn btn-sm"
                  onClick={() => setActiveView('beneficiarios')}
                >
                  Abrir padrón de beneficiarios
                </button>
              </div>

              <div className="pipeline-strip">
                <div className="pipeline-stage">
                  <div className="pipeline-stage-name">Participantes abordados</div>
                  <div className="pipeline-stage-figure">{data.embudo.participantes}</div>
                  <div className="pipeline-stage-caption">
                    Personas registradas en jornadas de tamizaje y sensibilización
                  </div>
                </div>

                <div className="pipeline-stage">
                  <div className="pipeline-stage-name">Con prueba clínica</div>
                  <div className="pipeline-stage-figure">{data.embudo.evaluados}</div>
                  <div className="pipeline-stage-caption">
                    Tamizaje físico, laboratorio o imagen registrado en ficha
                  </div>
                </div>

                <div className="pipeline-stage pipeline-stage-alert">
                  <div className="pipeline-stage-name">Sospecha o diagnóstico</div>
                  <div className="pipeline-stage-figure">{data.embudo.diagnosticoSospecha}</div>
                  <div className="pipeline-stage-caption">
                    Hallazgos que requieren contacto prioritario y navegación
                  </div>
                </div>

                <div className="pipeline-stage">
                  <div className="pipeline-stage-name">En cola de contacto SEPA</div>
                  <div className="pipeline-stage-figure">{data.embudo.enColaSepa}</div>
                  <div className="pipeline-stage-caption">
                    Derivados a gestión telefónica del Call Center SEPA
                  </div>
                </div>

                <div className="pipeline-stage pipeline-stage-enrolled">
                  <div className="pipeline-stage-name">Enrolados en Programa SEPA</div>
                  <div className="pipeline-stage-figure">{data.embudo.enroladosSepa}</div>
                  <div className="pipeline-stage-caption">
                    Pacientes incorporados formalmente al programa de acompañamiento
                  </div>
                </div>
              </div>

              <div className="ledger-summary-bar">
                <div className="ledger-metric">
                  <span className="ledger-metric-label">Campañas activas / históricas</span>
                  <span className="ledger-metric-val">
                    {data.kpis.campanasActivas} de {data.kpis.totalCampanas}
                  </span>
                </div>
                <div className="ledger-metric">
                  <span className="ledger-metric-label">Fichas individuales en padrón</span>
                  <span className="ledger-metric-val">{data.kpis.totalBeneficiarios}</span>
                </div>
                <div className="ledger-metric">
                  <span className="ledger-metric-label">Casos que requieren contacto</span>
                  <span className="ledger-metric-val" style={{ color: 'var(--fpc-crimson)' }}>
                    {data.kpis.requierenContacto}
                  </span>
                </div>
                <div className="ledger-metric">
                  <span className="ledger-metric-label">Tasa de enrolamiento SEPA</span>
                  <span className="ledger-metric-val" style={{ color: 'var(--fpc-sepa-green)' }}>
                    {data.embudo.diagnosticoSospecha > 0
                      ? `${Math.round(
                          (data.embudo.enroladosSepa / data.embudo.diagnosticoSospecha) * 100
                        )}%`
                      : '0%'}
                  </span>
                </div>
              </div>
            </section>

            <div className="two-col">
              <div className="card">
                <div className="card-header-row">
                  <h3 className="card-section-title">Campañas recientes</h3>
                  <button
                    className="btn btn-sm"
                    onClick={() => setActiveView('campanas')}
                  >
                    Ver todas las campañas
                  </button>
                </div>
                <table>
                  <thead>
                    <tr>
                      <th>Campaña</th>
                      <th>Tipo</th>
                      <th>Territorio</th>
                      <th>Estado</th>
                      <th style={{ textAlign: 'right' }}>Participantes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {store.campanas.slice(0, 5).map((c: any) => (
                      <tr key={c.id}>
                        <td>
                          <div style={{ fontWeight: 600 }}>{c.nombre}</div>
                          <div style={{ fontSize: 12, color: 'var(--fpc-muted)' }}>
                            {c.id} · Ficha: {getCampaignAudienceLabel(c)}
                          </div>
                        </td>
                        <td>{c.tipo}</td>
                        <td>
                          {c.distrito}, {c.region}
                        </td>
                        <td>
                          <span
                            className={`pill ${
                              c.estado === 'Activa' ? 'pill-green' : 'pill-gray'
                            }`}
                          >
                            {c.estado}
                          </span>
                        </td>
                        <td style={{ textAlign: 'right', fontWeight: 600 }}>
                          {(
                            c.participantesHistoricos +
                            store.records.filter((r: any) => r.campaignId === c.id).length
                          ).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="card">
                <div className="card-header-row">
                  <h3 className="card-section-title">
                    Población abordada por tipo de cáncer
                  </h3>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {store.cancerTypes.map((ct: any) => {
                    const total = 6343;
                    const pct = Math.round(((ct.abordadosHistoricos || 0) / total) * 100);
                    return (
                      <div key={ct.id}>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            fontSize: 13.5,
                            marginBottom: 5,
                          }}
                        >
                          <span>
                            <span
                              style={{
                                display: 'inline-block',
                                width: 8,
                                height: 8,
                                borderRadius: 2,
                                background: ct.color || '#E1254B',
                                marginRight: 8,
                              }}
                            />
                            <strong style={{ fontWeight: 600 }}>{ct.name}</strong>
                          </span>
                          <span style={{ color: 'var(--fpc-ink-secondary)' }}>
                            {(ct.abordadosHistoricos || 0).toLocaleString()} personas · {pct}%
                          </span>
                        </div>
                        <div
                          style={{
                            height: 6,
                            background: '#ece8e5',
                            borderRadius: 3,
                            overflow: 'hidden',
                          }}
                        >
                          <div
                            style={{
                              width: `${pct}%`,
                              height: '100%',
                              background: ct.color || '#E1254B',
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* VIEW 2: CAMPAÑAS */}
        {activeView === 'campanas' && (
          <div>
            <div className="page-header">
              <div>
                <h2 className="page-title">Campañas</h2>
                <p className="page-sub">
                  Crear, configurar, editar y consultar el detalle de cada campaña o caravana regional.
                </p>
              </div>
              <button className="btn btn-primary" onClick={openNewCampanaModal}>
                + Nueva campaña
              </button>
            </div>

            <div className="toolbar">
              <input
                className="input"
                style={{ minWidth: 280 }}
                placeholder="Buscar por nombre, código, distrito o región..."
                value={buscarCampana}
                onChange={(e) => setBuscarCampana(e.target.value)}
              />
              <select
                className="select"
                value={filtroTipoCampana}
                onChange={(e) => setFiltroTipoCampana(e.target.value)}
              >
                <option value="Todos los tipos">Todos los tipos</option>
                {store.tiposCampana
                  .filter((t: any) => t.activo)
                  .map((t: any) => (
                    <option key={t.id} value={t.nombre}>
                      {t.nombre}
                    </option>
                  ))}
              </select>
              {(buscarCampana || filtroTipoCampana !== 'Todos los tipos') && (
                <button
                  className="btn"
                  onClick={() => {
                    setBuscarCampana('');
                    setFiltroTipoCampana('Todos los tipos');
                  }}
                >
                  Limpiar filtros
                </button>
              )}
            </div>

            <div className="card table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Campaña</th>
                    <th>Tipo</th>
                    <th>Territorio</th>
                    <th>Centro de salud</th>
                    <th>CECO / Proyecto</th>
                    <th>Periodo</th>
                    <th>App Móvil</th>
                    <th>Estado</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCampanas.map((c: any) => (
                    <tr key={c.id}>
                      <td>
                        <strong>{c.id}</strong>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700 }}>{c.nombre}</div>
                        <div style={{ fontSize: 12, color: 'var(--fpc-muted)' }}>
                          {c.intervenciones.includes('SCREENING') ? 'Tamizaje' : ''}
                          {c.intervenciones.includes('SCREENING') &&
                          c.intervenciones.includes('AWARENESS')
                            ? ' · '
                            : ''}
                          {c.intervenciones.includes('AWARENESS')
                            ? 'Sensibilización y Concientización'
                            : ''}
                          {c.intervenciones.length === 0 ? 'Por actividades diarias' : ''}
                        </div>
                      </td>
                      <td>{c.tipo}</td>
                      <td>
                        {c.distrito}, {c.provincia}, {c.region}
                        {c.centroPoblado ? ` · ${c.centroPoblado}` : ''}
                      </td>
                      <td>
                        {c.centroSalud ? (
                          <div>
                            <div>{c.centroSalud.nombre}</div>
                            <div style={{ fontSize: 12, color: 'var(--fpc-muted)' }}>
                              {c.centroSalud.distrito}
                            </div>
                          </div>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>
                        {c.cecoCodigo} · {c.cecoProyecto}
                      </td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        {c.fechaInicio} a {c.fechaFin}
                      </td>
                      <td>
                        {c.visibleApp ? (
                          <span className="pill pill-blue">
                            Visible · {getCampaignAudienceLabel(c)}
                          </span>
                        ) : (
                          <span className="pill pill-gray">No visible</span>
                        )}
                      </td>
                      <td>
                        <span
                          className={`pill ${
                            c.estado === 'Activa' ? 'pill-green' : 'pill-gray'
                          }`}
                        >
                          {c.estado}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            className="btn btn-sm"
                            onClick={() => openEditCampanaModal(c)}
                          >
                            Editar
                          </button>
                          <button
                            className="btn btn-sm"
                            onClick={() => {
                              setDetalleCampana(c);
                              setDetalleTab('resumen');
                            }}
                          >
                            Ver detalle
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* VIEW 3: BENEFICIARIOS */}
        {activeView === 'beneficiarios' && (
          <div>
            <div className="page-header">
              <div>
                <h2 className="page-title">Beneficiarios registrados</h2>
                <p className="page-sub">
                  Consulte los pacientes por campaña o visualice todo el padrón para filtrar y derivar casos sospechosos o positivos al Programa SEPA.
                </p>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  className="btn btn-primary"
                  onClick={() => handleDerivarSepa('SENT')}
                >
                  Enviar seleccionados a SEPA ({selectedSepaIds.length})
                </button>
                <button
                  className="btn btn-teal"
                  onClick={() => handleDerivarSepa('ENROLLED')}
                >
                  Marcar Enrolado SEPA
                </button>
                <button
                  className="btn"
                  onClick={() => {
                    setParsedImportRows([]);
                    setImportFileName('');
                    setImportStatusMsg(null);
                    setImportModalOpen(true);
                  }}
                >
                  Importar lista
                </button>
                <button className="btn" onClick={exportBeneficiariosExcel}>
                  Exportar Excel
                </button>
              </div>
            </div>

            <div className="toolbar">
              <select
                className="select"
                value={filtroCampanaBen}
                onChange={(e) => {
                  setFiltroCampanaBen(e.target.value);
                  setSelectedSepaIds([]);
                }}
              >
                <option value="ALL">Todas las campañas ({store.records.length})</option>
                {store.campanas.map((c: any) => (
                  <option key={c.id} value={c.id}>
                    {c.id} · {c.nombre}
                  </option>
                ))}
              </select>
              <input
                className="input"
                style={{ minWidth: 240 }}
                placeholder="Buscar por DNI, nombre o teléfono..."
                value={filtroTextoBen}
                onChange={(e) => setFiltroTextoBen(e.target.value)}
              />
              <select
                className="select"
                value={filtroEstadoBen}
                onChange={(e) => setFiltroEstadoBen(e.target.value)}
              >
                <option value="Todos los estados">Todos los estados</option>
                <option value="Sospechoso o positivo">Sospechoso o positivo</option>
                <option value="Requieren contacto">Requieren contacto</option>
                <option value="Por enviar a SEPA">Por enviar a SEPA</option>
                <option value="Enviado a SEPA">Enviado a SEPA</option>
                <option value="Enrolados SEPA">Enrolados SEPA</option>
              </select>
              <button
                className="btn"
                onClick={() => {
                  setFiltroCampanaBen('ALL');
                  setFiltroTextoBen('');
                  setFiltroEstadoBen('Todos los estados');
                  setSelectedSepaIds([]);
                }}
              >
                Limpiar filtros
              </button>
            </div>

            <div className="card table-wrap">
              <table>
                <thead>
                  <tr>
                    <th style={{ width: 36 }}>SEPA</th>
                    <th>Beneficiario</th>
                    <th>Campaña / CECO</th>
                    <th>Ficha y Seguro</th>
                    <th>Resultado Global</th>
                    <th>Pruebas realizadas</th>
                    <th>Consentimiento</th>
                    <th>Estado SEPA</th>
                    <th>Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBeneficiarios.length === 0 ? (
                    <tr>
                      <td colSpan={9} style={{ textAlign: 'center', padding: 28 }}>
                        No hay beneficiarios registrados para los filtros seleccionados. Pulse «Limpiar filtros» para ver todo el padrón.
                      </td>
                    </tr>
                  ) : (
                    filteredBeneficiarios.map((r: any) => {
                      const camp = store.campanas.find(
                        (c: any) => c.id === r.campaignId
                      );
                      const canCheck =
                        r.screeningResult === 'SUSPECTED' ||
                        r.screeningResult === 'POSITIVE';
                      const isChecked = selectedSepaIds.includes(r.clientId);

                      return (
                        <tr key={r.clientId}>
                          <td>
                            {canCheck && (
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setSelectedSepaIds([...selectedSepaIds, r.clientId]);
                                  } else {
                                    setSelectedSepaIds(
                                      selectedSepaIds.filter((id) => id !== r.clientId)
                                    );
                                  }
                                }}
                              />
                            )}
                          </td>
                          <td>
                            <div style={{ fontWeight: 700 }}>{r.fullName}</div>
                            <div style={{ fontSize: 12, color: 'var(--fpc-muted)' }}>
                              DNI: {r.dni} · Tel: {r.phone || '—'}
                            </div>
                          </td>
                          <td>
                            <div style={{ fontWeight: 600 }}>
                              {r.campaignId}
                              {camp ? ` · ${camp.nombre}` : ''}
                            </div>
                            <div style={{ fontSize: 12, color: 'var(--fpc-muted)' }}>
                              {camp ? `${camp.cecoCodigo} · ${camp.cecoProyecto}` : '—'}
                            </div>
                          </td>
                          <td>
                            <span className="pill pill-gray">
                              {getRecordFormLabel(r.form)}
                            </span>{' '}
                            {r.insurance && (
                              <span className="pill pill-blue">
                                {getInsuranceLabel(r.insurance)}
                              </span>
                            )}
                            <div
                              style={{
                                fontSize: 11.5,
                                color: 'var(--fpc-muted)',
                                marginTop: 3,
                              }}
                            >
                              {r.age ? `${r.age} años` : ''}
                              {r.weightKg ? ` · ${r.weightKg} kg` : ''}
                              {r.heightCm ? ` · ${r.heightCm} cm` : ''}
                            </div>
                          </td>
                          <td>
                            {r.screeningResult === 'POSITIVE' && (
                              <span className="pill pill-red">Positivo</span>
                            )}
                            {r.screeningResult === 'SUSPECTED' && (
                              <span className="pill pill-amber">Sospecha</span>
                            )}
                            {r.screeningResult === 'NEGATIVE' && (
                              <span className="pill pill-green">Negativo</span>
                            )}
                            {!r.screeningResult && <span>—</span>}
                          </td>
                          <td>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                              {Object.entries(r.examResults || {}).map(
                                ([examId, resVal]: [string, any]) => {
                                  const meta = examNameById[examId];
                                  const label = meta
                                    ? `${meta.cancerName} · ${meta.examName}`
                                    : examId;
                                  const resLabel =
                                    resVal === 'POSITIVE'
                                      ? 'Positivo'
                                      : resVal === 'SUSPECTED'
                                      ? 'Sospecha'
                                      : 'Negativo';
                                  return (
                                    <span key={examId} className="chip">
                                      {label}: <strong>{resLabel}</strong>
                                    </span>
                                  );
                                }
                              )}
                            </div>
                            {r.transcription && (
                              <div
                                style={{
                                  fontSize: 11.5,
                                  color: 'var(--fpc-teal)',
                                  marginTop: 4,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 5,
                                }}
                              >
                                <svg
                                  width="13"
                                  height="13"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2.2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  aria-hidden="true"
                                >
                                  <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                                  <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                                  <line x1="12" y1="19" x2="12" y2="23" />
                                  <line x1="8" y1="23" x2="16" y2="23" />
                                </svg>
                                <span>{r.transcription}</span>
                              </div>
                            )}
                          </td>
                          <td>
                            <span
                              className={`pill ${
                                r.consentStatus === 'SIGNED' ? 'pill-green' : 'pill-gray'
                              }`}
                            >
                              {r.consentStatus === 'SIGNED'
                                ? 'Firmado'
                                : r.consentStatus === 'REFUSED'
                                ? 'No firmado'
                                : 'Pendiente'}
                            </span>
                          </td>
                          <td>
                            {r.sepaStatus === 'PENDING_SEND' && (
                              <span className="pill pill-amber">Por enviar</span>
                            )}
                            {r.sepaStatus === 'SENT' && (
                              <span className="pill pill-blue">Enviado</span>
                            )}
                            {r.sepaStatus === 'ENROLLED' && (
                              <span className="pill pill-green">Enrolado SEPA</span>
                            )}
                            {r.sepaStatus === 'NOT_ELIGIBLE' && (
                              <span className="pill pill-gray">No aplica</span>
                            )}
                          </td>
                          <td>
                            <button
                              className="btn btn-sm"
                              onClick={() => setEditingRecord(structuredClone(r))}
                            >
                              Editar
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* VIEW 4: CONSULTA DE MAPAS */}
        {activeView === 'mapas' && (
          <div>
            <div className="page-header">
              <div>
                <h2 className="page-title">Consulta de Mapas</h2>
                <p className="page-sub">
                  Cobertura territorial de campañas y establecimientos de salud a nivel nacional (16,623 establecimientos sincronizados con el módulo de campañas).
                </p>
              </div>
            </div>
            <div className="card" style={{ padding: 0, overflow: 'hidden', height: '74vh' }}>
              <iframe
                src="https://saludmapdemo-app-afgfow-c79cb2-178-156-230-233.sslip.io/"
                style={{ width: '100%', height: '100%', border: 'none' }}
                title="Visor Territorial de Establecimientos de Salud"
              />
            </div>
          </div>
        )}

        {/* VIEW 5: MANTENIMIENTO */}
        {activeView === 'mantenimiento' && (
          <div>
            <div className="page-header">
              <div>
                <h2 className="page-title">Mantenimiento de Catálogos</h2>
                <p className="page-sub">
                  Catálogos maestros para los formularios web y el aplicativo móvil: no se utilizan valores genéricos como «Otros»; agregue aquí el ítem que requiera la operación.
                </p>
              </div>
            </div>

            <div className="tabs">
              <button
                className={`tab-btn ${mantTab === 'usuarios' ? 'active' : ''}`}
                onClick={() => setMantTab('usuarios')}
              >
                Usuarios
              </button>
              <button
                className={`tab-btn ${mantTab === 'tipos' ? 'active' : ''}`}
                onClick={() => setMantTab('tipos')}
              >
                Tipos de campaña
              </button>
              <button
                className={`tab-btn ${mantTab === 'tamizajes' ? 'active' : ''}`}
                onClick={() => setMantTab('tamizajes')}
              >
                Tipos de tamizaje
              </button>
              <button
                className={`tab-btn ${mantTab === 'cecos' ? 'active' : ''}`}
                onClick={() => setMantTab('cecos')}
              >
                Vínculo financiero
              </button>
              <button
                className={`tab-btn ${mantTab === 'encuestas' ? 'active' : ''}`}
                onClick={() => setMantTab('encuestas')}
              >
                Tipos de encuesta
              </button>
            </div>

            {mantTab === 'usuarios' && (
              <div className="two-col">
                <div className="card">
                  <h3 style={{ marginTop: 0 }}>Nuevo usuario</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div className="form-group">
                      <label>Nombre completo</label>
                      <input
                        className="input"
                        value={newUser.nombre}
                        onChange={(e) =>
                          setNewUser({ ...newUser, nombre: e.target.value })
                        }
                      />
                    </div>
                    <div className="form-group">
                      <label>Usuario o correo institucional</label>
                      <input
                        className="input"
                        value={newUser.username}
                        onChange={(e) =>
                          setNewUser({ ...newUser, username: e.target.value })
                        }
                      />
                    </div>
                    <div className="form-group">
                      <label>Rol</label>
                      <select
                        className="select"
                        value={newUser.rol}
                        onChange={(e) => setNewUser({ ...newUser, rol: e.target.value })}
                      >
                        <option value="Administrador">Administrador</option>
                        <option value="Coordinador">Coordinador</option>
                        <option value="Promotor">Promotor</option>
                      </select>
                    </div>
                    <button
                      className="btn btn-primary"
                      onClick={async () => {
                        if (!newUser.nombre || !newUser.username) return;
                        await fetch(`${API_BASE}/api/web/catalogos/usuarios`, {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify(newUser),
                        });
                        setNewUser({
                          nombre: '',
                          username: '',
                          rol: 'Promotor',
                          activo: true,
                        });
                        fetchBootstrap();
                      }}
                    >
                      Guardar usuario
                    </button>
                  </div>
                </div>
                <div className="card">
                  <h3 style={{ marginTop: 0 }}>Usuarios registrados</h3>
                  <table>
                    <thead>
                      <tr>
                        <th>Nombre</th>
                        <th>Usuario</th>
                        <th>Rol</th>
                        <th>Activo</th>
                      </tr>
                    </thead>
                    <tbody>
                      {store.usuarios.map((u: any) => (
                        <tr key={u.id}>
                          <td>{u.nombre}</td>
                          <td>{u.username}</td>
                          <td>{u.rol}</td>
                          <td>
                            <input
                              type="checkbox"
                              checked={u.activo}
                              onChange={async (e) => {
                                await fetch(
                                  `${API_BASE}/api/web/catalogos/usuarios/${u.id}`,
                                  {
                                    method: 'PATCH',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({ activo: e.target.checked }),
                                  }
                                );
                                fetchBootstrap();
                              }}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {mantTab === 'tipos' && (
              <div className="two-col">
                <div className="card">
                  <h3 style={{ marginTop: 0 }}>Nuevo tipo de campaña</h3>
                  <p style={{ fontSize: 12.5, color: 'var(--fpc-muted)' }}>
                    Los formularios usan exclusivamente estos tipos. No existe la opción «Otros».
                  </p>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input
                      className="input"
                      style={{ flex: 1 }}
                      placeholder="Nombre del tipo de campaña"
                      value={newTipoCamp}
                      onChange={(e) => setNewTipoCamp(e.target.value)}
                    />
                    <button
                      className="btn btn-primary"
                      onClick={async () => {
                        if (!newTipoCamp.trim()) return;
                        await fetch(`${API_BASE}/api/web/catalogos/tipos-campana`, {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ nombre: newTipoCamp.trim() }),
                        });
                        setNewTipoCamp('');
                        fetchBootstrap();
                      }}
                    >
                      Agregar
                    </button>
                  </div>
                </div>
                <div className="card">
                  <table>
                    <thead>
                      <tr>
                        <th>Tipo de campaña</th>
                        <th>Activo</th>
                      </tr>
                    </thead>
                    <tbody>
                      {store.tiposCampana.map((t: any) => (
                        <tr key={t.id}>
                          <td>{t.nombre}</td>
                          <td>
                            <input
                              type="checkbox"
                              checked={t.activo}
                              onChange={async (e) => {
                                await fetch(
                                  `${API_BASE}/api/web/catalogos/tipos-campana/${t.id}`,
                                  {
                                    method: 'PATCH',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({ activo: e.target.checked }),
                                  }
                                );
                                fetchBootstrap();
                              }}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {mantTab === 'tamizajes' && (
              <div className="two-col">
                <div className="card">
                  <h3 style={{ marginTop: 0 }}>Nuevo tipo de tamizaje</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div className="form-group">
                      <label>Nombre del tamizaje (Ej. Mama, Tiroides)</label>
                      <input
                        className="input"
                        value={newTamizaje.nombre}
                        onChange={(e) =>
                          setNewTamizaje({ ...newTamizaje, nombre: e.target.value })
                        }
                      />
                    </div>
                    <div className="form-group">
                      <label>Subdetalles o exámenes separados por coma</label>
                      <input
                        className="input"
                        placeholder="Examen clínico, Ecografía, Biopsia"
                        value={newTamizaje.subdetalles}
                        onChange={(e) =>
                          setNewTamizaje({ ...newTamizaje, subdetalles: e.target.value })
                        }
                      />
                    </div>
                    <button
                      className="btn btn-primary"
                      onClick={async () => {
                        if (!newTamizaje.nombre.trim()) return;
                        await fetch(`${API_BASE}/api/web/catalogos/tamizajes`, {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            nombre: newTamizaje.nombre.trim(),
                            subdetalles: newTamizaje.subdetalles
                              .split(',')
                              .map((s) => s.trim())
                              .filter(Boolean),
                          }),
                        });
                        setNewTamizaje({ nombre: '', subdetalles: '' });
                        fetchBootstrap();
                      }}
                    >
                      Agregar tamizaje
                    </button>
                  </div>
                </div>
                <div className="card">
                  <table>
                    <thead>
                      <tr>
                        <th>Tamizaje</th>
                        <th>Subdetalles / Exámenes</th>
                        <th>Activo</th>
                      </tr>
                    </thead>
                    <tbody>
                      {store.cancerTypes.map((ct: any) => (
                        <tr key={ct.id}>
                          <td>
                            <strong>{ct.name}</strong>
                          </td>
                          <td>{ct.exams.map((e: any) => e.name).join(', ')}</td>
                          <td>
                            <input
                              type="checkbox"
                              checked={ct.activo}
                              onChange={async (e) => {
                                await fetch(
                                  `${API_BASE}/api/web/catalogos/tamizajes/${ct.id}`,
                                  {
                                    method: 'PATCH',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({ activo: e.target.checked }),
                                  }
                                );
                                fetchBootstrap();
                              }}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {mantTab === 'cecos' && (
              <div className="two-col">
                <div className="card">
                  <h3 style={{ marginTop: 0 }}>Nuevo vínculo financiero</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <input
                      className="input"
                      placeholder="Código CECO (Ej. 805)"
                      value={newCeco.codigo}
                      onChange={(e) =>
                        setNewCeco({ ...newCeco, codigo: e.target.value })
                      }
                    />
                    <input
                      className="input"
                      placeholder="Proyecto (Ej. ALIADOS)"
                      value={newCeco.proyecto}
                      onChange={(e) =>
                        setNewCeco({ ...newCeco, proyecto: e.target.value })
                      }
                    />
                    <input
                      className="input"
                      placeholder="Descripción del proyecto o fondo"
                      value={newCeco.descripcion}
                      onChange={(e) =>
                        setNewCeco({ ...newCeco, descripcion: e.target.value })
                      }
                    />
                    <button
                      className="btn btn-primary"
                      onClick={async () => {
                        if (!newCeco.codigo || !newCeco.proyecto) return;
                        await fetch(`${API_BASE}/api/web/catalogos/cecos`, {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify(newCeco),
                        });
                        setNewCeco({ codigo: '', proyecto: '', descripcion: '' });
                        fetchBootstrap();
                      }}
                    >
                      Agregar vínculo financiero
                    </button>
                  </div>
                </div>
                <div className="card">
                  <table>
                    <thead>
                      <tr>
                        <th>Código</th>
                        <th>Proyecto</th>
                        <th>Descripción</th>
                      </tr>
                    </thead>
                    <tbody>
                      {store.cecos.map((c: any) => (
                        <tr key={c.codigo}>
                          <td>
                            <strong>{c.codigo}</strong>
                          </td>
                          <td>{c.proyecto}</td>
                          <td>{c.descripcion}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {mantTab === 'encuestas' && (
              <div className="two-col">
                <div className="card">
                  <h3 style={{ marginTop: 0 }}>Nueva encuesta de sensibilización</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <input
                      className="input"
                      placeholder="Nombre de la encuesta"
                      value={newEncuesta.nombre}
                      onChange={(e) =>
                        setNewEncuesta({ ...newEncuesta, nombre: e.target.value })
                      }
                    />
                    <textarea
                      className="textarea"
                      rows={5}
                      placeholder="¿Pregunta?|Opción 1/Opción 2"
                      value={newEncuesta.preguntasRaw}
                      onChange={(e) =>
                        setNewEncuesta({ ...newEncuesta, preguntasRaw: e.target.value })
                      }
                    />
                    <small style={{ color: 'var(--fpc-muted)' }}>
                      Escriba una pregunta por línea; coloque las opciones después de | separadas por /
                    </small>
                    <button
                      className="btn btn-primary"
                      onClick={async () => {
                        if (!newEncuesta.nombre.trim()) return;
                        const preguntas = newEncuesta.preguntasRaw
                          .split('\n')
                          .map((l) => l.trim())
                          .filter(Boolean)
                          .map((line) => {
                            const [texto, opts] = line.split('|');
                            return {
                              texto: texto.trim(),
                              opciones: opts
                                ? opts.split('/').map((o) => o.trim())
                                : ['Sí', 'No'],
                            };
                          });
                        await fetch(`${API_BASE}/api/web/catalogos/encuestas`, {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            nombre: newEncuesta.nombre.trim(),
                            preguntas,
                          }),
                        });
                        setNewEncuesta({ nombre: '', preguntasRaw: '' });
                        fetchBootstrap();
                      }}
                    >
                      Agregar encuesta
                    </button>
                  </div>
                </div>
                <div className="card">
                  <h3 style={{ marginTop: 0 }}>Encuestas configuradas</h3>
                  {store.surveys.map((s: any) => (
                    <div
                      key={s.id}
                      style={{
                        borderBottom: '1px solid var(--fpc-line)',
                        paddingBottom: 12,
                        marginBottom: 12,
                      }}
                    >
                      <div style={{ fontWeight: 700 }}>
                        {s.id} · {s.name}
                      </div>
                      <ol style={{ margin: '6px 0 0', paddingLeft: 20, fontSize: 13 }}>
                        {s.questions.map((q: any) => (
                          <li key={q.id}>
                            {q.text}{' '}
                            <span style={{ color: 'var(--fpc-muted)' }}>
                              ({q.options.join(' / ')})
                            </span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* MODAL 1: NUEVA / EDITAR CAMPAÑA (ESTÁNDAR Y CARAVANAS CON DETALLE POR DÍA) */}
      {campanaModalOpen && editingCampana && (
        <div className="modal-backdrop">
          <div className="modal-box">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 16,
              }}
            >
              <h3 style={{ margin: 0 }}>
                {editingCampana.isNew
                  ? 'Nueva campaña'
                  : `Editar ${editingCampana.id} · ${editingCampana.nombre}`}
              </h3>
              <button className="btn btn-sm" onClick={() => setCampanaModalOpen(false)}>
                ✕ Cerrar
              </button>
            </div>

            <div className="form-grid" style={{ marginBottom: 16 }}>
              <div className="form-group">
                <label>Tipo de campaña</label>
                <select
                  className="select"
                  value={editingCampana.tipo}
                  onChange={(e) =>
                    setEditingCampana({ ...editingCampana, tipo: e.target.value })
                  }
                >
                  {store.tiposCampana
                    .filter((t: any) => t.activo)
                    .map((t: any) => (
                      <option key={t.id} value={t.nombre}>
                        {t.nombre}
                      </option>
                    ))}
                </select>
              </div>

              <div className="form-group">
                <label>Vínculo financiero (CECO / Proyecto)</label>
                <select
                  className="select"
                  value={editingCampana.cecoCodigo}
                  onChange={(e) =>
                    setEditingCampana({ ...editingCampana, cecoCodigo: e.target.value })
                  }
                >
                  {store.cecos.map((c: any) => (
                    <option key={c.codigo} value={c.codigo}>
                      {c.codigo} · {c.proyecto}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Nombre de la campaña</label>
                <input
                  className="input"
                  placeholder="Ej. Prevención Integral 2026"
                  value={editingCampana.nombre}
                  onChange={(e) =>
                    setEditingCampana({ ...editingCampana, nombre: e.target.value })
                  }
                />
              </div>

              <div className="form-group" style={{ justifyContent: 'center' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="checkbox"
                    checked={editingCampana.visibleApp}
                    onChange={(e) =>
                      setEditingCampana({
                        ...editingCampana,
                        visibleApp: e.target.checked,
                      })
                    }
                  />
                  Mostrar en la aplicación móvil
                </label>
                <span style={{ fontSize: 12, color: 'var(--fpc-muted)' }}>
                  Público detectado para la ficha móvil:{' '}
                  <strong>{getCampaignAudienceLabel(editingCampana)}</strong>
                </span>
              </div>
            </div>

            {/* MODO A: CAMPAÑA ESTÁNDAR */}
            {editingCampana.tipo !== 'Caravanas' ? (
              <div
                style={{
                  border: '1px solid var(--fpc-line)',
                  borderRadius: 10,
                  padding: 18,
                  marginBottom: 16,
                }}
              >
                <h4 style={{ marginTop: 0 }}>Intervención y Tamizajes</h4>
                <div style={{ display: 'flex', gap: 20, marginBottom: 12, flexWrap: 'wrap' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <input
                      type="checkbox"
                      checked={editingCampana.intervenciones.includes('SCREENING')}
                      onChange={(e) => {
                        const set = new Set(editingCampana.intervenciones);
                        e.target.checked ? set.add('SCREENING') : set.delete('SCREENING');
                        setEditingCampana({
                          ...editingCampana,
                          intervenciones: Array.from(set),
                        });
                      }}
                    />
                    Tamizaje
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <input
                      type="checkbox"
                      checked={editingCampana.intervenciones.includes('AWARENESS')}
                      onChange={(e) => {
                        const set = new Set(editingCampana.intervenciones);
                        e.target.checked ? set.add('AWARENESS') : set.delete('AWARENESS');
                        setEditingCampana({
                          ...editingCampana,
                          intervenciones: Array.from(set),
                        });
                      }}
                    />
                    Sensibilización y Concientización
                  </label>
                </div>

                {editingCampana.intervenciones.includes('SCREENING') && (
                  <div
                    style={{
                      background: '#faf9f9',
                      padding: 14,
                      borderRadius: 8,
                      marginBottom: 14,
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 8 }}>
                      Tipo de tamizaje y subdetalles
                    </div>
                    <div className="form-grid">
                      {store.cancerTypes
                        .filter((ct: any) => ct.activo)
                        .map((ct: any) => {
                          const selectedExams: string[] =
                            editingCampana.screenings[ct.id] || [];
                          const parentChecked = selectedExams.length > 0;
                          return (
                            <div
                              key={ct.id}
                              style={{
                                border: '1px solid var(--fpc-line)',
                                borderRadius: 8,
                                padding: 10,
                                background: '#fff',
                              }}
                            >
                              <label style={{ fontWeight: 700, fontSize: 13 }}>
                                <input
                                  type="checkbox"
                                  checked={parentChecked}
                                  onChange={(e) => {
                                    const next = { ...editingCampana.screenings };
                                    if (e.target.checked) {
                                      next[ct.id] = ct.exams.map((x: any) => x.id);
                                    } else {
                                      delete next[ct.id];
                                    }
                                    setEditingCampana({
                                      ...editingCampana,
                                      screenings: next,
                                    });
                                  }}
                                />{' '}
                                {ct.name}
                              </label>
                              {parentChecked && (
                                <div
                                  style={{
                                    paddingLeft: 18,
                                    marginTop: 6,
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: 4,
                                  }}
                                >
                                  {ct.exams.map((ex: any) => (
                                    <label key={ex.id} style={{ fontSize: 12.5 }}>
                                      <input
                                        type="checkbox"
                                        checked={selectedExams.includes(ex.id)}
                                        onChange={(e) => {
                                          const set = new Set(selectedExams);
                                          e.target.checked
                                            ? set.add(ex.id)
                                            : set.delete(ex.id);
                                          const next = {
                                            ...editingCampana.screenings,
                                            [ct.id]: Array.from(set),
                                          };
                                          setEditingCampana({
                                            ...editingCampana,
                                            screenings: next,
                                          });
                                        }}
                                      />{' '}
                                      {ex.name}
                                    </label>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                    </div>
                  </div>
                )}

                {editingCampana.intervenciones.includes('AWARENESS') && (
                  <div
                    style={{
                      background: '#faf9f9',
                      padding: 14,
                      borderRadius: 8,
                      marginBottom: 14,
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 8 }}>
                      Encuestas de sensibilización
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                      {store.surveys.map((s: any) => (
                        <label key={s.id} className="chip" style={{ cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={editingCampana.surveyIds.includes(s.id)}
                            onChange={(e) => {
                              const set = new Set(editingCampana.surveyIds);
                              e.target.checked ? set.add(s.id) : set.delete(s.id);
                              setEditingCampana({
                                ...editingCampana,
                                surveyIds: Array.from(set),
                              });
                            }}
                          />
                          {s.id} · {s.name}
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                <h4 style={{ marginBottom: 10 }}>
                  Configuración territorial, Centro de salud y Fechas
                </h4>
                <div className="form-grid">
                  <div className="form-group">
                    <label>Región</label>
                    <select
                      className="select"
                      value={editingCampana.region}
                      onChange={(e) => {
                        const reg = e.target.value;
                        const provs = getProvincias(reg);
                        const prov = provs[0] || '';
                        const dists = getDistritos(reg, prov);
                        const dist = dists[0] || '';
                        ensureCentrosForLocation(reg, prov);
                        const centros = getCentrosForSelect(reg, prov, dist);
                        const firstCs = centros[0] || null;
                        setEditingCampana({
                          ...editingCampana,
                          region: reg,
                          provincia: prov,
                          distrito: dist,
                          centroSalud: firstCs
                            ? {
                                id: firstCs.id,
                                nombre: firstCs.nombre,
                                distrito: firstCs.distrito,
                              }
                            : null,
                        });
                      }}
                    >
                      {regionesDisponibles.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Provincia</label>
                    <select
                      className="select"
                      value={editingCampana.provincia}
                      onChange={(e) => {
                        const prov = e.target.value;
                        const dists = getDistritos(editingCampana.region, prov);
                        const dist = dists[0] || '';
                        ensureCentrosForLocation(editingCampana.region, prov);
                        const centros = getCentrosForSelect(
                          editingCampana.region,
                          prov,
                          dist
                        );
                        const firstCs = centros[0] || null;
                        setEditingCampana({
                          ...editingCampana,
                          provincia: prov,
                          distrito: dist,
                          centroSalud: firstCs
                            ? {
                                id: firstCs.id,
                                nombre: firstCs.nombre,
                                distrito: firstCs.distrito,
                              }
                            : null,
                        });
                      }}
                    >
                      {getProvincias(editingCampana.region).map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Distrito</label>
                    <select
                      className="select"
                      value={editingCampana.distrito}
                      onChange={(e) => {
                        const dist = e.target.value;
                        const centros = getCentrosForSelect(
                          editingCampana.region,
                          editingCampana.provincia,
                          dist
                        );
                        const csInDist =
                          centros.find(
                            (c: any) => normGeo(c.distrito) === normGeo(dist)
                          ) ||
                          centros[0] ||
                          editingCampana.centroSalud;
                        setEditingCampana({
                          ...editingCampana,
                          distrito: dist,
                          centroSalud: csInDist
                            ? {
                                id: csInDist.id,
                                nombre: csInDist.nombre,
                                distrito: csInDist.distrito,
                              }
                            : null,
                        });
                      }}
                    >
                      {getDistritos(
                        editingCampana.region,
                        editingCampana.provincia
                      ).map((d: string) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Centro poblado (opcional)</label>
                    <input
                      className="input"
                      placeholder="Ej. Huáscar, Canto Grande..."
                      value={editingCampana.centroPoblado || ''}
                      onChange={(e) =>
                        setEditingCampana({
                          ...editingCampana,
                          centroPoblado: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="form-group">
                    <label>
                      Centro de salud referente ({editingCampana.provincia},{' '}
                      {editingCampana.region})
                    </label>
                    <select
                      className="select"
                      value={editingCampana.centroSalud?.id || ''}
                      onChange={(e) => {
                        const list = getCentrosForSelect(
                          editingCampana.region,
                          editingCampana.provincia,
                          editingCampana.distrito
                        );
                        const cs = list.find((x: any) => x.id === e.target.value);
                        setEditingCampana({
                          ...editingCampana,
                          centroSalud: cs
                            ? { id: cs.id, nombre: cs.nombre, distrito: cs.distrito }
                            : null,
                        });
                      }}
                    >
                      <option value="">Seleccione centro de salud</option>
                      {getCentrosForSelect(
                        editingCampana.region,
                        editingCampana.provincia,
                        editingCampana.distrito
                      ).map((cs: any) => (
                        <option key={cs.id} value={cs.id}>
                          {cs.nombre} ({cs.distrito})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Fechas (Inicio / Fin)</label>
                    <div className="form-grid" style={{ gap: 8 }}>
                      <input
                        type="date"
                        className="input"
                        value={editingCampana.fechaInicio}
                        onChange={(e) =>
                          setEditingCampana({
                            ...editingCampana,
                            fechaInicio: e.target.value,
                          })
                        }
                      />
                      <input
                        type="date"
                        className="input"
                        value={editingCampana.fechaFin}
                        onChange={(e) =>
                          setEditingCampana({
                            ...editingCampana,
                            fechaFin: e.target.value,
                          })
                        }
                      />
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 18, marginTop: 14, flexWrap: 'wrap' }}>
                  <label>
                    <input
                      type="checkbox"
                      checked={editingCampana.registroBeneficiarios}
                      onChange={(e) =>
                        setEditingCampana({
                          ...editingCampana,
                          registroBeneficiarios: e.target.checked,
                        })
                      }
                    />{' '}
                    Registro de beneficiarios
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      checked={editingCampana.consentimiento}
                      onChange={(e) =>
                        setEditingCampana({
                          ...editingCampana,
                          consentimiento: e.target.checked,
                        })
                      }
                    />{' '}
                    Consentimiento
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      checked={editingCampana.resultados}
                      onChange={(e) =>
                        setEditingCampana({
                          ...editingCampana,
                          resultados: e.target.checked,
                        })
                      }
                    />{' '}
                    Resultados
                  </label>
                </div>
              </div>
            ) : (
              /* MODO B: CARAVANAS (DETALLE COMPLETO POR CADA DÍA / ACTIVIDAD) */
              <div style={{ marginBottom: 16 }}>
                <h4 style={{ marginBottom: 4 }}>
                  Actividades de la caravana (detalle completo por día)
                </h4>
                <p style={{ fontSize: 13, color: 'var(--fpc-muted)', marginTop: 0 }}>
                  Cada día de la caravana cuenta con su propia intervención, pruebas de tamizaje, encuestas, ubicación territorial, centro de salud referente y fechas.
                </p>

                {editingCampana.actividades.map((act: any, idx: number) => {
                  const actInts: string[] = act.intervenciones || [];
                  const actScreenings: Record<string, string[]> = act.screenings || {};
                  const actSurveys: string[] = act.surveyIds || [];
                  const actRegion = act.region || editingCampana.region || 'Lima';
                  const actProvincia =
                    act.provincia || getProvincias(actRegion)[0] || 'Lima';
                  const actDistrito =
                    act.distrito ||
                    getDistritos(actRegion, actProvincia)[0] ||
                    'San Juan de Lurigancho';
                  const actCentros = getCentrosForSelect(
                    actRegion,
                    actProvincia,
                    actDistrito
                  );

                  return (
                    <div
                      key={act.id || idx}
                      style={{
                        border: '1px solid var(--fpc-rule-strong)',
                        borderRadius: 10,
                        padding: 18,
                        marginBottom: 16,
                        background: '#fcfbfa',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginBottom: 12,
                          paddingBottom: 10,
                          borderBottom: '1px solid var(--fpc-line)',
                        }}
                      >
                        <strong style={{ fontSize: 15 }}>
                          Actividad {idx + 1} · Día {act.dia}
                        </strong>
                        {editingCampana.actividades.length > 1 && (
                          <button
                            className="btn btn-sm"
                            onClick={() => {
                              const next = editingCampana.actividades.filter(
                                (_: any, i: number) => i !== idx
                              );
                              setEditingCampana({
                                ...editingCampana,
                                actividades: next,
                              });
                            }}
                          >
                            Quitar día
                          </button>
                        )}
                      </div>

                      <div className="form-grid" style={{ marginBottom: 14 }}>
                        <div className="form-group">
                          <label>Día de la caravana</label>
                          <input
                            type="number"
                            min={1}
                            className="input"
                            value={act.dia}
                            onChange={(e) =>
                              updateActivity(idx, { dia: Number(e.target.value) })
                            }
                          />
                        </div>
                        <div className="form-group">
                          <label>Nombre de la actividad</label>
                          <input
                            className="input"
                            placeholder="Ej. Campaña médica de descarte, Charla preventiva..."
                            value={act.nombre}
                            onChange={(e) =>
                              updateActivity(idx, { nombre: e.target.value })
                            }
                          />
                        </div>
                      </div>

                      {/* Intervenciones del día */}
                      <div className="form-group" style={{ marginBottom: 12 }}>
                        <label>Intervención del Día {act.dia}</label>
                        <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
                          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 500 }}>
                            <input
                              type="checkbox"
                              checked={actInts.includes('SCREENING')}
                              onChange={(e) => {
                                const set = new Set(actInts);
                                e.target.checked
                                  ? set.add('SCREENING')
                                  : set.delete('SCREENING');
                                updateActivity(idx, {
                                  intervenciones: Array.from(set),
                                  ...(e.target.checked
                                    ? { consentimiento: true, resultados: true }
                                    : {}),
                                });
                              }}
                            />
                            Tamizaje
                          </label>
                          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 500 }}>
                            <input
                              type="checkbox"
                              checked={actInts.includes('AWARENESS')}
                              onChange={(e) => {
                                const set = new Set(actInts);
                                e.target.checked
                                  ? set.add('AWARENESS')
                                  : set.delete('AWARENESS');
                                updateActivity(idx, {
                                  intervenciones: Array.from(set),
                                });
                              }}
                            />
                            Sensibilización y Concientización
                          </label>
                        </div>
                      </div>

                      {/* Tamizajes del día */}
                      {actInts.includes('SCREENING') && (
                        <div
                          style={{
                            background: '#ffffff',
                            border: '1px solid var(--fpc-line)',
                            padding: 12,
                            borderRadius: 8,
                            marginBottom: 12,
                          }}
                        >
                          <div style={{ fontWeight: 700, fontSize: 12.5, marginBottom: 8 }}>
                            Pruebas de tamizaje para el Día {act.dia}
                          </div>
                          <div className="form-grid">
                            {store.cancerTypes
                              .filter((ct: any) => ct.activo)
                              .map((ct: any) => {
                                const selectedExams: string[] =
                                  actScreenings[ct.id] || [];
                                const parentChecked = selectedExams.length > 0;
                                return (
                                  <div
                                    key={ct.id}
                                    style={{
                                      border: '1px solid var(--fpc-line)',
                                      borderRadius: 6,
                                      padding: 9,
                                      background: '#faf9f9',
                                    }}
                                  >
                                    <label style={{ fontWeight: 700, fontSize: 12.5 }}>
                                      <input
                                        type="checkbox"
                                        checked={parentChecked}
                                        onChange={(e) => {
                                          const next = { ...actScreenings };
                                          if (e.target.checked) {
                                            next[ct.id] = ct.exams.map(
                                              (x: any) => x.id
                                            );
                                          } else {
                                            delete next[ct.id];
                                          }
                                          updateActivity(idx, { screenings: next });
                                        }}
                                      />{' '}
                                      {ct.name}
                                    </label>
                                    {parentChecked && (
                                      <div
                                        style={{
                                          paddingLeft: 18,
                                          marginTop: 5,
                                          display: 'flex',
                                          flexDirection: 'column',
                                          gap: 3,
                                        }}
                                      >
                                        {ct.exams.map((ex: any) => (
                                          <label
                                            key={ex.id}
                                            style={{ fontSize: 12, fontWeight: 400 }}
                                          >
                                            <input
                                              type="checkbox"
                                              checked={selectedExams.includes(ex.id)}
                                              onChange={(e) => {
                                                const set = new Set(selectedExams);
                                                e.target.checked
                                                  ? set.add(ex.id)
                                                  : set.delete(ex.id);
                                                updateActivity(idx, {
                                                  screenings: {
                                                    ...actScreenings,
                                                    [ct.id]: Array.from(set),
                                                  },
                                                });
                                              }}
                                            />{' '}
                                            {ex.name}
                                          </label>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                          </div>
                        </div>
                      )}

                      {/* Encuestas del día */}
                      {actInts.includes('AWARENESS') && (
                        <div
                          style={{
                            background: '#ffffff',
                            border: '1px solid var(--fpc-line)',
                            padding: 12,
                            borderRadius: 8,
                            marginBottom: 12,
                          }}
                        >
                          <div style={{ fontWeight: 700, fontSize: 12.5, marginBottom: 8 }}>
                            Encuestas de sensibilización para el Día {act.dia}
                          </div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                            {store.surveys.map((s: any) => (
                              <label
                                key={s.id}
                                className="chip"
                                style={{ cursor: 'pointer' }}
                              >
                                <input
                                  type="checkbox"
                                  checked={actSurveys.includes(s.id)}
                                  onChange={(e) => {
                                    const set = new Set(actSurveys);
                                    e.target.checked
                                      ? set.add(s.id)
                                      : set.delete(s.id);
                                    updateActivity(idx, {
                                      surveyIds: Array.from(set),
                                    });
                                  }}
                                />
                                {s.id} · {s.name}
                              </label>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Territorio, Centro de Salud y Fechas del día */}
                      <div className="form-grid">
                        <div className="form-group">
                          <label>Región</label>
                          <select
                            className="select"
                            value={actRegion}
                            onChange={(e) => {
                              const reg = e.target.value;
                              const prov = getProvincias(reg)[0] || '';
                              const dist = getDistritos(reg, prov)[0] || '';
                              ensureCentrosForLocation(reg, prov);
                              const cs = getCentrosForSelect(reg, prov, dist)[0] || null;
                              updateActivity(idx, {
                                region: reg,
                                provincia: prov,
                                distrito: dist,
                                centroSalud: cs
                                  ? {
                                      id: cs.id,
                                      nombre: cs.nombre,
                                      distrito: cs.distrito,
                                    }
                                  : null,
                              });
                            }}
                          >
                            {regionesDisponibles.map((r) => (
                              <option key={r} value={r}>
                                {r}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="form-group">
                          <label>Provincia</label>
                          <select
                            className="select"
                            value={actProvincia}
                            onChange={(e) => {
                              const prov = e.target.value;
                              const dist = getDistritos(actRegion, prov)[0] || '';
                              ensureCentrosForLocation(actRegion, prov);
                              const cs =
                                getCentrosForSelect(actRegion, prov, dist)[0] || null;
                              updateActivity(idx, {
                                provincia: prov,
                                distrito: dist,
                                centroSalud: cs
                                  ? {
                                      id: cs.id,
                                      nombre: cs.nombre,
                                      distrito: cs.distrito,
                                    }
                                  : null,
                              });
                            }}
                          >
                            {getProvincias(actRegion).map((p) => (
                              <option key={p} value={p}>
                                {p}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="form-group">
                          <label>Distrito</label>
                          <select
                            className="select"
                            value={actDistrito}
                            onChange={(e) => {
                              const dist = e.target.value;
                              const cs =
                                getCentrosForSelect(
                                  actRegion,
                                  actProvincia,
                                  dist
                                )[0] || act.centroSalud;
                              updateActivity(idx, {
                                distrito: dist,
                                centroSalud: cs
                                  ? {
                                      id: cs.id,
                                      nombre: cs.nombre,
                                      distrito: cs.distrito,
                                    }
                                  : null,
                              });
                            }}
                          >
                            {getDistritos(actRegion, actProvincia).map((d) => (
                              <option key={d} value={d}>
                                {d}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="form-group">
                          <label>Centro poblado (opcional)</label>
                          <input
                            className="input"
                            placeholder="Localidad o centro poblado..."
                            value={act.centroPoblado || ''}
                            onChange={(e) =>
                              updateActivity(idx, { centroPoblado: e.target.value })
                            }
                          />
                        </div>

                        <div className="form-group">
                          <label>Centro de salud referente</label>
                          <select
                            className="select"
                            value={act.centroSalud?.id || ''}
                            onChange={(e) => {
                              const cs = actCentros.find(
                                (x: any) => x.id === e.target.value
                              );
                              updateActivity(idx, {
                                centroSalud: cs
                                  ? {
                                      id: cs.id,
                                      nombre: cs.nombre,
                                      distrito: cs.distrito,
                                    }
                                  : null,
                              });
                            }}
                          >
                            <option value="">Seleccione centro de salud</option>
                            {actCentros.map((cs: any) => (
                              <option key={cs.id} value={cs.id}>
                                {cs.nombre} ({cs.distrito})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="form-group">
                          <label>Fechas de la actividad (Inicio / Fin)</label>
                          <div className="form-grid" style={{ gap: 8 }}>
                            <input
                              type="date"
                              className="input"
                              value={act.fechaInicio}
                              onChange={(e) =>
                                updateActivity(idx, { fechaInicio: e.target.value })
                              }
                            />
                            <input
                              type="date"
                              className="input"
                              value={act.fechaFin}
                              onChange={(e) =>
                                updateActivity(idx, { fechaFin: e.target.value })
                              }
                            />
                          </div>
                        </div>
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          gap: 18,
                          marginTop: 12,
                          flexWrap: 'wrap',
                          fontSize: 13,
                        }}
                      >
                        <label>
                          <input
                            type="checkbox"
                            checked={act.registroBeneficiarios ?? true}
                            onChange={(e) =>
                              updateActivity(idx, {
                                registroBeneficiarios: e.target.checked,
                              })
                            }
                          />{' '}
                          Registro de beneficiarios
                        </label>
                        <label>
                          <input
                            type="checkbox"
                            checked={act.consentimiento ?? false}
                            onChange={(e) =>
                              updateActivity(idx, {
                                consentimiento: e.target.checked,
                              })
                            }
                          />{' '}
                          Consentimiento
                        </label>
                        <label>
                          <input
                            type="checkbox"
                            checked={act.resultados ?? false}
                            onChange={(e) =>
                              updateActivity(idx, { resultados: e.target.checked })
                            }
                          />{' '}
                          Resultados
                        </label>
                      </div>
                    </div>
                  );
                })}

                <button
                  className="btn"
                  onClick={() => {
                    const nextDay = editingCampana.actividades.length + 1;
                    const lastAct =
                      editingCampana.actividades[
                        editingCampana.actividades.length - 1
                      ] || editingCampana;
                    setEditingCampana({
                      ...editingCampana,
                      actividades: [
                        ...editingCampana.actividades,
                        {
                          id: `ACT-NEW-${nextDay}`,
                          dia: nextDay,
                          nombre: `Actividad Día ${nextDay}`,
                          intervenciones: ['SCREENING'],
                          screenings: { MAMA: ['examen_clínico'] },
                          surveyIds: [],
                          region: lastAct.region || 'Lima',
                          provincia: lastAct.provincia || 'Lima',
                          distrito: lastAct.distrito || 'San Juan de Lurigancho',
                          centroPoblado: '',
                          centroSalud: lastAct.centroSalud || null,
                          fechaInicio: lastAct.fechaInicio || '2026-10-01',
                          fechaFin: lastAct.fechaFin || '2026-10-02',
                          registroBeneficiarios: true,
                          consentimiento: true,
                          resultados: true,
                        },
                      ],
                    });
                  }}
                >
                  + Agregar actividad diaria
                </button>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button className="btn" onClick={() => setCampanaModalOpen(false)}>
                Cancelar
              </button>
              <button className="btn btn-primary" onClick={saveCampanaForm}>
                {editingCampana.isNew ? 'Crear campaña' : 'Guardar cambios'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: VER DETALLE DE CAMPAÑA Y PREVISUALIZAR ENCUESTAS */}
      {detalleCampana && (
        <div className="modal-backdrop">
          <div className="modal-box">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 14,
              }}
            >
              <h3 style={{ margin: 0 }}>
                {detalleCampana.id} · {detalleCampana.nombre}
              </h3>
              <button className="btn btn-sm" onClick={() => setDetalleCampana(null)}>
                ✕ Cerrar
              </button>
            </div>

            <div className="tabs">
              <button
                className={`tab-btn ${detalleTab === 'resumen' ? 'active' : ''}`}
                onClick={() => setDetalleTab('resumen')}
              >
                Resumen
              </button>
              <button
                className={`tab-btn ${detalleTab === 'actividades' ? 'active' : ''}`}
                onClick={() => setDetalleTab('actividades')}
              >
                Actividades ({detalleCampana.actividades?.length || 0})
              </button>
            </div>

            {detalleTab === 'resumen' ? (
              <div>
                <div className="form-grid" style={{ marginBottom: 16 }}>
                  <div>
                    <strong>Tipo:</strong> {detalleCampana.tipo}
                  </div>
                  <div>
                    <strong>Vínculo financiero:</strong> {detalleCampana.cecoCodigo} ·{' '}
                    {detalleCampana.cecoProyecto}
                  </div>
                  <div>
                    <strong>Territorio:</strong> {detalleCampana.distrito},{' '}
                    {detalleCampana.provincia}, {detalleCampana.region}
                    {detalleCampana.centroPoblado
                      ? ` · ${detalleCampana.centroPoblado}`
                      : ''}
                  </div>
                  <div>
                    <strong>Centro de salud asociado:</strong>{' '}
                    {detalleCampana.centroSalud?.nombre || '—'}
                  </div>
                  <div>
                    <strong>Aplicación móvil:</strong>{' '}
                    {detalleCampana.visibleApp
                      ? `Visible (${getCampaignAudienceLabel(detalleCampana)})`
                      : 'No visible'}
                  </div>
                  <div>
                    <strong>Periodo:</strong> {detalleCampana.fechaInicio} al{' '}
                    {detalleCampana.fechaFin}
                  </div>
                </div>

                <h4>Encuestas seleccionadas</h4>
                {detalleCampana.surveyIds.length === 0 ? (
                  <p style={{ fontSize: 13, color: 'var(--fpc-muted)' }}>
                    Sin encuestas asignadas.
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {detalleCampana.surveyIds.map((sid: string) => {
                      const s = store.surveys.find((x: any) => x.id === sid);
                      if (!s) return null;
                      return (
                        <div
                          key={sid}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: 10,
                            border: '1px solid var(--fpc-line)',
                            borderRadius: 8,
                          }}
                        >
                          <span>
                            <strong>{s.id}</strong> · {s.name} ({s.questions.length}{' '}
                            preguntas)
                          </span>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              className="btn btn-sm"
                              onClick={() =>
                                setPreviewSurvey({ campana: detalleCampana, survey: s })
                              }
                            >
                              Previsualizar / Imprimir
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <div>
                {detalleCampana.tipo !== 'Caravanas' ||
                detalleCampana.actividades.length === 0 ? (
                  <p style={{ fontSize: 13.5 }}>
                    Esta campaña se ejecuta de manera continua (no dividida por días de caravana).
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {detalleCampana.actividades.map((a: any) => (
                      <div
                        key={a.id}
                        style={{
                          border: '1px solid var(--fpc-line)',
                          borderRadius: 10,
                          padding: 14,
                        }}
                      >
                        <div style={{ fontWeight: 700, fontSize: 14.5 }}>
                          Día {a.dia} · {a.nombre}
                        </div>
                        <div
                          style={{
                            fontSize: 13,
                            color: 'var(--fpc-muted)',
                            marginTop: 6,
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 4,
                          }}
                        >
                          <div>
                            <strong>Intervención:</strong>{' '}
                            {(a.intervenciones || [])
                              .map((i: string) =>
                                i === 'SCREENING'
                                  ? 'Tamizaje'
                                  : 'Sensibilización y Concientización'
                              )
                              .join(' · ') || '—'}
                          </div>
                          <div>
                            <strong>Territorio:</strong> {a.distrito}, {a.provincia},{' '}
                            {a.region}
                            {a.centroPoblado ? ` · ${a.centroPoblado}` : ''}
                          </div>
                          <div>
                            <strong>Centro de salud:</strong>{' '}
                            {a.centroSalud?.nombre || '—'}
                          </div>
                          <div>
                            <strong>Fechas:</strong> {a.fechaInicio} al {a.fechaFin}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUB-MODAL: PREVISUALIZAR E IMPRIMIR ENCUESTA */}
      {previewSurvey && (
        <div className="modal-backdrop">
          <div className="modal-box">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginBottom: 14,
              }}
            >
              <h3 style={{ margin: 0 }}>
                Previsualizar encuesta · {previewSurvey.survey.name}
              </h3>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => window.print()}
                >
                  Imprimir
                </button>
                <button
                  className="btn btn-sm"
                  onClick={() => setPreviewSurvey(null)}
                >
                  Volver al detalle
                </button>
              </div>
            </div>

            <div
              style={{
                border: '1px solid var(--fpc-line)',
                borderRadius: 12,
                padding: 20,
                background: '#fafafa',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 14,
                  paddingBottom: 12,
                  borderBottom: '1px solid var(--fpc-line)',
                }}
              >
                <img
                  src="/logo-fundacion.png"
                  alt="Fundación Peruana de Cáncer"
                  style={{ height: 38, width: 'auto', objectFit: 'contain' }}
                />
                <span className="pill pill-red">
                  Formulario Oficial de Sensibilización
                </span>
              </div>
              <div style={{ fontSize: 13.5, marginBottom: 14 }}>
                Campaña: <strong>{previewSurvey.campana.nombre}</strong> (
                {previewSurvey.campana.id}) · Encuesta:{' '}
                <strong>{previewSurvey.survey.name}</strong>
              </div>
              <ol style={{ paddingLeft: 20 }}>
                {previewSurvey.survey.questions.map((q: any) => (
                  <li key={q.id} style={{ marginBottom: 10 }}>
                    <div style={{ fontWeight: 600 }}>{q.text}</div>
                    <div style={{ display: 'flex', gap: 14, marginTop: 4 }}>
                      {q.options.map((opt: string) => (
                        <span key={opt} style={{ fontSize: 13 }}>
                          ☐ {opt}
                        </span>
                      ))}
                    </div>
                  </li>
                ))}
              </ol>
              <small style={{ color: 'var(--fpc-muted)' }}>
                Las respuestas son de marcado. Los nombres se imprimen desde el padrón de beneficiarios cuando el registro nominal está activo.
              </small>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: EDITAR BENEFICIARIO Y RESULTADOS POR PRUEBA */}
      {editingRecord && (
        <div className="modal-backdrop">
          <div className="modal-box" style={{ maxWidth: 560 }}>
            <h3 style={{ marginTop: 0 }}>
              Editar registro · {editingRecord.dni} ({editingRecord.fullName} ·{' '}
              {editingRecord.campaignId})
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {Object.keys(editingRecord.examResults || {}).map((examId) => {
                const meta = examNameById[examId];
                const label = meta
                  ? `${meta.cancerName} · ${meta.examName}`
                  : examId;
                return (
                  <div className="form-group" key={examId}>
                    <label>Resultado {label}</label>
                    <select
                      className="select"
                      value={editingRecord.examResults[examId]}
                      onChange={(e) =>
                        setEditingRecord({
                          ...editingRecord,
                          examResults: {
                            ...editingRecord.examResults,
                            [examId]: e.target.value,
                          },
                        })
                      }
                    >
                      <option value="SUSPECTED">Sospecha</option>
                      <option value="POSITIVE">Positivo</option>
                      <option value="NEGATIVE">Negativo</option>
                    </select>
                  </div>
                );
              })}

              <div className="form-group">
                <label>Requiere seguimiento</label>
                <select
                  className="select"
                  value={editingRecord.followUp ? 'Sí' : 'No'}
                  onChange={(e) =>
                    setEditingRecord({
                      ...editingRecord,
                      followUp: e.target.value === 'Sí',
                    })
                  }
                >
                  <option value="Sí">Sí</option>
                  <option value="No">No</option>
                </select>
              </div>

              <div className="form-group">
                <label>Consentimiento firmado</label>
                <select
                  className="select"
                  value={editingRecord.consentStatus}
                  onChange={(e) =>
                    setEditingRecord({
                      ...editingRecord,
                      consentStatus: e.target.value,
                    })
                  }
                >
                  <option value="SIGNED">Firmado</option>
                  <option value="REFUSED">No firmado</option>
                  <option value="PENDING">Pendiente</option>
                </select>
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: 10,
                marginTop: 18,
              }}
            >
              <button className="btn" onClick={() => setEditingRecord(null)}>
                Cancelar
              </button>
              <button className="btn btn-primary" onClick={saveEditedRecord}>
                Guardar cambios
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: IMPORTAR LISTA DE BENEFICIARIOS (CON DESCARGA DE PLANTILLA EXCEL/CSV Y ADJUNTO DE ARCHIVO) */}
      {importModalOpen && (
        <div className="modal-backdrop">
          <div className="modal-box" style={{ maxWidth: 740 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 10,
              }}
            >
              <h3 style={{ margin: 0 }}>Importar lista de beneficiarios</h3>
              <button
                className="btn btn-sm"
                onClick={() => setImportModalOpen(false)}
              >
                ✕ Cerrar
              </button>
            </div>

            <p style={{ fontSize: 13.5, color: 'var(--fpc-muted)', marginTop: 0 }}>
              Cargue pacientes registrados en campo hacia la campaña{' '}
              <strong>
                {currentCampanaBenObj
                  ? `${currentCampanaBenObj.id} · ${currentCampanaBenObj.nombre}`
                  : store.campanas[0]?.nombre}
              </strong>
              .
            </p>

            <div
              className="card"
              style={{ padding: 16, marginBottom: 14, background: '#fcfbfa' }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 10,
                  marginBottom: 10,
                }}
              >
                <div>
                  <strong style={{ fontSize: 14 }}>
                    1. Estructura oficial de la plantilla
                  </strong>
                  <div style={{ fontSize: 12.5, color: 'var(--fpc-muted)' }}>
                    El campo resultado admite Sospecha, Positivo o Negativo. Seguimiento y consentimiento admiten Sí o No.
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    className="btn btn-sm"
                    type="button"
                    onClick={() => downloadBeneficiariosTemplate('xlsx')}
                  >
                    Descargar plantilla Excel (.xlsx)
                  </button>
                  <button
                    className="btn btn-sm"
                    type="button"
                    onClick={() => downloadBeneficiariosTemplate('csv')}
                  >
                    Descargar plantilla CSV (.csv)
                  </button>
                </div>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>documento_identidad</th>
                      <th>nombres</th>
                      <th>telefono</th>
                      <th>resultado</th>
                      <th>seguimiento</th>
                      <th>consentimiento</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>45871236</td>
                      <td>María López</td>
                      <td>987654321</td>
                      <td>Sospecha</td>
                      <td>Sí</td>
                      <td>Sí</td>
                    </tr>
                    <tr>
                      <td>40112233</td>
                      <td>Rosa Quispe</td>
                      <td>912345678</td>
                      <td>Negativo</td>
                      <td>No</td>
                      <td>Sí</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="file-dropzone">
              <label htmlFor="archivoBeneficiarios" style={{ fontWeight: 700, fontSize: 14 }}>
                2. Adjuntar archivo Excel o CSV
              </label>
              <span style={{ fontSize: 12.5, color: 'var(--fpc-muted)' }}>
                Formatos admitidos: Excel (.xlsx, .xls) o valores separados por comas (.csv)
              </span>
              <input
                id="archivoBeneficiarios"
                type="file"
                accept=".xlsx,.xls,.csv,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                onChange={(e) => handleImportFileChange(e.target.files?.[0])}
              />
              {importFileName && (
                <div style={{ fontSize: 12.5, fontWeight: 600 }}>
                  Archivo seleccionado: {importFileName}
                </div>
              )}
            </div>

            {importStatusMsg && (
              <div
                style={{
                  marginTop: 12,
                  padding: '10px 14px',
                  borderRadius: 6,
                  fontSize: 13,
                  fontWeight: 600,
                  background: importStatusMsg.isError
                    ? 'var(--fpc-crimson-tint)'
                    : 'var(--fpc-sepa-tint)',
                  color: importStatusMsg.isError
                    ? 'var(--fpc-crimson)'
                    : 'var(--fpc-sepa-green)',
                }}
              >
                {importStatusMsg.text}
              </div>
            )}

            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: 10,
                marginTop: 18,
              }}
            >
              <button className="btn" onClick={() => setImportModalOpen(false)}>
                Cancelar
              </button>
              <button
                className="btn btn-primary"
                disabled={parsedImportRows.length === 0}
                onClick={confirmImportBeneficiarios}
              >
                Importar registros ({parsedImportRows.length})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
