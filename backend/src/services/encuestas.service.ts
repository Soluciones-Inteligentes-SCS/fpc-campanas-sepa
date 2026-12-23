import crypto from 'crypto';
import type {
  IndividualSurveyDto,
  SurveyDto,
  SurveyQuestionV2Dto,
} from '../../../shared/mobile-dtos';
import type {
  EncuestaCampana,
  EncuestaGrupal,
  OpcionEncuesta,
  PreguntaEncuesta,
  StoreState,
  TipoPregunta,
  UnifiedBeneficiaryRecord,
  WebCampaignModel,
} from '../seed-data';

/** Puntaje máximo del test grupal impreso. */
export const MAX_GRUPAL = 20;
/** Preguntas por ficha del test grupal. */
export const PREGUNTAS_GRUPAL = 10;

const TIPOS: TipoPregunta[] = ['SI_NO', 'UNICA', 'MULTIPLE', 'CORRECTA'];
const corto = () => crypto.randomUUID().slice(0, 8);
const valorValido = (v: unknown) => Number.isInteger(v) && (v as number) >= 1 && (v as number) <= 3;

/* ---------- Puntaje ---------- */

export function maxPregunta(q: PreguntaEncuesta): number {
  if (q.tipo === 'CORRECTA') return q.puntos ?? 1;
  if (q.tipo === 'MULTIPLE') return q.opciones.reduce((n, o) => n + o.valor, 0);
  return Math.max(0, ...q.opciones.map((o) => o.valor));
}

/** Busca la opción por id y, en fichas anteriores al generador, por su texto. */
const opcionDe = (q: PreguntaEncuesta, marca: string) =>
  q.opciones.find((o) => o.id === marca) ?? q.opciones.find((o) => o.texto === marca);

export function puntosPregunta(q: PreguntaEncuesta, marcas: string[]): number {
  const elegidas = marcas.map((m) => opcionDe(q, m)).filter((o): o is OpcionEncuesta => !!o);
  if (!elegidas.length) return 0;
  if (q.tipo === 'CORRECTA') return elegidas[0].correcta ? (q.puntos ?? 1) : 0;
  if (q.tipo === 'MULTIPLE') return [...new Set(elegidas)].reduce((n, o) => n + o.valor, 0);
  return elegidas[0].valor;
}

/**
 * Puntaje de la encuesta individual de una ficha. Lo calcula el servidor con lo que se marcó;
 * nadie lo escribe a mano. Las preguntas que no le tocaron no suman al máximo.
 */
export function puntaje(
  e: EncuestaCampana | null | undefined,
  r: Pick<UnifiedBeneficiaryRecord, 'surveyAnswers' | 'surveyQuestionIds'>,
): { surveyScore: number | null; surveyMaxScore: number | null } {
  if (!e) return { surveyScore: null, surveyMaxScore: null };
  const tocadas = r.surveyQuestionIds?.length
    ? e.preguntas.filter((q) => r.surveyQuestionIds!.includes(q.id))
    : e.preguntas;
  const respuestas = r.surveyAnswers ?? {};
  const respondio = tocadas.some((q) => respuestas[q.id]?.length);
  return {
    surveyScore: respondio ? tocadas.reduce((n, q) => n + puntosPregunta(q, respuestas[q.id] ?? []), 0) : null,
    surveyMaxScore: tocadas.reduce((n, q) => n + maxPregunta(q), 0),
  };
}

/* ---------- Validación de lo que manda la web ---------- */

export class EncuestaInvalida extends Error {
  constructor(public detalle: string) {
    super(detalle);
  }
}

