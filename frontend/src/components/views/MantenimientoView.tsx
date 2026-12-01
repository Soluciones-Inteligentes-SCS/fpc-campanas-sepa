import React, { useState } from 'react';
import { MantenimientoTabKey } from '../../types/campanas.types';
import {
  API_BASE,
  apiChangePassword,
  apiRegenerateUserInvite,
  authFetch,
} from '../../services/campanasApi';

interface MantenimientoViewProps {
  store: any;
  fetchBootstrap: () => Promise<void>;
}

export function MantenimientoView({
  store,
  fetchBootstrap,
}: MantenimientoViewProps) {
  const [mantTab, setMantTab] = useState<MantenimientoTabKey>('usuarios');
  const [newUser, setNewUser] = useState({
    nombre: '',
    username: '',
    rol: 'Promotor',
    activo: true,
  });
  const [generatedInvite, setGeneratedInvite] = useState<{
    nombre: string;
    email: string;
    link: string;
    copied?: boolean;
  } | null>(null);
  const [pwdForm, setPwdForm] = useState({
    currentPassword: '',
    newPassword: '',
  });
  const [pwdMsg, setPwdMsg] = useState<{ text: string; isError: boolean } | null>(
    null
  );
  const [newTipoCamp, setNewTipoCamp] = useState('');
  const [newTamizaje, setNewTamizaje] = useState({ nombre: '', subdetalles: '' });
  const [newCeco, setNewCeco] = useState({ codigo: '', proyecto: '', descripcion: '' });
  const [newEncuesta, setNewEncuesta] = useState({
    nombre: '',
    preguntasRaw:
      '¿Ha escuchado hablar del cáncer de mama?|Sí/No\n¿Acudiría a un chequeo preventivo?|Sí/Tal vez/No',
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Mantenimiento de Catálogos</h2>
          <p className="page-sub">
            Catálogos maestros para los formularios web y el aplicativo móvil: no se utilizan valores genéricos como «Otros»; agregue aquí el ítem que requiera la operación.
          </p>
        </div>
      </div>

      <div className="tabs">
        <button
          className={`tab-btn ${mantTab === 'usuarios' ? 'active' : ''}`}
          onClick={() => setMantTab('usuarios')}
        >
          Usuarios
        </button>
        <button
          className={`tab-btn ${mantTab === 'tipos' ? 'active' : ''}`}
          onClick={() => setMantTab('tipos')}
        >
          Tipos de campaña
        </button>
        <button
          className={`tab-btn ${mantTab === 'tamizajes' ? 'active' : ''}`}
          onClick={() => setMantTab('tamizajes')}
        >
          Tipos de tamizaje
        </button>
        <button
          className={`tab-btn ${mantTab === 'cecos' ? 'active' : ''}`}
          onClick={() => setMantTab('cecos')}
        >
          Vínculo financiero
        </button>
        <button
          className={`tab-btn ${mantTab === 'encuestas' ? 'active' : ''}`}
          onClick={() => setMantTab('encuestas')}
        >
          Tipos de encuesta
        </button>
        <button
          className={`tab-btn ${mantTab === 'seguridad' ? 'active' : ''}`}
          onClick={() => setMantTab('seguridad')}
        >
          Seguridad y auditoría
        </button>
      </div>

      {mantTab === 'usuarios' && (
        <div className="two-col">
          <div className="card">
            <h3 style={{ marginTop: 0 }}>Nuevo usuario</h3>
            <p style={{ fontSize: 12.5, color: 'var(--fpc-muted)', marginTop: -4 }}>
              Al registrar un usuario se generará un enlace único de activación para que la persona configure su propia contraseña validando su correo institucional.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="form-group">
                <label>Nombre completo</label>
                <input
                  className="input"
                  placeholder="Ej. Dra. Sofía Delgado"
                  value={newUser.nombre}
                  onChange={(e) =>
                    setNewUser({ ...newUser, nombre: e.target.value })
                  }
                />
              </div>
              <div className="form-group">
                <label>Correo electrónico institucional</label>
                <input
                  className="input"
                  placeholder="sdelgado@fpc.pe"
                  value={newUser.username}
                  onChange={(e) =>
                    setNewUser({ ...newUser, username: e.target.value })
                  }
                />
              </div>
              <div className="form-group">
                <label>Rol</label>
                <select
                  className="select"
                  value={newUser.rol}
                  onChange={(e) => setNewUser({ ...newUser, rol: e.target.value })}
                >
                  <option value="Administrador">Administrador</option>
                  <option value="Coordinador">Coordinador</option>
                  <option value="Promotor">Promotor</option>
                </select>
              </div>
              <button
                className="btn btn-primary"
                onClick={async () => {
                  if (!newUser.nombre.trim() || !newUser.username.trim()) return;
                  const res = await authFetch(
                    `${API_BASE}/api/web/catalogos/usuarios`,
                    {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify(newUser),
                    }
                  );
                  const created = await res.json();
                  if (res.ok && created.setupToken) {
                    const origin =
                      typeof window !== 'undefined'
                        ? window.location.origin
                        : 'http://localhost:3000';
                    setGeneratedInvite({
                      nombre: created.nombre,
                      email: created.email,
                      link: `${origin}/?setup=${encodeURIComponent(
                        created.setupToken
                      )}`,
                    });
                  }
                  setNewUser({
                    nombre: '',
                    username: '',
                    rol: 'Promotor',
                    activo: true,
                  });
                  fetchBootstrap();
                }}
              >
                Crear usuario y generar enlace
              </button>

              {generatedInvite && (
                <div
                  style={{
                    marginTop: 8,
                    padding: '12px 14px',
                    borderRadius: 8,
                    background: '#ECFDF5',
                    border: '1px solid #A7F3D0',
                    fontSize: 12.5,
                    color: '#064E3B',
                  }}
                >
                  <div style={{ fontWeight: 700, marginBottom: 4 }}>
                    Enlace de configuración para {generatedInvite.nombre} ({generatedInvite.email})
                  </div>
                  <div style={{ marginBottom: 8, color: '#047857' }}>
                    Comparta este enlace con el usuario para que valide su correo y cree su contraseña personal:
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <input
                      type="text"
                      readOnly
                      className="input"
                      style={{
                        fontSize: 11.5,
                        fontFamily: 'monospace',
                        background: '#FFFFFF',
                      }}
                      value={generatedInvite.link}
                    />
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      onClick={() => {
                        if (typeof navigator !== 'undefined') {
                          navigator.clipboard.writeText(generatedInvite.link);
                          setGeneratedInvite({
                            ...generatedInvite,
                            copied: true,
                          });
                        }
                      }}
                    >
                      {generatedInvite.copied ? 'Copiado' : 'Copiar link'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
          <div className="card">
            <h3 style={{ marginTop: 0 }}>Usuarios registrados</h3>
            <table>
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>Correo</th>
                  <th>Rol</th>
                  <th>Estado de cuenta</th>
                  <th>Enlace de contraseña</th>
                  <th>Activo</th>
                </tr>
              </thead>
              <tbody>
                {store.usuarios.map((u: any) => (
                  <tr key={u.id}>
                    <td>
                      <strong>{u.nombre}</strong>
                    </td>
                    <td>{u.email || u.username}</td>
                    <td>{u.rol}</td>
                    <td>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: 4,
                          background:
                            u.estadoCuenta === 'PENDIENTE_ACTIVACION'
                              ? '#FEF3C7'
                              : '#E6F4F0',
                          color:
                            u.estadoCuenta === 'PENDIENTE_ACTIVACION'
                              ? '#B45309'
                              : '#0D6B58',
                        }}
                      >
                        {u.estadoCuenta === 'PENDIENTE_ACTIVACION'
                          ? 'Pendiente de contraseña'
                          : 'Activa'}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={async () => {
                          const { ok, data } = await apiRegenerateUserInvite(
                            u.id
                          );
                          if (ok && data?.setupToken) {
                            const origin =
                              typeof window !== 'undefined'
                                ? window.location.origin
                                : 'http://localhost:3000';
                            const link = `${origin}/?setup=${encodeURIComponent(
                              data.setupToken
                            )}`;
                            if (typeof navigator !== 'undefined') {
                              navigator.clipboard.writeText(link);
                            }
                            setGeneratedInvite({
                              nombre: u.nombre,
                              email: u.email || u.username,
                              link,
                              copied: true,
                            });
                            fetchBootstrap();
                          }
                        }}
                      >
                        Generar link
                      </button>
                    </td>
                    <td>
                      <input
                        type="checkbox"
                        checked={u.activo}
                        onChange={async (e) => {
                          await authFetch(
                            `${API_BASE}/api/web/catalogos/usuarios/${u.id}`,
                            {
                              method: 'PATCH',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ activo: e.target.checked }),
                            }
                          );
                          fetchBootstrap();
                        }}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {mantTab === 'tipos' && (
        <div className="two-col">
          <div className="card">
            <h3 style={{ marginTop: 0 }}>Nuevo tipo de campaña</h3>
            <p style={{ fontSize: 12.5, color: 'var(--fpc-muted)' }}>
              Los formularios usan exclusivamente estos tipos. No existe la opción «Otros».
            </p>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                className="input"
                style={{ flex: 1 }}
                placeholder="Nombre del tipo de campaña"
                value={newTipoCamp}
                onChange={(e) => setNewTipoCamp(e.target.value)}
              />
              <button
                className="btn btn-primary"
                onClick={async () => {
                  if (!newTipoCamp.trim()) return;
                  await authFetch(`${API_BASE}/api/web/catalogos/tipos-campana`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ nombre: newTipoCamp.trim() }),
                  });
                  setNewTipoCamp('');
                  fetchBootstrap();
                }}
              >
                Agregar
              </button>
            </div>
          </div>
          <div className="card">
            <table>
              <thead>
                <tr>
                  <th>Tipo de campaña</th>
                  <th>Activo</th>
                </tr>
              </thead>
              <tbody>
                {store.tiposCampana.map((t: any) => (
                  <tr key={t.id}>
                    <td>{t.nombre}</td>
                    <td>
                      <input
                        type="checkbox"
                        checked={t.activo}
                        onChange={async (e) => {
                          await authFetch(
                            `${API_BASE}/api/web/catalogos/tipos-campana/${t.id}`,
                            {
                              method: 'PATCH',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ activo: e.target.checked }),
                            }
                          );
                          fetchBootstrap();
                        }}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {mantTab === 'tamizajes' && (
        <div className="two-col">
          <div className="card">
            <h3 style={{ marginTop: 0 }}>Nuevo tipo de tamizaje</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="form-group">
                <label>Nombre del tamizaje (Ej. Mama, Tiroides)</label>
                <input
                  className="input"
                  value={newTamizaje.nombre}
                  onChange={(e) =>
                    setNewTamizaje({ ...newTamizaje, nombre: e.target.value })
                  }
                />
              </div>
              <div className="form-group">
                <label>Subdetalles o exámenes separados por coma</label>
                <input
                  className="input"
                  placeholder="Examen clínico, Ecografía, Biopsia"
                  value={newTamizaje.subdetalles}
                  onChange={(e) =>
                    setNewTamizaje({ ...newTamizaje, subdetalles: e.target.value })
                  }
                />
              </div>
              <button
                className="btn btn-primary"
                onClick={async () => {
                  if (!newTamizaje.nombre.trim()) return;
                  await authFetch(`${API_BASE}/api/web/catalogos/tamizajes`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      nombre: newTamizaje.nombre.trim(),
                      subdetalles: newTamizaje.subdetalles
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    }),
                  });
                  setNewTamizaje({ nombre: '', subdetalles: '' });
                  fetchBootstrap();
                }}
              >
                Agregar tamizaje
              </button>
            </div>
          </div>
          <div className="card">
            <table>
              <thead>
                <tr>
                  <th>Tamizaje</th>
                  <th>Subdetalles / Exámenes</th>
                  <th>Activo</th>
                </tr>
              </thead>
              <tbody>
                {store.cancerTypes.map((ct: any) => (
                  <tr key={ct.id}>
                    <td>
                      <strong>{ct.name}</strong>
                    </td>
                    <td>{ct.exams.map((e: any) => e.name).join(', ')}</td>
                    <td>
                      <input
                        type="checkbox"
                        checked={ct.activo}
                        onChange={async (e) => {
                          await authFetch(
                            `${API_BASE}/api/web/catalogos/tamizajes/${ct.id}`,
                            {
                              method: 'PATCH',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ activo: e.target.checked }),
                            }
                          );
                          fetchBootstrap();
                        }}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {mantTab === 'cecos' && (
        <div className="two-col">
          <div className="card">
            <h3 style={{ marginTop: 0 }}>Nuevo vínculo financiero</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <input
                className="input"
                placeholder="Código CECO (Ej. 805)"
                value={newCeco.codigo}
                onChange={(e) =>
                  setNewCeco({ ...newCeco, codigo: e.target.value })
                }
              />
              <input
                className="input"
                placeholder="Proyecto (Ej. ALIADOS)"
                value={newCeco.proyecto}
                onChange={(e) =>
                  setNewCeco({ ...newCeco, proyecto: e.target.value })
                }
              />
              <input
                className="input"
                placeholder="Descripción del proyecto o fondo"
                value={newCeco.descripcion}
                onChange={(e) =>
                  setNewCeco({ ...newCeco, descripcion: e.target.value })
                }
              />
              <button
                className="btn btn-primary"
                onClick={async () => {
                  if (!newCeco.codigo || !newCeco.proyecto) return;
                  await authFetch(`${API_BASE}/api/web/catalogos/cecos`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(newCeco),
                  });
                  setNewCeco({ codigo: '', proyecto: '', descripcion: '' });
                  fetchBootstrap();
                }}
              >
                Agregar vínculo financiero
              </button>
            </div>
          </div>
          <div className="card">
            <table>
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Proyecto</th>
                  <th>Descripción</th>
                </tr>
              </thead>
              <tbody>
                {store.cecos.map((c: any) => (
                  <tr key={c.codigo}>
                    <td>
                      <strong>{c.codigo}</strong>
                    </td>
                    <td>{c.proyecto}</td>
                    <td>{c.descripcion}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {mantTab === 'encuestas' && (
        <div className="two-col">
          <div className="card">
            <h3 style={{ marginTop: 0 }}>Nueva encuesta de sensibilización</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <input
                className="input"
                placeholder="Nombre de la encuesta"
                value={newEncuesta.nombre}
                onChange={(e) =>
                  setNewEncuesta({ ...newEncuesta, nombre: e.target.value })
                }
              />
              <textarea
                className="textarea"
                rows={5}
                placeholder="¿Pregunta?|Opción 1/Opción 2"
                value={newEncuesta.preguntasRaw}
                onChange={(e) =>
                  setNewEncuesta({ ...newEncuesta, preguntasRaw: e.target.value })
                }
              />
              <small style={{ color: 'var(--fpc-muted)' }}>
                Escriba una pregunta por línea; coloque las opciones después de | separadas por /
              </small>
              <button
                className="btn btn-primary"
                onClick={async () => {
                  if (!newEncuesta.nombre.trim()) return;
                  const preguntas = newEncuesta.preguntasRaw
                    .split('\n')
                    .map((l) => l.trim())
                    .filter(Boolean)
                    .map((line) => {
                      const [texto, opts] = line.split('|');
                      return {
                        texto: texto.trim(),
                        opciones: opts
                          ? opts.split('/').map((o) => o.trim())
                          : ['Sí', 'No'],
                      };
                    });
                  await authFetch(`${API_BASE}/api/web/catalogos/encuestas`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      nombre: newEncuesta.nombre.trim(),
                      preguntas,
                    }),
                  });
                  setNewEncuesta({ nombre: '', preguntasRaw: '' });
                  fetchBootstrap();
                }}
              >
                Agregar encuesta
              </button>
            </div>
          </div>
          <div className="card">
            <h3 style={{ marginTop: 0 }}>Encuestas configuradas</h3>
            {store.surveys.map((s: any) => (
              <div
                key={s.id}
                style={{
                  borderBottom: '1px solid var(--fpc-line)',
                  paddingBottom: 12,
                  marginBottom: 12,
                }}
              >
                <div style={{ fontWeight: 700 }}>
                  {s.id} · {s.name}
                </div>
                <ol style={{ margin: '6px 0 0', paddingLeft: 20, fontSize: 13 }}>
                  {s.questions.map((q: any) => (
                    <li key={q.id}>
                      {q.text}{' '}
                      <span style={{ color: 'var(--fpc-muted)' }}>
                        ({q.options.join(' / ')})
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </div>
      )}

      {mantTab === 'seguridad' && (
        <div className="two-col">
          <div className="card">
            <h3 style={{ marginTop: 0 }}>Cambiar contraseña institucional</h3>
            <p style={{ fontSize: 12.5, color: 'var(--fpc-muted)' }}>
              Política OWASP ASVS: mínimo 10 caracteres, mayúsculas, minúsculas,
              números y símbolo especial. Almacenamiento con KDF <code>scrypt</code> +
              Salt de 128 bits.
            </p>
            {pwdMsg && (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 6,
                  marginBottom: 12,
                  fontSize: 12.5,
                  background: pwdMsg.isError ? '#FEF2F2' : '#ECFDF5',
                  color: pwdMsg.isError ? '#B42318' : '#0D6B58',
                  border: `1px solid ${pwdMsg.isError ? '#FECACA' : '#A7F3D0'}`,
                }}
              >
                {pwdMsg.text}
              </div>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="form-group">
                <label>Contraseña actual</label>
                <input
                  type="password"
                  className="input"
                  value={pwdForm.currentPassword}
                  onChange={(e) =>
                    setPwdForm({ ...pwdForm, currentPassword: e.target.value })
                  }
                />
              </div>
              <div className="form-group">
                <label>Nueva contraseña robusta</label>
                <input
                  type="password"
                  className="input"
                  placeholder="Ej. FpcSeguridad2026#!"
                  value={pwdForm.newPassword}
                  onChange={(e) =>
                    setPwdForm({ ...pwdForm, newPassword: e.target.value })
                  }
                />
              </div>
              <button
                className="btn btn-primary"
                onClick={async () => {
                  setPwdMsg(null);
                  const res = await apiChangePassword(
                    pwdForm.currentPassword,
                    pwdForm.newPassword
                  );
                  if (!res.ok) {
                    setPwdMsg({
                      text:
                        res.data?.message ||
                        'No se pudo actualizar la contraseña.',
                      isError: true,
                    });
                    return;
                  }
                  setPwdForm({ currentPassword: '', newPassword: '' });
                  setPwdMsg({
                    text:
                      res.data?.message ||
                      'Contraseña actualizada con hash scrypt.',
                    isError: false,
                  });
                }}
              >
                Actualizar contraseña
              </button>
            </div>
          </div>

          <div className="card">
            <h3 style={{ marginTop: 0 }}>
              Bitácora de Auditoría de Accesos y Defensa Anti-Fuerza Bruta
            </h3>
            <p style={{ fontSize: 12.5, color: 'var(--fpc-muted)' }}>
              Registro en tiempo real de inicios de sesión, desafíos 2FA y
              bloqueos por intentos fallidos.
            </p>
            <table>
              <thead>
                <tr>
                  <th>Fecha / Hora</th>
                  <th>Usuario</th>
                  <th>IP</th>
                  <th>Estado</th>
                  <th>Evento</th>
                </tr>
              </thead>
              <tbody>
                {(store.auditoriaAccesos || []).slice(0, 15).map((ev: any) => (
                  <tr key={ev.id}>
                    <td style={{ fontSize: 11.5, whiteSpace: 'nowrap' }}>
                      {new Date(ev.fecha).toLocaleString('es-PE')}
                    </td>
                    <td style={{ fontWeight: 600 }}>{ev.username}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: 11.5 }}>
                      {ev.ip}
                    </td>
                    <td>
                      <span
                        style={{
                          fontSize: 10.5,
                          fontWeight: 700,
                          padding: '2px 7px',
                          borderRadius: 4,
                          background:
                            ev.resultado === 'EXITO'
                              ? '#E6F4F0'
                              : ev.resultado === 'FALLIDO'
                              ? '#F2EFE9'
                              : '#FEF2F2',
                          color:
                            ev.resultado === 'EXITO'
                              ? '#0D6B58'
                              : ev.resultado === 'FALLIDO'
                              ? '#57534E'
                              : '#B42318',
                        }}
                      >
                        {ev.resultado || 'REGISTRO'}
                      </span>
                    </td>
                    <td style={{ fontSize: 12 }}>{ev.evento}</td>
                  </tr>
                ))}
                {(!store.auditoriaAccesos ||
                  store.auditoriaAccesos.length === 0) && (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', fontSize: 12.5 }}>
                      Sin eventos registrados aún.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
