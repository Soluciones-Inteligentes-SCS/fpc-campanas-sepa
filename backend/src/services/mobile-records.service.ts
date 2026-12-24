import type {
  FindingDto,
  FindingStageType,
  ParticipantDto,
  RecordDto,
  RecordSectionType,
  ScreeningResultType,
} from '../../../shared/mobile-dtos';
import type { UnifiedBeneficiaryRecord as Rec } from '../seed-data';
import { eligible, invalidate, sameConsent } from './evidence';
import { missing } from '../sepa/referrals';
import { store } from '../repositories/store.repository';
import { limpiarIds, limpiarTestGrupal, puntaje } from './encuestas.service';

type Result = ScreeningResultType;
type Referral = { examen: string; delivery: string; sepa?: any; requestedAt?: string };

export const SECTIONS: Record<RecordSectionType, (keyof Rec)[]> = {
  document: ['documentType', 'dni'],
  identity: ['fullName', 'sex', 'age', 'insurance', 'weightKg', 'heightCm', 'priorSymptoms'],
  contact: ['phone', 'extraContactName', 'extraContactRelation', 'extraPhone'],
  companion: ['guardianName', 'guardianRelationship'],
  consent: [
    'consentStatus',
    'consentTemplateId',
    'consentTemplateVersion',
    'consentSignerName',
    'consentSignerRole',
    'consentDecidedAt',
  ],
  exams: ['testTaken', 'examsTaken', 'examResults', 'medicalIndication', 'followUp'],
  survey: ['surveyAnswers', 'surveyQuestionIds'],
  groupTest: ['groupTest'],
  observation: ['observationText'],
};

const RESULTS: Result[] = ['NEGATIVE', 'SUSPECTED', 'POSITIVE'];

/** Resultado global de la ficha: el más grave de sus pruebas. */
export function worst(results: Record<string, Result>, fallback: Result | null = null): Result | null {
  const values = Object.values(results);
  if (values.includes('POSITIVE')) return 'POSITIVE';
  if (values.includes('SUSPECTED')) return 'SUSPECTED';
  return values.length ? 'NEGATIVE' : fallback;
}

/** Limpia el mapa que manda la app: null o valores desconocidos = pendiente. */
export function cleanResults(input: unknown): Record<string, Result> {
  const out: Record<string, Result> = {};
  if (!input || typeof input !== 'object') return out;
  for (const [exam, value] of Object.entries(input as Record<string, unknown>))
    if (RESULTS.includes(value as Result)) out[exam] = value as Result;
  return out;
}

/** Recalcula lo que deriva de los resultados (resultado global, SEPA, seguimiento). */
export function derive(r: Rec, previous?: Rec) {
  r.screeningResult = worst(r.examResults, Object.keys(r.examResults).length ? null : r.screeningResult);
  const isEligible = eligible(r.screeningResult);
  r.appliesSepa = isEligible;
  r.followUp = Boolean(r.followUp || isEligible);
  r.sepaStatus =
    previous && ['SENT', 'ENROLLED', 'REJECTED'].includes(previous.sepaStatus)
      ? previous.sepaStatus
      : isEligible
        ? 'PENDING_SEND'
        : 'NOT_ELIGIBLE';
}

/** Registra quién cargó cada resultado que cambió. */
export function stampOrigins(r: Rec, before: Record<string, Result>, origin: 'FIELD' | 'HQ') {
  const origins = { ...(r.examResultOrigins ?? {}) };
  for (const [exam, value] of Object.entries(r.examResults))
    if (before[exam] !== value) origins[exam] = origin;
  for (const exam of Object.keys(origins)) if (!(exam in r.examResults)) delete origins[exam];
  r.examResultOrigins = origins;
}

export function bump(r: Rec, sections: RecordSectionType[]) {
  const versions = { ...(r.sectionVersions ?? {}) };
  for (const s of sections) versions[s] = (versions[s] ?? 0) + 1;
  r.sectionVersions = versions;
}

