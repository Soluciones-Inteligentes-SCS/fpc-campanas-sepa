import { SyncNote } from './Sepa';
import { label } from '../../utils/sepa';
import React from 'react';
import { ViewKey } from '../../types/campanas.types';
import { getCampaignAudienceLabel } from '../../utils/campana.utils';

interface DashboardViewProps {
  data: any;
  store: any;
  setActiveView: (view: ViewKey) => void;
  setFiltroCampanaBen: (id: string) => void;
  setFiltroEstadoBen: (status: string) => void;
  openNewCampanaModal: () => void;
}

export function DashboardView({
  data,
  store,
  setActiveView,
  setFiltroCampanaBen,
  setFiltroEstadoBen,
  openNewCampanaModal,
}: DashboardViewProps) {
  const [campaign, select] = React.useState('');
  const stats = data.byCampaign?.find((c: any) => c.campaignId === campaign) || data.embudo;
  const stages = [
    ['Participantes abordados', stats.participantes],
    ['Con prueba clínica', stats.evaluados],
    ['Sospecha o diagnóstico', stats.diagnosticoSospecha],
    ['Derivaciones recibidas', stats.enColaSepa],
    ['Contacto efectivo', stats.contactados],
    ['Pacientes activos', stats.activos],
  ] as const;
  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Trazabilidad clínica desde el tamizaje hasta el Programa SEPA</h2>
          <p className="page-sub">
            Seguimiento continuo de las personas atendidas en campañas de salud, caravanas regionales y
            jornadas comunitarias hasta su ingreso al acompañamiento oncológico.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            className="btn"
            onClick={() => {
              setActiveView('beneficiarios');
              setFiltroCampanaBen('ALL');
              setFiltroEstadoBen('Sospechoso o positivo');
            }}
          >
            Revisar casos con sospecha ({data.kpis.requierenContacto})
          </button>
          <button
            className="btn btn-primary"
            onClick={() => {
              setActiveView('campanas');
              openNewCampanaModal();
            }}
          >
            + Nueva campaña
          </button>
        </div>
      </div>

      {/* Connected Clinical Referral Pipeline Ledger */}
      <section className="clinical-ledger" aria-label="Flujo de conversión clínica SEPA">
        <div className="clinical-ledger-header">
          <div>
            <h3 className="clinical-ledger-title">Embudo de campaña y derivación al Programa SEPA</h3>
            <p className="clinical-ledger-desc">
              Consolidado de fichas registradas en jornadas preventivas y padrón de beneficiarios.
            </p>
          </div>
          <button
            className="btn btn-sm"
            onClick={() => {
              setFiltroCampanaBen(campaign || 'ALL');
              setFiltroEstadoBen('Todos los estados');
              setActiveView('beneficiarios');
            }}
          >
            Abrir padrón de beneficiarios
          </button>
        </div>

        <div className="sepa-filter">
          <select
            className="select"
            value={campaign}
            aria-label="Campaña del embudo"
            onChange={(e) => select(e.target.value)}
          >
            <option value="">Todas las campañas</option>
            {data.byCampaign?.map((c: any) => (
              <option key={c.campaignId} value={c.campaignId}>
                {c.name}
              </option>
            ))}
          </select>
          <SyncNote sync={data.sync} />
        </div>
        <div className="pipeline-strip">
          {stages.map(([title, count], i) => (
            <div
              key={title}
              className={
                'pipeline-stage ' +
                (i === 5 ? 'pipeline-stage-enrolled' : i === 2 ? 'pipeline-stage-alert' : '')
              }
            >
              <div className="pipeline-stage-name">{title}</div>
              <div className="pipeline-stage-figure">{count}</div>
              <div className="pipeline-stage-caption">
                {i === 0
                  ? 'Fichas registradas'
                  : i===5 ? (stats.enColaSepa ? Math.round(count*100/stats.enColaSepa)+' % de derivados' : 'Sin derivaciones')
                  : stages[i - 1][1]
                    ? Math.round((count * 100) / stages[i - 1][1]) + ' % de la etapa anterior'
                    : 'Sin base de comparación'}
              </div>
            </div>
          ))}
        </div>
        <div className="sepa-filter">
          <strong>{stats.enroladosSepa} enrolamientos atribuidos</strong>
          <span>{stats.previos} ya enrolados</span>
          <span>{stats.intentos} intentos de contacto</span>
          {stats.horasContacto != null && <span>Primer contacto en {stats.horasContacto} h de media</span>}
          {stats.horasEnrolamiento != null && <span>Enrolamiento en {stats.horasEnrolamiento} h de media</span>}
          {Object.entries(stats.cierres || {}).map(([key, value]) => (
            <span key={key}>
              {label(key)} · {String(value)}
            </span>
          ))}
        </div>
        <div className="ledger-summary-bar">
          <div className="ledger-metric">
            <span className="ledger-metric-label">Campañas activas / históricas</span>
            <span className="ledger-metric-val">
              {data.kpis.campanasActivas} de {data.kpis.totalCampanas}
            </span>
          </div>
          <div className="ledger-metric">
            <span className="ledger-metric-label">Fichas individuales en padrón</span>
            <span className="ledger-metric-val">{data.kpis.totalBeneficiarios}</span>
          </div>
          <div className="ledger-metric">
            <span className="ledger-metric-label">Casos que requieren contacto</span>
            <span className="ledger-metric-val" style={{ color: 'var(--fpc-crimson)' }}>
              {data.kpis.requierenContacto}
            </span>
          </div>
          <div className="ledger-metric">
            <span className="ledger-metric-label">Enrolados sobre derivados</span>
            <span className="ledger-metric-val" style={{ color: 'var(--fpc-sepa-green)' }}>
              {stats.enColaSepa > 0
                ? `${Math.round((stats.enroladosSepa / stats.enColaSepa) * 100)}%`
                : '0%'}
            </span>
          </div>
        </div>
      </section>

      <div className="two-col">
        <div className="card">
          <div className="card-header-row">
            <h3 className="card-section-title">Campañas recientes</h3>
            <button className="btn btn-sm" onClick={() => setActiveView('campanas')}>
              Ver todas las campañas
            </button>
          </div>
          <table>
            <thead>
              <tr>
                <th>Campaña</th>
                <th>Tipo</th>
                <th>Territorio</th>
                <th>Estado</th>
                <th style={{ textAlign: 'right' }}>Participantes</th>
              </tr>
            </thead>
            <tbody>
              {store.campanas.slice(0, 5).map((c: any) => (
                <tr key={c.id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{c.nombre}</div>
                    <div style={{ fontSize: 12, color: 'var(--fpc-muted)' }}>
                      {c.id} · Ficha: {getCampaignAudienceLabel(c)}
                    </div>
                  </td>
                  <td>{c.tipo}</td>
                  <td>
                    {c.distrito}, {c.region}
                  </td>
                  <td>
                    <span className={`pill ${c.estado === 'Activa' ? 'pill-green' : 'pill-gray'}`}>
                      {c.estado}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right', fontWeight: 600 }}>
                    {(
                      c.participantesHistoricos +
                      store.records.filter((r: any) => r.campaignId === c.id).length
                    ).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card">
          <div className="card-header-row">
            <h3 className="card-section-title">Población abordada por tipo de cáncer</h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {store.cancerTypes.map((ct: any) => {
              const total = 6343;
              const pct = Math.round(((ct.abordadosHistoricos || 0) / total) * 100);
              return (
                <div key={ct.id}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 13.5,
                      marginBottom: 5,
                    }}
                  >
                    <span>
                      <span
                        style={{
                          display: 'inline-block',
                          width: 8,
                          height: 8,
                          borderRadius: 2,
                          background: ct.color || '#E1254B',
                          marginRight: 8,
                        }}
                      />
                      <strong style={{ fontWeight: 600 }}>{ct.name}</strong>
                    </span>
                    <span style={{ color: 'var(--fpc-ink-secondary)' }}>
                      {(ct.abordadosHistoricos || 0).toLocaleString()} personas · {pct}%
                    </span>
                  </div>
                  <div
                    style={{
                      height: 6,
                      background: '#ece8e5',
                      borderRadius: 3,
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${pct}%`,
                        height: '100%',
                        background: ct.color || '#E1254B',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
