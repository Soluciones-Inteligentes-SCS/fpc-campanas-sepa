const labels: Record<string, string> = {
  READY: 'Por derivar',
  INCOMPLETE: 'Datos incompletos',
  NOT_ELIGIBLE: 'No aplica',
  QUEUED: 'En cola',
  SENDING: 'Enviando',
  FAILED: 'No se pudo derivar',
  ACCEPTED: 'Recibido',
  RECEIVED: 'Prospecto en SEPA',
  IN_CONTACT: 'En contacto',
  ENROLLED: 'Enrolado',
  ALREADY_ENROLLED: 'Ya estaba enrolado',
  NOT_ENROLLED: 'No enrolado',
  CANCELLED: 'Anulado',
  DECLINED: 'Rechazó participar',
  UNREACHABLE: 'Sin contacto',
  INVALID_DATA: 'Datos incorrectos',
  DO_NOT_CONTACT: 'No llamar',
  ORIENTATION_ONLY: 'Solo orientación',
  REFERRED_ELSEWHERE: 'Derivado a otra institución',
  OTHER: 'Otro motivo',
  STALE: 'El caso cambió. Revise los datos actualizados.',
  VERIFIED_CONTACT: 'Celular verificado en SEPA',
  NOT_REOPENABLE: 'No admite reapertura',
  CORRECTION_REQUIRED: 'Corrija el celular primero',
  VALIDATION_ERROR: 'Revise los datos enviados',
  UNAUTHORIZED: 'Revisar credencial del servicio',
  DUPLICATE: 'Conflicto de identidad o duplicado',
  UNAVAILABLE: 'SEPA no disponible',
  POSITIVE: 'Positivo',
  SUSPECTED: 'Sospechoso',
};
export const label = (key: string) => labels[key] || key;
export const localTime = (s: string) =>
  s
    ? new Date(s).toLocaleString('es-PE', {
        timeZone: 'America/Lima',
        dateStyle: 'short',
        timeStyle: 'short',
      })
    : 'Sin confirmar';
