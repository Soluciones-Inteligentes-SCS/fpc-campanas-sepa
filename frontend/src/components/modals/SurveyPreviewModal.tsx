import React from 'react';

interface SurveyPreviewModalProps {
  previewSurvey: { campana: any; survey: any } | null;
  onClose: () => void;
}

export function SurveyPreviewModal({
  previewSurvey,
  onClose,
}: SurveyPreviewModalProps) {
  if (!previewSurvey) return null;

  return (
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
            <button className="btn btn-sm" onClick={onClose}>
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
  );
}