function changedSections(a: Rec | undefined, b: Rec): RecordSectionType[] {
  if (!a) return Object.keys(SECTIONS) as RecordSectionType[];
  return (Object.keys(SECTIONS) as RecordSectionType[]).filter((s) =>
    SECTIONS[s].some((k) => JSON.stringify(a[k] ?? null) !== JSON.stringify(b[k] ?? null)),
  );
}

/** Marca versiones y autor después de un guardado completo (PUT). */
export function trackFullSave(previous: Rec | undefined, next: Rec, actor: string | null) {
  next.sectionVersions = { ...(previous?.sectionVersions ?? {}) };
  bump(next, changedSections(previous, next));
  next.registeredBy = previous?.registeredBy ?? actor;
  next.updatedBy = actor ?? previous?.updatedBy ?? null;
}

/** Marca versiones, autor y origen de resultados después de una edición de la sede. */
export function trackWebEdit(previous: Rec, next: Rec, actor: string | null) {
  bump(next, changedSections(previous, next));
  stampOrigins(next, previous.examResults ?? {}, 'HQ');
  next.updatedBy = actor;
}

const sentStates = ['QUEUED', 'SENDING', 'ACCEPTED'];

function stageOf(ref: Referral | undefined, r: Rec): { stage: FindingStageType; at: string | null } {
  const sepa = ref?.sepa;
  if (!ref || ref.delivery === 'FAILED') {
    if (!ref && r.sepaStatus === 'ENROLLED') return { stage: 'ACTIVE', at: r.updatedAt };
    if (!ref && r.sepaStatus === 'REJECTED') return { stage: 'NOT_ENROLLED', at: r.updatedAt };
    if (!ref && r.sepaStatus === 'SENT') return { stage: 'SENT', at: r.updatedAt };
    return { stage: 'IN_REVIEW', at: ref?.requestedAt ?? null };
  }
  const status = sepa?.status;
  if (status === 'ENROLLED' || status === 'ALREADY_ENROLLED')
    return { stage: 'ACTIVE', at: sepa.enrolledAt ?? sepa.updatedAt ?? null };
  if (status === 'NOT_ENROLLED' || status === 'CANCELLED')
    return { stage: 'NOT_ENROLLED', at: sepa.updatedAt ?? null };
  if (status === 'IN_CONTACT' || sepa?.firstContactAt)
    return { stage: 'CONTACTED', at: sepa.firstContactAt ?? sepa.updatedAt ?? null };
  return { stage: 'SENT', at: sepa?.receivedAt ?? ref.requestedAt ?? null };
}

const referralFor = (refs: Referral[], exam: string) =>
  refs.find((x) => x.examen === exam) ?? refs.find((x) => x.examen === '');

export function findings(r: Rec, refs: Referral[]): FindingDto[] {
  return Object.entries(r.examResults ?? {})
    .filter(([, result]) => eligible(result))
    .map(([examId, result]) => {
      const ref = referralFor(refs, examId);
      const { stage, at } = stageOf(ref, r);
      return {
        examId,
        result,
        stage,
        stageAt: at,
        contactAttempts: ref?.sepa?.contactAttempts ?? 0,
        closureReason: ref?.sepa?.closureReason ?? null,
      };
    });
}

/** Un hallazgo ya entregado (o en entrega) a SEPA. */
export const sentFinding = (refs: Referral[], exam: string) => {
  const ref = referralFor(refs, exam);
  return Boolean(ref && sentStates.includes(ref.delivery));
};

export function locks(r: Rec, refs: Referral[]): ParticipantDto['locks'] {
  const out: ParticipantDto['locks'] = {};
  const anySent =
    refs.some((x) => sentStates.includes(x.delivery)) ||
    ['SENT', 'ENROLLED', 'REJECTED'].includes(r.sepaStatus);
  if (anySent) out.document = 'Ya se envió a SEPA. Para corregir el documento, avisa a la sede.';
  return out;
}

const userName = (id?: string | null) =>
  id ? (store.usuarios.find((u) => u.id === id)?.nombre ?? null) : null;