function limpiarPregunta(x: Partial<PreguntaEncuesta>, grupal: boolean, i: number): PreguntaEncuesta {
  const n = `Pregunta ${i + 1}`;
  if (!x || !TIPOS.includes(x.tipo as TipoPregunta)) throw new EncuestaInvalida(`${n}: elige el tipo`);
  const texto = String(x.texto ?? '').trim();
  if (!texto) throw new EncuestaInvalida(`${n}: escribe la pregunta`);
  const tipo = x.tipo as TipoPregunta;
  const opciones = (Array.isArray(x.opciones) ? x.opciones : []).map((o: Partial<OpcionEncuesta>) => ({
    id: typeof o?.id === 'string' && o.id ? o.id.slice(0, 40) : corto(),
    texto: String(o?.texto ?? '').trim(),
    valor: grupal || tipo === 'CORRECTA' ? (valorValido(o?.valor) ? (o!.valor as number) : 1) : (o?.valor as number),
    ...(tipo === 'CORRECTA' ? { correcta: Boolean(o?.correcta) } : {}),
  }));
  if (tipo === 'SI_NO' && opciones.length !== 2) throw new EncuestaInvalida(`${n}: Sí/No lleva dos respuestas`);
  if (opciones.length < 2) throw new EncuestaInvalida(`${n}: agrega al menos dos respuestas`);
  if (opciones.some((o) => !o.texto)) throw new EncuestaInvalida(`${n}: hay una respuesta sin texto`);
  if (new Set(opciones.map((o) => o.texto.toLowerCase())).size !== opciones.length)
    throw new EncuestaInvalida(`${n}: hay respuestas repetidas`);
  if (new Set(opciones.map((o) => o.id)).size !== opciones.length) opciones.forEach((o) => (o.id = corto()));
  if (!grupal && tipo !== 'CORRECTA' && opciones.some((o) => !valorValido(o.valor)))
    throw new EncuestaInvalida(`${n}: cada respuesta vale de 1 a 3 puntos`);
  if (tipo === 'CORRECTA' && opciones.filter((o) => o.correcta).length !== 1)
    throw new EncuestaInvalida(`${n}: marca la respuesta correcta`);
  const puntos = tipo === 'CORRECTA' ? (valorValido(x.puntos) ? (x.puntos as number) : grupal ? 1 : NaN) : undefined;
  if (puntos !== undefined && Number.isNaN(puntos)) throw new EncuestaInvalida(`${n}: la respuesta correcta vale de 1 a 3 puntos`);
  return {
    id: typeof x.id === 'string' && x.id ? x.id.slice(0, 40) : corto(),
    tipo,
    texto,
    opciones,
    ...(puntos !== undefined ? { puntos } : {}),
  };
}

export function limpiarEncuesta(body: unknown, tipo: 'individual'): EncuestaCampana;
export function limpiarEncuesta(body: unknown, tipo: 'grupal'): EncuestaGrupal;
export function limpiarEncuesta(body: unknown, tipo: 'individual' | 'grupal'): EncuestaCampana | EncuestaGrupal {
  const b = (body ?? {}) as Partial<EncuestaGrupal>;
  const grupal = tipo === 'grupal';
  const nombre = String(b.nombre ?? '').trim();
  if (!nombre) throw new EncuestaInvalida('Escribe el nombre de la encuesta');
  const lista = Array.isArray(b.preguntas) ? b.preguntas : [];
  if (lista.length > 200) throw new EncuestaInvalida('El banco admite hasta 200 preguntas');
  const preguntas = lista.map((q, i) => limpiarPregunta(q, grupal, i));
  if (new Set(preguntas.map((q) => q.id)).size !== preguntas.length) preguntas.forEach((q) => (q.id = corto()));
  if (!grupal && !preguntas.length) throw new EncuestaInvalida('Agrega al menos una pregunta');
  const tope = preguntas.length;
  const pedido = Number(b.aplicar);
  const aplicar = grupal
    ? tope
      ? Math.min(tope, Number.isInteger(pedido) && pedido >= 1 ? pedido : PREGUNTAS_GRUPAL)
      : PREGUNTAS_GRUPAL
    : pedido;
  if (!grupal && (!Number.isInteger(aplicar) || aplicar < 1 || aplicar > tope))
    throw new EncuestaInvalida(`Se pueden aplicar de 1 a ${tope} preguntas`);
  const id = typeof b.id === 'string' && /^[\w-]{1,40}$/.test(b.id) ? b.id : `ENC-${corto()}`;
  return grupal
    ? { id, nombre, preguntas, aplicar, mismoSorteo: b.mismoSorteo !== false }
    : { id, nombre, preguntas, aplicar };
}

/* ---------- La campaña y la app ---------- */

/**
 * Mantiene lo derivado de las encuestas: `surveyIds` (lo lee la app anterior) y la
 * intervención de sensibilización.
 */
export function sincronizarEncuestas(c: WebCampaignModel) {
  const ids = c.encuestaIndividual ? [c.encuestaIndividual.id] : [];
  c.surveyIds = ids;
  for (const a of c.actividades ?? []) {
    a.surveyIds = ids;
    const tamizaje = Object.values(a.screenings ?? {}).some((v) => v.length);
    a.intervenciones = [
      ...(tamizaje ? (['SCREENING'] as const) : []),
      ...(c.encuestaIndividual || c.encuestaGrupal ? (['AWARENESS'] as const) : []),
    ];
  }
  const tamizaje = Object.values(c.screenings ?? {}).some((v) => v.length);
  c.intervenciones = [
    ...(tamizaje ? (['SCREENING'] as const) : []),
    ...(c.encuestaIndividual || c.encuestaGrupal ? (['AWARENESS'] as const) : []),
  ];
}

