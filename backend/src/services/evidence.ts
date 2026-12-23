import { PNG } from 'pngjs';
import { randomUUID } from 'node:crypto';
import type { UnifiedBeneficiaryRecord as Record, StoreState } from '../seed-data';

/** Menor de 18 o ficha infantil: firma el acompañante (decisión del 14/12). */
export const minor = (r: Pick<Record, 'form' | 'age'>) =>
  r.form === 'CHILD' || (typeof r.age === 'number' && r.age < 18);

export const eligible = (result: unknown) => result === 'SUSPECTED' || result === 'POSITIVE';

export function invalidate(r: Record) {
  delete r.evidenceId;
  r.signatureBase64 = null;
  if (r.consentStatus !== 'REFUSED') r.consentStatus = 'PENDING';
}

export function signature(input: unknown) {
  try {
    const bytes = Buffer.isBuffer(input) ? input : typeof input === 'string'
      ? Buffer.from(input.replace(/^data:image\/png;base64,/,''),'base64') : Buffer.alloc(0);
    if (bytes.length < 40 || bytes.length > 2_000_000 || bytes.readUInt32BE(16) > 3000 ||
        bytes.readUInt32BE(20) > 3000 || bytes[28] !== 0) return null;
    const {data} = PNG.sync.read(bytes);
    // Descartar imágenes totalmente uniformes o transparentes.
    for(let i=4;i<data.length;i+=4) {
      if ((data[i+3] || data[3]) && data.readUInt32BE(i)!==data.readUInt32BE(0)) {
        return 'data:image/png;base64,' + bytes.toString('base64');
      }
    }
  } catch { return null; }
  return null;
}

export function attach(r: Record, input: unknown, templates: StoreState['consentTemplates']) {
  const png = signature(input);
  const date = r.consentDecidedAt || '';
  if (!png || r.consentStatus === 'REFUSED' || !r.consentSignerName?.trim() ||
      !/T.*(Z|[+-]\d\d:\d\d)$/.test(date) || !(Date.parse(date) <= Date.now()) ||
      r.consentSignerRole !== (minor(r) ? 'GUARDIAN' : 'SELF') ||
      !templates.some(t=>t.id===r.consentTemplateId && t.version===r.consentTemplateVersion &&
        t.type===r.consentSignerRole)) return false;
  if (!r.evidenceId || r.signatureBase64 !== png) r.evidenceId = randomUUID();
  r.signatureBase64 = png;
  r.consentStatus = 'SIGNED';
  r.updatedAt = new Date().toISOString();
  return true;
}

export function sameConsent(a: Record,b: Record) {
  return (['dni','documentType','campaignId','form','fullName','consentTemplateId','consentTemplateVersion',
    'consentSignerName','consentSignerRole','consentDecidedAt'] as const).every(k=>a[k]===b[k]);
}
