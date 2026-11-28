'use client';

import React, { useState } from 'react';
import { AuthUser } from '../../types/campanas.types';
import { apiLoginStep1, apiVerifyOtpStep2 } from '../../services/campanasApi';

interface LoginViewProps {
  onLoginSuccess: (user: AuthUser) => void;
}

export function LoginView({ onLoginSuccess }: LoginViewProps) {
  const [step, setStep] = useState<'CREDENTIALS' | 'OTP'>('CREDENTIALS');
  const [username, setUsername] = useState('rosa.medina@fpc.pe');
  const [password, setPassword] = useState('FpcSepa2026!');
  const [showPassword, setShowPassword] = useState(false);

  const [challengeId, setChallengeId] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [demoOtpHint, setDemoOtpHint] = useState('');
  const [pendingUser, setPendingUser] = useState<any>(null);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showDemoHelper, setShowDemoHelper] = useState(true);

  async function handleStep1Submit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    if (!username.trim() || !password) {
      setErrorMsg('Ingrese su usuario o correo institucional y su contraseña.');
      return;
    }

    setLoading(true);
    try {
      const { ok, data } = await apiLoginStep1(username.trim(), password);
      if (!ok) {
        setErrorMsg(
          data?.message ||
            'No se pudo validar sus credenciales institucionales.'
        );
        return;
      }

      if (data.requires2FA) {
        setChallengeId(data.challengeId);
        setPendingUser(data.userPreview);
        setDemoOtpHint(data.demoOtpCode || '');
        setOtpCode(data.demoOtpCode || '');
        setStep('OTP');
      } else if (data.user) {
        onLoginSuccess(data.user);
      }
    } catch {
      setErrorMsg(
        'No se pudo establecer conexión con el servidor de seguridad FPC.'
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleStep2Submit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    if (!otpCode.trim() || otpCode.trim().length < 6) {
      setErrorMsg('Ingrese el código de verificación 2FA de 6 dígitos.');
      return;
    }

    setLoading(true);
    try {
      const { ok, data } = await apiVerifyOtpStep2(
        challengeId,
        otpCode.trim()
      );
      if (!ok) {
        setErrorMsg(
          data?.message || 'Código 2FA inválido o expirado. Intente nuevamente.'
        );
        return;
      }
      if (data.user) {
        onLoginSuccess(data.user);
      }
    } catch {
      setErrorMsg('Error al verificar el código de doble factor.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'var(--fpc-canvas, #F9F8F6)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      {/* Top clinical masthead bar */}
      <header
        style={{
          background: '#1C1917',
          borderBottom: '3px solid #D91E49',
          padding: '14px 32px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          color: '#FAFAF9',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <img
            src="/logo-fundacion.png"
            alt="Fundación Peruana de Cáncer"
            style={{ height: 34, width: 'auto' }}
          />
          <div
            style={{
              width: 1,
              height: 24,
              background: 'rgba(255,255,255,0.16)',
            }}
          />
          <div>
            <div style={{ fontWeight: 700, fontSize: 13.5, letterSpacing: '0.01em' }}>
              Portal de Gestión de Campañas Preventivas y Derivación SEPA
            </div>
            <div style={{ fontSize: 11.5, color: '#A8A29E' }}>
              Acceso restringido · Cifrado scrypt + Doble Factor (2FA) + JWT HS256
            </div>
          </div>
        </div>
        <span
          style={{
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            padding: '4px 10px',
            borderRadius: 4,
            background: 'rgba(13, 107, 88, 0.25)',
            color: '#6EE7B7',
            border: '1px solid rgba(110, 231, 183, 0.3)',
          }}
        >
          Protección OWASP Activa
        </span>
      </header>

      {/* Main split container */}
      <main
        style={{
          maxWidth: 1020,
          width: '100%',
          margin: '36px auto',
          padding: '0 24px',
          display: 'grid',
          gridTemplateColumns: '1.1fr 1fr',
          gap: 32,
          alignItems: 'start',
        }}
      >
        {/* Left column: Institutional security statement */}
        <section
          style={{
            padding: '24px 8px 24px 0',
          }}
        >
          <div
            style={{
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: '#D91E49',
              marginBottom: 10,
            }}
          >
            FUNDACIÓN PERUANA DE CÁNCER · SEGURIDAD CLÍNICA
          </div>
          <h1
            style={{
              fontFamily: "'Fraunces', Georgia, serif",
              fontSize: 32,
              lineHeight: 1.18,
              color: '#1C1917',
              margin: '0 0 16px',
              fontWeight: 600,
            }}
          >
            Coordinación territorial y derivación protegida al Programa SEPA
          </h1>
          <p
            style={{
              fontSize: 14.5,
              lineHeight: 1.6,
              color: '#57534E',
              margin: '0 0 24px',
            }}
          >
            Este sistema custodia datos clínicos sensibles de tamizaje oncológico,
            consentimiento informado y seguimiento de pacientes a nivel nacional.
            Todo intento de acceso es registrado en la bitácora de auditoría
            institucional.
          </p>

          <div
            style={{
              background: '#FFFFFF',
              border: '1px solid #E7E3DC',
              borderRadius: 8,
              padding: 18,
              marginBottom: 18,
            }}
          >
            <div
              style={{
                fontSize: 12,
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                color: '#1C1917',
                marginBottom: 12,
              }}
            >
              Parámetros de seguridad activos
            </div>
            <ul
              style={{
                margin: 0,
                paddingLeft: 18,
                fontSize: 13,
                color: '#57534E',
                lineHeight: 1.75,
              }}
            >
              <li>
                <strong>KDF Criptográfico (scrypt + Salt 128-bit):</strong> Las
                contraseñas nunca se almacenan en texto plano y se comparan en
                tiempo constante (<code>timingSafeEqual</code>).
              </li>
              <li>
                <strong>Escudo Anti-Fuerza Bruta:</strong> Bloqueo automático
                temporal (15 min) tras 5 intentos fallidos consecutivos por IP o
                cuenta.
              </li>
              <li>
                <strong>Verificación en 2 Pasos (2FA OTP):</strong> Desafío de 6
                dígitos de un solo uso con expiración de 5 minutos.
              </li>
              <li>
                <strong>Sesión JWT Firmada (HMAC-SHA256):</strong> Token con
                revocación inmediata y cookie <code>HttpOnly; SameSite=Strict</code>.
              </li>
            </ul>
          </div>

          {/* Demo credentials card so user can easily present to stakeholders */}
          <div
            style={{
              background: '#F2EFE9',
              border: '1px solid #D6D1C7',
              borderRadius: 8,
              padding: '12px 16px',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: '#1C1917',
                }}
              >
                Credenciales institucionales de demostración
              </span>
              <button
                type="button"
                className="btn btn-sm"
                style={{ fontSize: 11, padding: '2px 8px' }}
                onClick={() => setShowDemoHelper(!showDemoHelper)}
              >
                {showDemoHelper ? 'Ocultar' : 'Mostrar'}
              </button>
            </div>
            {showDemoHelper && (
              <div style={{ marginTop: 10, fontSize: 12.5, color: '#44403C' }}>
                <div style={{ marginBottom: 6 }}>
                  Seleccione un perfil para autocompletar:
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      setUsername('rosa.medina@fpc.pe');
                      setPassword('FpcSepa2026!');
                      setStep('CREDENTIALS');
                      setErrorMsg(null);
                    }}
                  >
                    Rosa Medina (Administrador)
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      setUsername('cquispe@fpc.pe');
                      setPassword('FpcSepa2026!');
                      setStep('CREDENTIALS');
                      setErrorMsg(null);
                    }}
                  >
                    Carlos Quispe (Coordinador)
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      setUsername('efarfan@fpc.pe');
                      setPassword('FpcSepa2026!');
                      setStep('CREDENTIALS');
                      setErrorMsg(null);
                    }}
                  >
                    Elena Farfán (Promotor)
                  </button>
                </div>
                <div style={{ fontFamily: 'monospace', fontSize: 12 }}>
                  Clave por defecto: <strong>FpcSepa2026!</strong>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Right column: Login & 2FA Card */}
        <section
          className="card"
          style={{
            padding: 28,
            background: '#FFFFFF',
            border: '1px solid #E7E3DC',
            borderRadius: 10,
            boxShadow: '0 12px 32px rgba(28, 25, 23, 0.06)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 18,
              paddingBottom: 14,
              borderBottom: '1px solid #E7E3DC',
            }}
          >
            <div>
              <h2
                style={{
                  margin: 0,
                  fontSize: 20,
                  fontFamily: "'Fraunces', Georgia, serif",
                  color: '#1C1917',
                }}
              >
                {step === 'CREDENTIALS'
                  ? 'Ingreso Institucional'
                  : 'Verificación de Doble Factor (2FA)'}
              </h2>
              <p style={{ margin: '4px 0 0', fontSize: 12.5, color: '#57534E' }}>
                {step === 'CREDENTIALS'
                  ? 'Paso 1 de 2 · Autenticación de credenciales'
                  : `Paso 2 de 2 · Código enviado a ${pendingUser?.email || username}`}
              </p>
            </div>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                padding: '4px 9px',
                borderRadius: 4,
                background: step === 'CREDENTIALS' ? '#F2EFE9' : '#E6F4F0',
                color: step === 'CREDENTIALS' ? '#57534E' : '#0D6B58',
              }}
            >
              {step === 'CREDENTIALS' ? 'PASO 1 / 2' : 'PASO 2 / 2'}
            </span>
          </div>

          {errorMsg && (
            <div
              role="alert"
              style={{
                padding: '11px 14px',
                marginBottom: 16,
                borderRadius: 6,
                background: '#FEF2F2',
                border: '1px solid #FECACA',
                color: '#B42318',
                fontSize: 13,
                fontWeight: 500,
              }}
            >
              {errorMsg}
            </div>
          )}

          {step === 'CREDENTIALS' ? (
            <form onSubmit={handleStep1Submit}>
              <div className="form-group" style={{ marginBottom: 16 }}>
                <label htmlFor="fpc-login-user">
                  Usuario o correo institucional
                </label>
                <input
                  id="fpc-login-user"
                  type="text"
                  className="input"
                  autoComplete="username"
                  placeholder="ejemplo@fpc.pe"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                />
              </div>

              <div className="form-group" style={{ marginBottom: 20 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <label htmlFor="fpc-login-pass">Contraseña</label>
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#0D6B58',
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer',
                      padding: 0,
                    }}
                  >
                    {showPassword ? 'Ocultar' : 'Mostrar'}
                  </button>
                </div>
                <input
                  id="fpc-login-pass"
                  type={showPassword ? 'text' : 'password'}
                  className="input"
                  autoComplete="current-password"
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={loading}
                style={{
                  width: '100%',
                  padding: '11px 16px',
                  fontSize: 14,
                  fontWeight: 700,
                }}
              >
                {loading
                  ? 'Verificando firma criptográfica...'
                  : 'Continuar a verificación 2FA →'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleStep2Submit}>
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: 6,
                  background: '#F2EFE9',
                  border: '1px solid #D6D1C7',
                  marginBottom: 16,
                  fontSize: 12.5,
                  color: '#1C1917',
                }}
              >
                <div>
                  <strong>Operador identificado:</strong> {pendingUser?.nombre} (
                  {pendingUser?.rol})
                </div>
                {demoOtpHint && (
                  <div style={{ marginTop: 6, color: '#0D6B58', fontWeight: 700 }}>
                    Código 2FA generado (entorno local sin SMTP):{' '}
                    <span
                      style={{
                        fontFamily: 'monospace',
                        fontSize: 15,
                        background: '#FFFFFF',
                        padding: '2px 8px',
                        borderRadius: 4,
                        border: '1px solid #0D6B58',
                      }}
                    >
                      {demoOtpHint}
                    </span>
                  </div>
                )}
              </div>

              <div className="form-group" style={{ marginBottom: 20 }}>
                <label htmlFor="fpc-otp-input">
                  Código de seguridad de 6 dígitos (OTP)
                </label>
                <input
                  id="fpc-otp-input"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  className="input"
                  style={{
                    fontSize: 20,
                    fontFamily: 'monospace',
                    letterSpacing: '0.28em',
                    textAlign: 'center',
                    fontWeight: 700,
                  }}
                  placeholder="000000"
                  value={otpCode}
                  onChange={(e) =>
                    setOtpCode(e.target.value.replace(/[^0-9]/g, ''))
                  }
                  required
                />
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    setStep('CREDENTIALS');
                    setErrorMsg(null);
                  }}
                  style={{ flex: 1 }}
                >
                  ← Volver
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={loading}
                  style={{ flex: 2, fontWeight: 700 }}
                >
                  {loading
                    ? 'Validando token 2FA...'
                    : 'Confirmar e ingresar al sistema'}
                </button>
              </div>
            </form>
          )}
        </section>
      </main>

      <footer
        style={{
          padding: '16px 32px',
          borderTop: '1px solid #E7E3DC',
          fontSize: 12,
          color: '#78716C',
          display: 'flex',
          justifyContent: 'space-between',
        }}
      >
        <span>
          Fundación Peruana de Cáncer (FPC) · Programa de Navegación de Pacientes SEPA
        </span>
        <span>
          Protegido con estándares OWASP ASVS · scrypt · JWT HS256 · Rate Limiting
        </span>
      </footer>
    </div>
  );
}
