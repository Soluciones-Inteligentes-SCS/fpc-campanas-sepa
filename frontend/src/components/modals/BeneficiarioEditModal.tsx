import React from 'react';

interface BeneficiarioEditModalProps {
  editingRecord: any;
  setEditingRecord: React.Dispatch<React.SetStateAction<any>>;
  examNameById: Record<string, { cancerName: string; examName: string }>;
  onClose: () => void;
  onSave: () => Promise<void>;
}

export function BeneficiarioEditModal({
  editingRecord,
  setEditingRecord,
  examNameById,
  onClose,
  onSave,
}: BeneficiarioEditModalProps) {
  if (!editingRecord) return null;

  const change = (key: string, value: string) => setEditingRecord((r: any) => ({ ...r, [key]: value }));
  return (
    <div className="modal-backdrop">
      <div className="modal-box" style={{ maxWidth: 560 }}>
        <h3 style={{ marginTop: 0 }}>
          Editar registro · {editingRecord.dni} ({editingRecord.fullName} · {editingRecord.campaignId})
        </h3>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {Object.keys(editingRecord.examResults || {}).map((examId) => {
            const meta = examNameById[examId];
            const label = meta ? `${meta.cancerName} · ${meta.examName}` : examId;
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

          <label>
            Celular en Campañas
            <input
              className="input"
              value={editingRecord.phone}
              onChange={(e) => change('phone', e.target.value)}
            />
          </label>
          {editingRecord.delivery !== 'ACCEPTED' && (
            <>
              <label>
                Nombre completo
                <input
                  className="input"
                  value={editingRecord.fullName}
                  onChange={(e) => change('fullName', e.target.value)}
                />
              </label>
              <label>
                Documento
                <select
                  className="select"
                  value={editingRecord.documentType || 'DNI'}
                  onChange={(e) => change('documentType', e.target.value)}
                >
                  {['DNI', 'CE', 'CPP'].map((type) => (
                    <option key={type}>{type}</option>
                  ))}
                </select>
                <input
                  className="input"
                  value={editingRecord.dni}
                  onChange={(e) => change('dni', e.target.value)}
                />
              </label>
              <details>
                <summary>Adjuntar constancia firmada</summary>
                <p>
                  Use la plantilla vigente. Si cambia la identidad debe adjuntar nuevamente la firma.
                </p>
                <label>
                  Firmante {editingRecord.form === 'CHILD' ? '(tutor)' : ''}
                  <input className="input" onChange={(e) => change('signer', e.target.value)} />
                </label>
                <label>
                  Fecha y hora de firma en Lima
                  <input
                    className="input"
                    type="datetime-local"
                    onChange={(e) => change('signedAt', e.target.value)}
                  />
                </label>
                <label>
                  Firma PNG, hasta 2 MB
                  <input
                    type="file"
                    accept="image/png"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      change('newSignature', '');
                      if (!file) return;
                      if (file.size > 2000000) return alert('La imagen supera 2 MB');
                      const reader = new FileReader();
                      reader.onload = () => change('newSignature', String(reader.result));
                      reader.readAsDataURL(file);
                    }}
                  />
                </label>
              </details>
            </>
          )}
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: 10,
            marginTop: 18,
          }}
        >
          <button className="btn" onClick={onClose}>
            Cancelar
          </button>
          <button className="btn btn-primary" onClick={onSave}>
            Guardar cambios
          </button>
        </div>
      </div>
    </div>
  );
}
