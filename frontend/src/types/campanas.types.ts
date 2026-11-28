export type ViewKey =
  | 'dashboard'
  | 'campanas'
  | 'beneficiarios'
  | 'mapas'
  | 'mantenimiento';

export type MantenimientoTabKey =
  | 'usuarios'
  | 'tipos'
  | 'tamizajes'
  | 'cecos'
  | 'encuestas'
  | 'seguridad';

export interface AuthUser {
  id: string;
  nombre: string;
  username: string;
  email: string;
  rol: 'Administrador' | 'Coordinador' | 'Promotor' | string;
}

export interface CentroSaludRef {
  id: string;
  nombre: string;
  distrito: string;
  region?: string;
  provincia?: string;
}

export interface ImportStatusMessage {
  text: string;
  isError?: boolean;
}
