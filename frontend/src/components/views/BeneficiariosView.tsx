import { SyncNote, Referral } from './Sepa';
import { label } from '../../utils/sepa';
import React from 'react';
import { getInsuranceLabel, getRecordFormLabel } from '../../utils/campana.utils';

interface BeneficiariosViewProps {
  store: any;
  sync: any;
  manage: boolean;
  refresh: () => Promise<void>;
  filteredBeneficiarios: any[];
  examNameById: Record<string, { cancerName: string; examName: string }>;
  filtroCampanaBen: string;
  setFiltroCampanaBen: (c: string) => void;
  filtroTextoBen: string;
  setFiltroTextoBen: (q: string) => void;
  filtroEstadoBen: string;
  setFiltroEstadoBen: (s: string) => void;
  selectedSepaIds: string[];
  setSelectedSepaIds: (ids: string[]) => void;
  handleDerivarSepa: () => void;
  onOpenImportModal: () => void;
  exportBeneficiariosExcel: () => void;
  setEditingRecord: (rec: any) => void;
}

export function BeneficiariosView({
  store,
  sync,
  manage,
  refresh,
  filteredBeneficiarios,
  examNameById,
  filtroCampanaBen,
  setFiltroCampanaBen,
  filtroTextoBen,
  setFiltroTextoBen,
  filtroEstadoBen,
  setFiltroEstadoBen,
  selectedSepaIds,
  setSelectedSepaIds,
  handleDerivarSepa,
  onOpenImportModal,
  exportBeneficiariosExcel,
  setEditingRecord,
}: BeneficiariosViewProps) {
  const dialog = React.useRef<HTMLDialogElement>(null);
  const selected = store.records.filter((r: any) => selectedSepaIds.includes(r.clientId));
  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Beneficiarios registrados</h2>
          <p className="page-sub">
            Consulte los pacientes por campaña o visualice todo el padrón para filtrar y derivar casos
            sospechosos o positivos al Programa SEPA.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            className="btn btn-primary"
            disabled={!selected.length || !manage || !sync?.configured}
            onClick={() => dialog.current?.showModal()}
          >
            {filtroEstadoBen === 'FAILED' ? 'Reintentar' : 'Derivar a SEPA'} ({selectedSepaIds.length})
          </button>
          <button className="btn" onClick={onOpenImportModal}>
            Importar lista
          </button>
          <button className="btn" onClick={exportBeneficiariosExcel}>
            Exportar Excel
          </button>
        </div>
      </div>

      <SyncNote sync={sync} />
      <dialog className="sepa-confirm" ref={dialog}>
        <h3>Confirmar derivación a SEPA</h3>
        <p>
          Se compartirán datos personales de {selected.length} registros de{' '}
          {new Set(selected.map((r: any) => r.campaignId)).size} campañas, junto con la constancia de
          consentimiento y el responsable del envío.
        </p>
        <ul>
          {selected.map((r: any) => (
            <li key={r.clientId}>
              {r.fullName} · {r.documentType || 'DNI'} {r.dni} · {r.phone} ·{' '}
              {store.campanas.find((c: any) => c.id === r.campaignId)?.nombre} ·{' '}
              {label(r.screeningResult)}
            </li>
          ))}
        </ul>
        <div className="toolbar">
          <button className="btn" onClick={() => dialog.current?.close()}>
            Cancelar
          </button>
          <button
            className="btn btn-primary"
            onClick={() => {
              dialog.current?.close();
              handleDerivarSepa();
            }}
          >
            Confirmar envío
          </button>
        </div>
      </dialog>
      <div className="toolbar" aria-label="Derivación SEPA">
        {Object.entries({ READY: 'Por derivar', FAILED: 'No se pudo derivar', ACCEPTED: 'En SEPA' }).map(
          ([key, text]) => (
            <button
              key={key}
              className={'btn ' + (key === filtroEstadoBen ? 'btn-primary' : '')}
              aria-pressed={key === filtroEstadoBen}
              onClick={() => setFiltroEstadoBen(key === filtroEstadoBen ? 'Todos los estados' : key)}
            >
              {text}
            </button>
          ),
        )}
        <button className="btn" onClick={refresh}>
          Actualizar padrón
        </button>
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
          <option value="READY">Por derivar</option>
          <option value="FAILED">No se pudo derivar</option>
          <option value="QUEUE">En cola o enviando</option>
          <option value="ACCEPTED">En SEPA</option>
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
                  No hay beneficiarios registrados para los filtros seleccionados. Pulse «Limpiar
                  filtros» para ver todo el padrón.
                </td>
              </tr>
            ) : (
              filteredBeneficiarios.map((r: any) => {
                const camp = store.campanas.find((c: any) => c.id === r.campaignId);
                const canCheck =
                  manage && ['READY', 'FAILED'].includes(r.delivery) && !r.problems?.length;
                const isChecked = selectedSepaIds.includes(r.clientId);

                return (
                  <tr key={r.clientId}>
                    <td>
                      {canCheck && (
                        <input
                          type="checkbox"
                          aria-label={`Derivar a ${r.fullName}`}
                          checked={isChecked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedSepaIds([...selectedSepaIds, r.clientId]);
                            } else {
                              setSelectedSepaIds(selectedSepaIds.filter((id) => id !== r.clientId));
                            }
                          }}
                        />
                      )}
                    </td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{r.fullName}</div>
                      <div style={{ fontSize: 12, color: 'var(--fpc-muted)' }}>
                        {r.documentType || 'DNI'} · {r.dni} · Tel: {r.phone || '—'}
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
                      <span className="pill pill-gray">{getRecordFormLabel(r.form)}</span>{' '}
                      {r.insurance && (
                        <span className="pill pill-blue">{getInsuranceLabel(r.insurance)}</span>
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
                        {Object.entries(r.examResults || {}).map(([examId, resVal]: [string, any]) => {
                          const meta = examNameById[examId];
                          const label = meta ? `${meta.cancerName} · ${meta.examName}` : examId;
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
                        })}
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
                        className={`pill ${r.consentStatus === 'SIGNED' ? 'pill-green' : 'pill-gray'}`}
                      >
                        {r.consentStatus === 'SIGNED'
                          ? 'Firmado'
                          : r.consentStatus === 'REFUSED'
                            ? 'No firmado'
                            : 'Pendiente'}
                      </span>
                    </td>
                    <td>
                      <Referral row={r} refresh={refresh} manage={manage} />
                    </td>
                    <td>
                      <button
                        className="btn btn-sm"
                        disabled={!manage || ['QUEUED', 'SENDING'].includes(r.delivery)}
                        onClick={() => setEditingRecord(structuredClone(r))}
                      >
                        {r.delivery === 'INCOMPLETE' ? 'Completar datos' : 'Editar'}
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
  );
}