export function toParticipant(r: Rec & { referrals?: Referral[] }): ParticipantDto {
  const refs = r.referrals ?? [];
  const found = findings(r, refs);
  return {
    clientId: r.clientId,
    campaignId: r.campaignId,
    activityId: r.activityId ?? null,
    form: r.form,
    documentType: r.documentType ?? 'DNI',
    dni: r.dni,
    fullName: r.fullName,
    phone: r.phone,
    sex: r.sex,
    age: r.age,
    weightKg: r.weightKg,
    heightCm: r.heightCm,
    insurance: r.insurance,
    guardianName: r.guardianName,
    guardianRelationship: r.guardianRelationship ?? null,
    extraContactName: r.extraContactName,
    extraContactRelation: r.extraContactRelation ?? null,
    extraPhone: r.extraPhone,
    testTaken: r.testTaken,
    examsTaken: r.examsTaken,
    examResults: r.examResults ?? {},
    examResultOrigins: Object.fromEntries(
      Object.keys(r.examResults ?? {}).map((exam) => [
        exam,
        r.examResultOrigins?.[exam] ?? (r.origen === 'APP_MOVIL' ? 'FIELD' : 'HQ'),
      ]),
    ),
    surveyAnswers: r.surveyAnswers ?? {},
    surveyQuestionIds: r.surveyQuestionIds ?? [],
    ...puntaje(store.campanas.find((c) => c.id === r.campaignId)?.encuestaIndividual, r),
    groupTest: r.groupTest ?? null,
    observationText: r.observationText,
    transcription: r.transcription,
    consentStatus: r.consentStatus === 'SIGNED' && !r.evidenceId ? 'PENDING' : r.consentStatus,
    consentSignerName: r.consentSignerName,
    consentSignerRole: r.consentSignerRole,
    consentDecidedAt: r.consentDecidedAt,
    origin: r.origen,
    registeredBy: userName(r.registeredBy),
    registeredById: r.registeredBy ?? null,
    updatedBy: userName(r.updatedBy),
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
    sectionVersions: r.sectionVersions ?? {},
    locks: locks(r, refs),
    findings: found,
    missingForSepa: found.length
      ? missing(r).filter((m) => m !== 'Resultado no elegible' && m !== 'Conciliar registro histórico')
      : [],
  };
}

export class PatchError extends Error {
  constructor(
    public status: number,
    public code: string,
    public detail?: Record<string, unknown>,
  ) {
    super(code);
  }
}

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : null);
const strOrNull = (v: unknown) => {
  const s = str(v);
  return s ? s : null;
};
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const oneOf = <T extends string>(v: unknown, options: readonly T[]) =>
  options.includes(v as T) ? (v as T) : null;

/**
 * Aplica una sección sobre una copia de la ficha. Devuelve la ficha nueva.
 * Las reglas de bloqueo son las del servidor (ver 03 - Arquitectura, «Reglas de edición»).
 */
