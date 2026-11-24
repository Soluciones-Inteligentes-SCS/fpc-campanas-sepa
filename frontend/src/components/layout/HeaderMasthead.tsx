import React from 'react';
import { ViewKey } from '../../types/campanas.types';

interface HeaderMastheadProps {
  activeView: ViewKey;
  setActiveView: (view: ViewKey) => void;
  campanas: any[];
  records: any[];
}

export function HeaderMasthead({
  activeView,
  setActiveView,
  campanas,
  records,
}: HeaderMastheadProps) {
  return (
    <header className="masthead">
      <div className="masthead-inner">
        <div className="masthead-brand">
          <img
            src="/logo-fundacion.png"
            alt="Fundación Peruana de Cáncer"
            className="masthead-logo"
          />
          <div className="masthead-Rule" aria-hidden="true" />
          <div className="masthead-context">
            <h1 className="masthead-title">
              Gestión de Campañas Preventivas y Derivación al Programa SEPA
            </h1>
            <p className="masthead-subtitle">
              Coordinación territorial, tamizaje clínico y acompañamiento oncológico
            </p>
          </div>
        </div>

        <div className="masthead-status">
          <div className="sync-indicator" role="status" aria-atomic="true">
            <span className="sync-dot" aria-hidden="true" />
            <span>
              {campanas.filter((c: any) => c.visibleApp && c.estado === 'Activa').length}{' '}
              campañas activas en aplicativo móvil
            </span>
          </div>
          <span className="operator-badge">Coordinación FPC</span>
        </div>
      </div>

      {/* Horizontal Navigation Ribbon */}
      <nav className="nav-ribbon" aria-label="Secciones del sistema">
        <div className="nav-ribbon-inner">
          <div className="nav-list">
            <button
              className={`nav-item ${activeView === 'dashboard' ? 'active' : ''}`}
              onClick={() => setActiveView('dashboard')}
            >
              <span>Panorama y embudo SEPA</span>
            </button>
            <button
              className={`nav-item ${activeView === 'campanas' ? 'active' : ''}`}
              onClick={() => setActiveView('campanas')}
            >
              <span>Campañas</span>
              <span className="nav-item-count">{campanas.length}</span>
            </button>
            <button
              className={`nav-item ${activeView === 'beneficiarios' ? 'active' : ''}`}
              onClick={() => setActiveView('beneficiarios')}
            >
              <span>Padrón y derivación SEPA</span>
              <span className="nav-item-count">{records.length}</span>
            </button>
            <button
              className={`nav-item ${activeView === 'mapas' ? 'active' : ''}`}
              onClick={() => setActiveView('mapas')}
            >
              <span>Cobertura territorial</span>
            </button>
            <button
              className={`nav-item ${activeView === 'mantenimiento' ? 'active' : ''}`}
              onClick={() => setActiveView('mantenimiento')}
            >
              <span>Catálogos y mantenimiento</span>
            </button>
          </div>
        </div>
      </nav>
    </header>
  );
}
