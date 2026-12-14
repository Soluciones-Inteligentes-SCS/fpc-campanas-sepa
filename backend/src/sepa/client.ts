import { pool } from '../db/postgres';

export const statuses = [
  'RECEIVED',
  'IN_CONTACT',
  'NOT_ENROLLED',
  'ENROLLED',
  'ALREADY_ENROLLED',
  'CANCELLED',
];
export const uuid = /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;

export function configured() {
  const { SEPA_BASE_URL: base, CAMPAIGNS_API_TOKEN: token, FPC_JWT_SECRET } = process.env;
  if (!pool || !base || !token || token.trim().length < 32 || token === FPC_JWT_SECRET) return false;
  const url = new URL(base);
  return (
    !url.username &&
    !url.password &&
    !url.search &&
    !url.hash &&
    (url.protocol === 'https:' ||
      (process.env.NODE_ENV !== 'production' &&
        url.protocol === 'http:' &&
        ['localhost', '127.0.0.1'].includes(url.hostname)) ||
      internal(url))
  );
}

/**
 * HTTP solo hacia otro servicio de la misma red privada de Docker (nombre sin puntos), y solo si
 * se activa con SEPA_INTERNAL_NETWORK=yes. El tráfico no sale del servidor.
 */
export function internal(url: URL) {
  return (
    process.env.SEPA_INTERNAL_NETWORK === 'yes' &&
    url.protocol === 'http:' &&
    /^[a-z0-9][a-z0-9-]*$/i.test(url.hostname)
  );
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    public retryable: boolean,
    public errors?: unknown,
    public detail?: string,
  ) {
    super(code);
  }
}

export async function api(path: string, body?: unknown, method = body ? 'POST' : 'GET') {
  if (!configured()) throw new ApiError(503, 'NOT_CONFIGURED', false);
  try {
    const response = await fetch(process.env.SEPA_BASE_URL!.replace(/\/$/, '') + path, {
      method,
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
      headers: {
        Authorization: 'Bearer ' + process.env.CAMPAIGNS_API_TOKEN,
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await response.json().catch(() => null);
    if (!response.ok)
      throw new ApiError(
        response.status,
        data?.code || 'HTTP_' + response.status,
        response.status >= 500 || response.status === 429,
        data?.errors,
      );
    if (!data) throw Error('RESPUESTA_NO_JSON');
    return data;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    const cause = (e as { cause?: { code?: string } }).cause;
    // Solo el tipo técnico del fallo (p. ej. UND_ERR_CONNECT_TIMEOUT), nunca la URL ni la credencial.
    throw new ApiError(503, 'UNAVAILABLE', true, undefined, cause?.code ?? (e as Error).message);
  }
}
