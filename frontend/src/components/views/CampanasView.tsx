import React from 'react';
import { getCampaignAudienceLabel } from '../../utils/campana.utils';

interface CampanasViewProps {
  store: any;
  filteredCampanas: any[];
  buscarCampana: string;
  setBuscarCampana: (q: string) => void;
  filtroTipoCampana: string;
  setFiltroTipoCampana: (t: string) => void;
  openNewCampanaModal: () => void;
  openEditCampanaModal: (c: any) => void;
  onSelectDetalleCampana: (c: any) => void;
}

export function CampanasView({
  store,
  filteredCampanas,
  buscarCampana,
  setBuscarCampana,
  filtroTipoCampana,
  setFiltroTipoCampana,
  openNewCampanaModal,
  openEditCampanaModal,
  onSelectDetalleCampana,
}: CampanasViewProps) {
  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Campañas</h2>
          <p className="page-sub">
            Crear, configurar, editar y consultar el detalle de cada campaña o caravana regional.
          </p>
        </div>
        <button className="btn btn-primary" onClick={openNewCampanaModal}>
          + Nueva campaña
        </button>
      </div>

      <div className="toolbar">
        <input
          className="input"
          style={{ minWidth: 280 }}
          placeholder="Buscar por nombre, código, distrito o región..."
          value={buscarCampana}
          onChange={(e) => setBuscarCampana(e.target.value)}
        />
        <select
          className="select"
          value={filtroTipoCampana}
          onChange={(e) => setFiltroTipoCampana(e.target.value)}
        >
          <option value="Todos los tipos">Todos los tipos</option>
          {store.tiposCampana
            .filter((t: any) => t.activo)
            .map((t: any) => (
              <option key={t.id} value={t.nombre}>
                {t.nombre}
              </option>
            ))}
        </select>
        {(buscarCampana || filtroTipoCampana !== 'Todos los tipos') && (
          <button
            className="btn"
            onClick={() => {
              setBuscarCampana('');
              setFiltroTipoCampana('Todos los tipos');
            }}
          >
            Limpiar filtros
          </button>
        )}
      </div>

      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>Código</th>
              <th>Campaña</th>
              <th>Tipo</th>
              <th>Territorio</th>
              <th>Centro de salud</th>
              <th>CECO / Proyecto</th>
              <th>Periodo</th>
              <th>App Móvil</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {filteredCampanas.map((c: any) => (
              <tr key={c.id}>
                <td>
                  <strong>{c.id}</strong>
                </td>
                <td>
                  <div style={{ fontWeight: 700 }}>{c.nombre}</div>
                  <div style={{ fontSize: 12, color: 'var(--fpc-muted)' }}>
                    {c.intervenciones.includes('SCREENING') ? 'Tamizaje' : ''}
                    {c.intervenciones.includes('SCREENING') &&
                    c.intervenciones.includes('AWARENESS')
                      ? ' · '
                      : ''}
                    {c.intervenciones.includes('AWARENESS')
                      ? 'Sensibilización y Concientización'
                      : ''}
                    {c.intervenciones.length === 0 ? 'Por actividades diarias' : ''}
                  </div>
                </td>
                <td>{c.tipo}</td>
                <td>
                  {c.distrito}, {c.provincia}, {c.region}
                  {c.centroPoblado ? ` · ${c.centroPoblado}` : ''}
                </td>
                <td>
                  {c.centroSalud ? (
                    <div>
                      <div>{c.centroSalud.nombre}</div>
                      <div style={{ fontSize: 12, color: 'var(--fpc-muted)' }}>
                        {c.centroSalud.distrito}
                      </div>
                    </div>
                  ) : (
                    '—'
                  )}
                </td>
                <td>
                  {c.cecoCodigo} · {c.cecoProyecto}
                </td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  {c.fechaInicio} a {c.fechaFin}
                </td>
                <td>
                  {c.visibleApp ? (
                    <span className="pill pill-blue">
                      Visible · {getCampaignAudienceLabel(c)}
                    </span>
                  ) : (
                    <span className="pill pill-gray">No visible</span>
                  )}
                </td>
                <td>
                  <span
                    className={`pill ${
                      c.estado === 'Activa' ? 'pill-green' : 'pill-gray'
                    }`}
                  >
                    {c.estado}
                  </span>
                </td>
                <td>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      className="btn btn-sm"
                      onClick={() => openEditCampanaModal(c)}
                    >
                      Editar
                    </button>
                    <button
                      className="btn btn-sm"
                      onClick={() => onSelectDetalleCampana(c)}
                    >
                      Ver detalle
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
