import React from 'react';
import { getCampaignAudienceLabel } from '../../utils/campana.utils';

interface CampanaDetailModalProps {
  store: any;
  detalleCampana: any;
  detalleTab: 'resumen' | 'actividades';
  setDetalleTab: (t: 'resumen' | 'actividades') => void;
  onClose: () => void;
  onPreviewSurvey: (payload: { campana: any; survey: any }) => void;
}

export function CampanaDetailModal({
  store,
  detalleCampana,
  detalleTab,
  setDetalleTab,
  onClose,
  onPreviewSurvey,
}: CampanaDetailModalProps) {
  if (!detalleCampana) return null;

  return (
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
          <button className="btn btn-sm" onClick={onClose}>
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
                            onPreviewSurvey({ campana: detalleCampana, survey: s })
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
  );
}
