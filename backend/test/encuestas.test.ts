import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import express from 'express';

delete process.env.DATABASE_URL;
process.env.FPC_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'fpc-encuestas-'));

const encuesta = {
  nombre: 'Conocimientos de cáncer de mama',
  aplicar: 2,
  preguntas: [
    {
      id: 'q1',
      tipo: 'SI_NO',
      texto: '¿Se ha hecho una mamografía?',
      opciones: [
        { id: 'si', texto: 'Sí', valor: 3 },
        { id: 'no', texto: 'No', valor: 1 },
      ],
    },
    {
      id: 'q2',
      tipo: 'MULTIPLE',
      texto: '¿Qué signos conoce?',
      opciones: [
        { id: 'a', texto: 'Bulto', valor: 2 },
        { id: 'b', texto: 'Secreción', valor: 2 },
        { id: 'c', texto: 'Ninguno', valor: 1 },
      ],
    },
    {
      id: 'q3',
      tipo: 'CORRECTA',
      texto: '¿Desde qué edad se recomienda la mamografía?',
      puntos: 3,
      opciones: [
        { id: 'x', texto: '20 años' },
        { id: 'y', texto: '40 años', correcta: true },
      ],
    },
  ],
};

test('puntaje: cada respuesta vale de 1 a 3, la correcta suma sus puntos y las que no tocaron no cuentan', async () => {
  const { limpiarEncuesta, puntaje, EncuestaInvalida } = await import('../src/services/encuestas.service');
  const e = limpiarEncuesta(encuesta, 'individual');
  assert.equal(e.aplicar, 2);

  // Todas las preguntas: 3 + (2+2) + 3.
  assert.deepEqual(puntaje({ ...e, aplicar: 3 }, { surveyAnswers: { q1: ['si'], q2: ['a', 'b'], q3: ['y'] } }), {
    surveyScore: 10,
    surveyMaxScore: 3 + 5 + 3,
  });
  // Le tocaron q1 y q3; la incorrecta vale 0.
  assert.deepEqual(
    puntaje(e, { surveyAnswers: { q1: ['no'], q3: ['x'] }, surveyQuestionIds: ['q1', 'q3'] }),
    { surveyScore: 1, surveyMaxScore: 6 },
  );
  // Fichas anteriores al generador respondían con el texto de la opción.
  assert.equal(puntaje(e, { surveyAnswers: { q1: ['Sí'] }, surveyQuestionIds: ['q1'] }).surveyScore, 3);
  assert.equal(puntaje(e, { surveyAnswers: {} }).surveyScore, null);

  const invalida = (cambio: (x: any) => void) => {
    const copia = structuredClone(encuesta) as any;
    cambio(copia);
    assert.throws(() => limpiarEncuesta(copia, 'individual'), EncuestaInvalida);
  };
  invalida((x) => (x.preguntas[0].opciones[0].valor = 4));
  invalida((x) => (x.preguntas[2].opciones[1].correcta = false));
  invalida((x) => (x.aplicar = 5));
  invalida((x) => (x.preguntas[1].opciones[1].texto = 'bulto'));
  // El test grupal admite el banco vacío y aplica 10 preguntas.
  const g = limpiarEncuesta({ nombre: 'Pre y post', preguntas: [] }, 'grupal');
  assert.equal(g.aplicar, 10);
  assert.equal(g.mismoSorteo, true);
});

test('las encuestas del catálogo pasan a la campaña y la app recibe la individual y el test grupal', async (t) => {
  const { mobileRouter } = await import('../src/routes/mobile.routes');
  const { store } = await import('../src/repositories/store.repository');
  const app = express();
  app.use(express.json());
  app.use('/api/mobile', mobileRouter);
  const server = app.listen(0, '127.0.0.1');
  t.after(() => {
    server.close();
    fs.rmSync(process.env.FPC_DATA_DIR!, { recursive: true, force: true });
  });
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${(server.address() as { port: number }).port}/api/mobile`;
  const call = async (method: string, url: string, body?: unknown) => {
    const r = await fetch(base + url, {
      method,
      body: body === undefined ? undefined : JSON.stringify(body),
      headers: { 'Content-Type': 'application/json' },
    });
    return { status: r.status, body: await r.json() };
  };

  const conEncuesta = store.campanas.find((c) => c.encuestaIndividual && c.visibleApp && c.estado === 'Activa')!;
  assert.ok(conEncuesta, 'alguna campaña del seed usa encuestas del catálogo');
  assert.deepEqual(conEncuesta.surveyIds, [conEncuesta.encuestaIndividual!.id]);
  assert.ok(conEncuesta.intervenciones.includes('AWARENESS'));
  conEncuesta.encuestaGrupal = { id: 'G1', nombre: 'Test', preguntas: [], aplicar: 10, mismoSorteo: true };

  const pull = await call('GET', '/sync/pull');
  const c = pull.body.campaigns.find((x: any) => x.id === conEncuesta.id);
  assert.equal(c.individualSurvey.id, conEncuesta.encuestaIndividual!.id);
  assert.ok(c.individualSurvey.questions[0].options[0].id);
  assert.deepEqual(c.groupTest, { maxScore: 20 });
  // La app anterior sigue encontrando la encuesta por surveyIds.
  assert.ok(pull.body.surveys.some((s: any) => s.id === conEncuesta.encuestaIndividual!.id));

  // Edición por sección del test grupal, con su validación.
  const r = store.records.find((x) => x.campaignId === conEncuesta.id && x.origen === 'APP_MOVIL')!;
  const v = r.sectionVersions?.groupTest ?? 0;
  const mal = await call('PATCH', `/records/${r.clientId}`, { section: 'groupTest', baseVersion: v, values: { groupTest: { pre: 25, post: 3 } } });
  assert.equal(mal.status, 400);
  const ok = await call('PATCH', `/records/${r.clientId}`, { section: 'groupTest', baseVersion: v, values: { groupTest: { pre: 6, post: 14 } } });
  assert.equal(ok.status, 200);
  assert.deepEqual(ok.body.groupTest, { pre: 6, post: 14 });
});
