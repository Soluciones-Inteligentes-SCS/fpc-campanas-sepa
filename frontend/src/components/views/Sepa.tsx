import { useState } from 'react';
import { authFetch, API_BASE } from '../../services/campanasApi';
import { label, localTime } from '../../utils/sepa';

export function SyncNote({ sync }: { sync: any }) {
  return (
    <p role="status" className="sync-note" data-warning={sync?.stale || sync?.unavailable}>
      {!sync?.configured
        ? 'Integración con SEPA sin configurar.'
        : sync.unavailable || sync.error
          ? 'SEPA no disponible. Los envíos pendientes permanecen en cola.'
          : sync.stale
            ? 'Datos pendientes de actualización.'
            : 'Según SEPA.'}{' '}
      Última sincronización en Lima · {localTime(sync?.last)}
    </p>
  );
}

export function Referral({
  row,
  refresh,
  manage,
}: {
  row: any;
  refresh: () => Promise<void>;
  manage: boolean;
}) {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const s = row.sepa;
  const base = process.env.NEXT_PUBLIC_SEPA_WEB_URL;
  async function run(action: string) {
    const value =
      action === 'refresh'
        ? ''
        : window
            .prompt(
              action === 'contact'
                ? 'Nuevo celular en SEPA'
                : action === 'cancel'
                  ? 'Motivo de anulación'
                  : 'Motivo de reapertura',
            )
            ?.trim();
    if (action !== 'refresh' && !value) return;
    if (action === 'cancel' && !window.confirm('¿Anular esta derivación en SEPA?')) return;
    setBusy(true);
    try {
      const response = await authFetch(API_BASE + '/api/web/sepa/' + s.referralId + '/' + action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          revision: s.revision,
          ...(action === 'contact' ? { phone: value } : { reason: value }),
        }),
      });
      const result = await response.json();
      setMessage(response.ok ? 'Actualizado en SEPA' : label(result.error));
      await refresh();
    } catch {
      setMessage('No se confirmó la operación. Actualice el caso.');
    } finally {
      setBusy(false);
    }
  }
  const editable = s?.revision && !['CANCELLED', 'ENROLLED', 'ALREADY_ENROLLED'].includes(s.status);
  return (
    <div className="referral">
      <span
        className={
          'pill ' +
          (s?.activePatient ? 'pill-green' : row.delivery === 'FAILED' ? 'pill-red' : 'pill-gray')
        }
      >
        {label(s?.status || row.delivery)}
      </span>
      {row.delivery !== 'NOT_ELIGIBLE' && row.problems?.length > 0 && (
        <div>{row.problems.join(' · ')}</div>
      )}
      {row.deliveryError && (
        <div>
          {label(row.deliveryError.code)} {row.deliveryError.errors?.map((e: any) => e.field).join(', ')}
        </div>
      )}
      {s && (
        <details>
          <summary>
            {s.contactAttempts ?? '—'} intentos · {localTime(s.updatedAt || row.requestedAt)}
          </summary>
          {s.closureReason && <strong>{label(s.closureReason)}</strong>}
          <div>Derivación · {localTime(row.requestedAt)}</div>
          <div>Primer contacto · {localTime(s.firstContactAt)}</div>
          {s.activePatient && <div>Paciente activo</div>}
          <ol>
            {s.history?.map((h: any, i: number) => (
              <li key={i}>
                {label(h.status)} · {localTime(h.at)}
              </li>
            ))}
          </ol>
          {base && (
            <a
              href={base.replace(/\/$/, '') + '/prospectos/' + s.prospectId}
              target="_blank"
              rel="noreferrer"
            >
              Abrir ficha en SEPA
            </a>
          )}
          {manage && (
            <div className="toolbar">
              <button className="btn btn-sm" disabled={busy} onClick={() => run('refresh')}>
                Actualizar
              </button>
              {editable && (
                <>
                  <button className="btn btn-sm" disabled={busy} onClick={() => run('contact')}>
                    Corregir celular en SEPA
                  </button>
                  {s.closureReason === 'INVALID_DATA' && (
                    <button className="btn btn-sm" disabled={busy} onClick={() => run('reopen')}>
                      Reabrir
                    </button>
                  )}
                  <button className="btn btn-sm" disabled={busy} onClick={() => run('cancel')}>
                    Anular
                  </button>
                </>
              )}
            </div>
          )}
          <div role="status">{message}</div>
        </details>
      )}
    </div>
  );
}