export function applySection(
  current: Rec,
  section: RecordSectionType,
  values: Partial<RecordDto>,
  refs: Referral[],
): Rec {
  const next: Rec = { ...current };
  const v = values as Record<string, unknown>;
  switch (section) {
    case 'document': {
      const type = oneOf(v.documentType, ['DNI', 'CE', 'CPP'] as const) ?? 'DNI';
      const dni = str(v.dni) ?? '';
      if (dni && !(type === 'DNI' ? /^\d{8}$/ : /^\d{9}$/).test(dni))
        throw new PatchError(400, 'INVALID_DOCUMENT');
      if (locks(current, refs).document && (dni !== current.dni || type !== (current.documentType ?? 'DNI')))
        throw new PatchError(423, 'SECTION_LOCKED');
      if (dni) {
        const duplicate = store.records.some(
          (r) =>
            r.clientId !== current.clientId &&
            r.campaignId === current.campaignId &&
            r.dni === dni &&
            (r.documentType ?? 'DNI') === type &&
            (r.activityId ?? null) === (current.activityId ?? null),
        );
        if (duplicate) throw new PatchError(409, 'DUPLICATE_DOCUMENT');
      }
      next.documentType = type;
      next.dni = dni;
      break;
    }
    case 'identity': {
      const name = str(v.fullName);
      if (!name) throw new PatchError(400, 'INVALID_NAME');
      next.fullName = name;
      next.sex = oneOf(v.sex, ['FEMALE', 'MALE'] as const);
      next.age = num(v.age);
      next.insurance = oneOf(v.insurance, ['SIS', 'ESSALUD', 'OTHER'] as const);
      next.weightKg = num(v.weightKg);
      next.heightCm = num(v.heightCm);
      next.priorSymptoms = strOrNull(v.priorSymptoms);
      break;
    }
    case 'contact': {
      const phone = str(v.phone) ?? '';
      const extra = strOrNull(v.extraPhone);
      if ((phone && !/^(\+51)?9\d{8}$/.test(phone)) || (extra && !/^(\+51)?9\d{8}$/.test(extra)))
        throw new PatchError(400, 'INVALID_PHONE');
      next.phone = phone;
      next.extraContactName = strOrNull(v.extraContactName);
      next.extraContactRelation = strOrNull(v.extraContactRelation);
      next.extraPhone = extra;
      break;
    }
    case 'companion':
      next.guardianName = strOrNull(v.guardianName);
      next.guardianRelationship = strOrNull(v.guardianRelationship);
      break;
    case 'consent':
      next.consentStatus = oneOf(v.consentStatus, ['PENDING', 'SIGNED', 'REFUSED'] as const) ?? 'PENDING';
      next.consentTemplateId = strOrNull(v.consentTemplateId);
      next.consentTemplateVersion = strOrNull(v.consentTemplateVersion);
      next.consentSignerName = strOrNull(v.consentSignerName);
      next.consentSignerRole = oneOf(v.consentSignerRole, ['SELF', 'GUARDIAN'] as const);
      next.consentDecidedAt = strOrNull(v.consentDecidedAt);
      break;
    case 'exams': {
      const results = cleanResults(v.examResults);
      for (const [exam, before] of Object.entries(current.examResults ?? {}))
        if (eligible(before) && sentFinding(refs, exam) && !eligible(results[exam]))
          throw new PatchError(423, 'FINDING_ALREADY_SENT', { examId: exam });
      const taken = Array.isArray(v.examsTaken) ? (v.examsTaken as unknown[]).map(String) : [];
      next.examsTaken = Array.from(new Set([...taken, ...Object.keys(results)]));
      next.testTaken = typeof v.testTaken === 'boolean' ? v.testTaken : next.examsTaken.length > 0;
      next.examResults = results;
      next.medicalIndication = strOrNull(v.medicalIndication);
      next.followUp = Boolean(v.followUp);
      stampOrigins(next, current.examResults ?? {}, 'FIELD');
      derive(next, current);
      break;
    }
    case 'survey': {
      const answers: Record<string, string[]> = {};
      if (v.surveyAnswers && typeof v.surveyAnswers === 'object')
        for (const [q, a] of Object.entries(v.surveyAnswers as Record<string, unknown>))
          if (Array.isArray(a)) answers[q] = a.map(String);
      next.surveyAnswers = answers;
      if ('surveyQuestionIds' in v) next.surveyQuestionIds = limpiarIds(v.surveyQuestionIds);
      break;
    }
    case 'groupTest': {
      const g = limpiarTestGrupal(v.groupTest);
      if (g === undefined) throw new PatchError(400, 'INVALID_GROUP_TEST');
      next.groupTest = g;
      break;
    }
    case 'observation':
      next.observationText = strOrNull(v.observationText);
      break;
    default:
      throw new PatchError(400, 'UNKNOWN_SECTION');
  }
  // La constancia vale para esa persona, ese texto y ese firmante.
  if (current.evidenceId && !sameConsent(current, next)) invalidate(next);
  if (section === 'consent' && next.consentStatus === 'SIGNED' && !current.evidenceId) {
    // La firma llega después por PUT /signature; hasta entonces queda pendiente.
    next.consentStatus = 'PENDING';
  }
  if (section === 'consent' && next.consentStatus === 'REFUSED') invalidate(next);
  return next;
}
