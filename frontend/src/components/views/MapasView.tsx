import React from 'react';

export function MapasView() {
  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Consulta de Mapas</h2>
          <p className="page-sub">
            Cobertura territorial de campañas y establecimientos de salud a nivel nacional (16,623 establecimientos sincronizados con el módulo de campañas).
          </p>
        </div>
      </div>
      <div className="card" style={{ padding: 0, overflow: 'hidden', height: '74vh' }}>
        <iframe
          src="https://saludmapdemo-app-afgfow-c79cb2-178-156-230-233.sslip.io/"
          style={{ width: '100%', height: '100%', border: 'none' }}
          title="Visor Territorial de Establecimientos de Salud"
        />
      </div>
    </div>
  );
}