const TIPO_APP: Record<TipoPregunta, SurveyQuestionV2Dto['type']> = {
  SI_NO: 'YES_NO',
  UNICA: 'SINGLE',
  MULTIPLE: 'MULTIPLE',
  CORRECTA: 'CORRECT',
};

export function aIndividualSurveyDto(e: EncuestaCampana | null | undefined): IndividualSurveyDto | null {
  if (!e) return null;
  return {
    id: e.id,
    name: e.nombre,
    questionsToApply: e.aplicar,
    questions: e.preguntas.map((q) => ({
      id: q.id,
      type: TIPO_APP[q.tipo],
      text: q.texto,
      ...(q.tipo === 'CORRECTA' ? { points: q.puntos ?? 1 } : {}),
      options: q.opciones.map((o) => ({
        id: o.id,
        text: o.texto,
        value: q.tipo === 'CORRECTA' ? 0 : o.valor,
        ...(q.tipo === 'CORRECTA' ? { correct: !!o.correcta } : {}),
      })),
    })),
  };
}

/** Para la app anterior al generador: preguntas de opción única o múltiple, sin puntajes. */
export function aSurveyDto(e: EncuestaCampana): SurveyDto {
  return {
    id: e.id,
    name: e.nombre,
    questions: e.preguntas.map((q) => ({
      id: q.id,
      text: q.texto,
      type: q.tipo === 'MULTIPLE' ? 'MULTIPLE' : 'SINGLE',
      options: q.opciones.map((o) => o.texto),
    })),
  };
}

/* ---------- Conversión de almacenes anteriores ---------- */

/**
 * Las encuestas del catálogo global pasan a ser la encuesta individual de cada campaña que
 * las usaba. Se conservan los id de las preguntas (las fichas responden por id) y las
 * respuestas valen 1 punto hasta que coordinación las ajuste.
 */
export function normalizarEncuestas(state: Pick<StoreState, 'campanas' | 'surveys'>): boolean {
  let cambio = false;
  for (const c of state.campanas) {
    if (c.encuestaGrupal === undefined) {
      c.encuestaGrupal = null;
      cambio = true;
    }
    if (c.encuestaIndividual !== undefined) continue;
    cambio = true;
    const usadas = (c.surveyIds ?? [])
      .map((id) => state.surveys.find((s) => s.id === id))
      .filter((s): s is NonNullable<typeof s> => !!s);
    if (!usadas.length) {
      c.encuestaIndividual = null;
      sincronizarEncuestas(c);
      continue;
    }
    const preguntas: PreguntaEncuesta[] = usadas.flatMap((s) =>
      s.questions.map((q) => {
        const siNo =
          q.type === 'SINGLE' && q.options.length === 2 && /^s[ií]$/i.test(q.options[0]) && /^no$/i.test(q.options[1]);
        return {
          id: q.id,
          tipo: (q.type === 'MULTIPLE' ? 'MULTIPLE' : siNo ? 'SI_NO' : 'UNICA') as TipoPregunta,
          texto: q.text,
          opciones: q.options.map((t, i) => ({ id: `${q.id}-o${i + 1}`, texto: t, valor: 1 })),
        };
      }),
    );
    c.encuestaIndividual = {
      id: `ENC-${c.id}`,
      nombre: usadas.map((s) => s.name).join(' + '),
      preguntas,
      aplicar: preguntas.length,
    };
    sincronizarEncuestas(c);
  }
  return cambio;
}

/** Pre y post del test grupal: enteros de 0 a 20 o vacío. undefined = dato inválido. */
export function limpiarTestGrupal(v: unknown): { pre: number | null; post: number | null } | null | undefined {
  if (v === null) return null;
  if (!v || typeof v !== 'object') return undefined;
  const uno = (x: unknown) =>
    x === null || x === undefined || x === ''
      ? null
      : Number.isInteger(Number(x)) && Number(x) >= 0 && Number(x) <= MAX_GRUPAL
        ? Number(x)
        : undefined;
  const pre = uno((v as { pre?: unknown }).pre);
  const post = uno((v as { post?: unknown }).post);
  if (pre === undefined || post === undefined) return undefined;
  return pre === null && post === null ? null : { pre, post };
}

export const limpiarIds = (v: unknown): string[] =>
  Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string'))].slice(0, 200) : [];
