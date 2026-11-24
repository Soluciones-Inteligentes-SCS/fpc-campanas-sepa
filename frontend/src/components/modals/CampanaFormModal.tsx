import React from 'react';
import { getCampaignAudienceLabel, normGeo } from '../../utils/campana.utils';

interface CampanaFormModalProps {
  store: any;
  editingCampana: any;
  setEditingCampana: React.Dispatch<React.SetStateAction<any>>;
  onClose: () => void;
  onSave: () => Promise<void>;
  regionesDisponibles: string[];
  getProvincias: (region: string) => string[];
  getDistritos: (region: string, provincia: string) => string[];
  getCentrosForSelect: (region: string, provincia: string, distrito?: string) => any[];
  ensureCentrosForLocation: (region?: string, provincia?: string) => Promise<void>;
  updateActivity: (idx: number, patch: Record<string, any>) => void;
}

export function CampanaFormModal({
  store,
  editingCampana,
  setEditingCampana,
  onClose,
  onSave,
  regionesDisponibles,
  getProvincias,
  getDistritos,
  getCentrosForSelect,
  ensureCentrosForLocation,
  updateActivity,
}: CampanaFormModalProps) {
  if (!editingCampana) return null;

  return (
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
          <button className="btn btn-sm" onClick={onClose}>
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
          <button className="btn" onClick={onClose}>
            Cancelar
          </button>
          <button className="btn btn-primary" onClick={onSave}>
            {editingCampana.isNew ? 'Crear campaña' : 'Guardar cambios'}
          </button>
        </div>
      </div>
    </div>
  );
}
