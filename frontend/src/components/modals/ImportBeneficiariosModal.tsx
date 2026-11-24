import React from 'react';
import { ImportStatusMessage } from '../../types/campanas.types';
import { downloadBeneficiariosTemplate } from '../../utils/excel.utils';

interface ImportBeneficiariosModalProps {
  open: boolean;
  onClose: () => void;
  currentCampanaBenObj: any;
  fallbackCampanaName?: string;
  importFileName: string;
  importStatusMsg: ImportStatusMessage | null;
  parsedImportRows: any[];
  onFileChange: (file?: File | null) => void;
  onConfirmImport: () => Promise<void>;
}

export function ImportBeneficiariosModal({
  open,
  onClose,
  currentCampanaBenObj,
  fallbackCampanaName,
  importFileName,
  importStatusMsg,
  parsedImportRows,
  onFileChange,
  onConfirmImport,
}: ImportBeneficiariosModalProps) {
  if (!open) return null;

  return (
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
          <button className="btn btn-sm" onClick={onClose}>
            ✕ Cerrar
          </button>
        </div>

        <p style={{ fontSize: 13.5, color: 'var(--fpc-muted)', marginTop: 0 }}>
          Cargue pacientes registrados en campo hacia la campaña{' '}
          <strong>
            {currentCampanaBenObj
              ? `${currentCampanaBenObj.id} · ${currentCampanaBenObj.nombre}`
              : fallbackCampanaName}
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
            onChange={(e) => onFileChange(e.target.files?.[0])}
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
          <button className="btn" onClick={onClose}>
            Cancelar
          </button>
          <button
            className="btn btn-primary"
            disabled={parsedImportRows.length === 0}
            onClick={onConfirmImport}
          >
            Importar registros ({parsedImportRows.length})
          </button>
        </div>
      </div>
    </div>
  );
}
