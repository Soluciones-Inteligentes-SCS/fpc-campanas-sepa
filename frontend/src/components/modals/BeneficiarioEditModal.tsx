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

  return (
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
