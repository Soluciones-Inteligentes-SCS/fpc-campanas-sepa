'use client';

import React, { useEffect, useState } from 'react';
import { AuthUser } from '../../types/campanas.types';
import {
  apiCompleteSetupPassword,
  apiForgotPasswordRequest,
  apiGetSetupInfo,
  apiLoginStep1,
  apiResetPasswordConfirm,
  apiVerifyOtpStep2,
  setStoredAuthToken,
} from '../../services/campanasApi';

interface LoginViewProps {
  onLoginSuccess: (user: AuthUser) => void;
}

type AuthScreenMode =
  | 'CREDENTIALS'
  | 'OTP'
  | 'FORGOT_REQUEST'
  | 'FORGOT_CONFIRM'
  | 'SETUP_PASSWORD';

export function LoginView({ onLoginSuccess }: LoginViewProps) {
  const [mode, setMode] = useState<AuthScreenMode>('CREDENTIALS');

  // Login normal
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // 2FA OTP
  const [challengeId, setChallengeId] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [maskedEmail, setMaskedEmail] = useState('');

  // Recuperación de contraseña (Forgot Password)
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetChallengeId, setResetChallengeId] = useState('');
  const [resetOtp, setResetOtp] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetConfirmPassword, setResetConfirmPassword] = useState('');

  // Configuración inicial de contraseña por link (?setup=TOKEN)
  const [setupToken, setSetupToken] = useState('');
  const [setupUserInfo, setSetupUserInfo] = useState<{
    nombre: string;
    username: string;
    maskedEmail: string;
    rol: string;
  } | null>(null);
  const [setupEmailVerify, setSetupEmailVerify] = useState('');
  const [setupNewPassword, setSetupNewPassword] = useState('');
  const [setupConfirmPassword, setSetupConfirmPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const tokenFromUrl = params.get('setup');
    if (tokenFromUrl) {
      setSetupToken(tokenFromUrl);
      setMode('SETUP_PASSWORD');
      setLoading(true);
      apiGetSetupInfo(tokenFromUrl)
        .then(({ ok, data }) => {
          if (!ok) {
            setErrorMsg(
              data?.message ||
                'El enlace de activación es inválido o ha expirado.'
            );
          } else {
            setSetupUserInfo({
              nombre: data.nombre,
              username: data.username,
              maskedEmail: data.maskedEmail,
              rol: data.rol,
            });
          }
        })
        .catch(() => {
          setErrorMsg('No se pudo verificar el enlace de activación.');
        })
        .finally(() => {
          setLoading(false);
        });
    }
  }, []);

  function clearUrlSetupParam() {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    url.searchParams.delete('setup');
    window.history.replaceState({}, '', url.toString());
  }

  async function handleStep1Submit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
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
        setMaskedEmail(data.maskedEmail || username.trim());
        setOtpCode(data.demoOtpCode || '');
        setMode('OTP');
      } else if (data.user) {
        const token = data.token || data.accessToken;
        if (token) setStoredAuthToken(token);
        onLoginSuccess(data.user);
      }
    } catch {
      setErrorMsg(
        'No se pudo establecer conexión con el servidor institucional.'
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleStep2Submit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    if (!otpCode.trim() || otpCode.trim().length < 6) {
      setErrorMsg('Ingrese el código de verificación de 6 dígitos.');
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
          data?.message || 'Código inválido o expirado. Intente nuevamente.'
        );
        return;
      }
      if (data.user) {
        onLoginSuccess(data.user);
      }
    } catch {
      setErrorMsg('Error al verificar el código de seguridad.');
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotRequestSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    if (!forgotEmail.trim()) {
      setErrorMsg('Ingrese su correo electrónico institucional.');
      return;
    }

    setLoading(true);
    try {
      const { ok, data } = await apiForgotPasswordRequest(forgotEmail.trim());
      if (!ok) {
        setErrorMsg(
          data?.message ||
            'No se pudo procesar la solicitud de recuperación.'
        );
        return;
      }
      setResetChallengeId(data.challengeId);
      setMaskedEmail(data.maskedEmail || forgotEmail.trim());
      setResetOtp(data.demoOtpCode || '');
      setResetNewPassword('');
      setResetConfirmPassword('');
      setMode('FORGOT_CONFIRM');
    } catch {
      setErrorMsg('No se pudo conectar con el servidor.');
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotConfirmSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    if (!resetOtp.trim() || resetOtp.trim().length < 6) {
      setErrorMsg('Ingrese el código de validación de 6 dígitos enviado a su correo.');
      return;
    }
    if (resetNewPassword.length < 8) {
      setErrorMsg('La nueva contraseña debe tener al menos 8 caracteres (letras y números).');
      return;
    }
    if (resetNewPassword !== resetConfirmPassword) {
      setErrorMsg('Las contraseñas ingresadas no coinciden.');
      return;
    }

    setLoading(true);
    try {
      const { ok, data } = await apiResetPasswordConfirm(
        resetChallengeId,
        resetOtp.trim(),
        resetNewPassword
      );
      if (!ok) {
        setErrorMsg(data?.message || 'No se pudo restablecer la contraseña.');
        return;
      }
      setSuccessMsg(
        data?.message ||
          'Contraseña actualizada correctamente. Ya puede iniciar sesión.'
      );
      setUsername(forgotEmail.trim());
      setPassword('');
      setMode('CREDENTIALS');
    } catch {
      setErrorMsg('Error al restablecer la contraseña.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSetupPasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!setupEmailVerify.trim()) {
      setErrorMsg('Ingrese su correo electrónico institucional para validar su identidad.');
      return;
    }
    if (setupNewPassword.length < 8) {
      setErrorMsg('La contraseña debe tener al menos 8 caracteres (letras y números).');
      return;
    }
    if (setupNewPassword !== setupConfirmPassword) {
      setErrorMsg('Las contraseñas ingresadas no coinciden.');
      return;
    }

    setLoading(true);
    try {
      const { ok, data } = await apiCompleteSetupPassword(
        setupToken,
        setupEmailVerify.trim(),
        setupNewPassword
      );
      if (!ok) {
        setErrorMsg(
          data?.message || 'No se pudo configurar la contraseña de la cuenta.'
        );
        return;
      }
      clearUrlSetupParam();
      if (data.user) {
        onLoginSuccess(data.user);
      } else {
        setSuccessMsg('Su cuenta ha sido activada. Inicie sesión con su nueva contraseña.');
        setUsername(setupEmailVerify.trim());
        setMode('CREDENTIALS');
      }
    } catch {
      setErrorMsg('Error al activar la cuenta.');
    } finally {
      setLoading(false);
    }
  }

  function renderHeaderTitle() {
    switch (mode) {
      case 'CREDENTIALS':
        return 'Iniciar sesión';
      case 'OTP':
        return 'Verificación de seguridad';
      case 'FORGOT_REQUEST':
        return 'Recuperar contraseña';
      case 'FORGOT_CONFIRM':
        return 'Restablecer contraseña';
      case 'SETUP_PASSWORD':
        return 'Configurar contraseña de acceso';
    }
  }

  function renderHeaderSubtitle() {
    switch (mode) {
      case 'CREDENTIALS':
        return 'Ingrese sus credenciales institucionales para acceder al portal.';
      case 'OTP':
        return `Ingrese el código de 6 dígitos enviado al correo ${maskedEmail}.`;
      case 'FORGOT_REQUEST':
        return 'Ingrese su correo institucional para recibir un código de validación.';
      case 'FORGOT_CONFIRM':
        return `Validación enviada a ${maskedEmail}. Ingrese el código y defina su nueva contraseña.`;
      case 'SETUP_PASSWORD':
        return setupUserInfo
          ? `Bienvenido(a), ${setupUserInfo.nombre} (${setupUserInfo.rol}). Confirme su correo institucional y cree su contraseña personal.`
          : 'Confirme su correo institucional y configure su contraseña personal.';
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
      {/* Top Institutional Masthead */}
      <header
        style={{
          background: '#1C1917',
          borderBottom: '3px solid #D91E49',
          padding: '16px 36px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          color: '#FAFAF9',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <img
            src="/logo-fundacion.png"
            alt="Fundación Peruana de Cáncer"
            style={{ height: 36, width: 'auto' }}
          />
          <div
            style={{
              width: 1,
              height: 26,
              background: 'rgba(255,255,255,0.16)',
            }}
          />
          <div>
            <div
              style={{
                fontWeight: 700,
                fontSize: 14,
                letterSpacing: '0.01em',
              }}
            >
              Sistema de Gestión de Campañas Preventivas y Derivación SEPA
            </div>
            <div style={{ fontSize: 12, color: '#A8A29E' }}>
              Coordinación territorial, tamizaje clínico y acompañamiento oncológico
            </div>
          </div>
        </div>
      </header>

      {/* Centered Clean Card */}
      <main
        style={{
          width: '100%',
          maxWidth: 450,
          margin: '44px auto',
          padding: '0 20px',
        }}
      >
        <section
          className="card"
          style={{
            padding: '32px 30px',
            background: '#FFFFFF',
            border: '1px solid #E7E3DC',
            borderRadius: 10,
            boxShadow: '0 14px 36px rgba(28, 25, 23, 0.06)',
          }}
        >
          <div
            style={{
              marginBottom: 20,
              paddingBottom: 16,
              borderBottom: '1px solid #E7E3DC',
            }}
          >
            <div
              style={{
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color: '#D91E49',
                marginBottom: 6,
              }}
            >
              FUNDACIÓN PERUANA DE CÁNCER
            </div>
            <h1
              style={{
                margin: 0,
                fontSize: 22,
                fontFamily: "'Fraunces', Georgia, serif",
                color: '#1C1917',
                fontWeight: 600,
              }}
            >
              {renderHeaderTitle()}
            </h1>
            <p style={{ margin: '6px 0 0', fontSize: 13, color: '#57534E' }}>
              {renderHeaderSubtitle()}
            </p>
          </div>

          {errorMsg && (
            <div
              role="alert"
              style={{
                padding: '11px 14px',
                marginBottom: 18,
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

          {successMsg && (
            <div
              role="status"
              style={{
                padding: '11px 14px',
                marginBottom: 18,
                borderRadius: 6,
                background: '#ECFDF5',
                border: '1px solid #A7F3D0',
                color: '#0D6B58',
                fontSize: 13,
                fontWeight: 500,
              }}
            >
              {successMsg}
            </div>
          )}

          {/* 1. PANTALLA DE LOGIN */}
          {mode === 'CREDENTIALS' && (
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
                  placeholder="usuario@fpc.pe"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                />
              </div>

              <div className="form-group" style={{ marginBottom: 14 }}>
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

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  marginBottom: 20,
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setSuccessMsg(null);
                    setForgotEmail(username.includes('@') ? username : '');
                    setMode('FORGOT_REQUEST');
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#57534E',
                    fontSize: 12.5,
                    fontWeight: 600,
                    textDecoration: 'underline',
                    cursor: 'pointer',
                    padding: 0,
                  }}
                >
                  ¿Olvidó su contraseña?
                </button>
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
                {loading ? 'Validando acceso...' : 'Ingresar'}
              </button>
            </form>
          )}

          {/* 2. PANTALLA DE VERIFICACIÓN 2FA AL CORREO */}
          {mode === 'OTP' && (
            <form onSubmit={handleStep2Submit}>
              <div className="form-group" style={{ marginBottom: 22 }}>
                <label htmlFor="fpc-otp-input">
                  Código de verificación (6 dígitos)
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
                    setMode('CREDENTIALS');
                    setErrorMsg(null);
                  }}
                  style={{ flex: 1 }}
                >
                  Volver
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={loading}
                  style={{ flex: 2, fontWeight: 700 }}
                >
                  {loading ? 'Verificando...' : 'Confirmar ingreso'}
                </button>
              </div>
            </form>
          )}

          {/* 3. SOLICITAR RECUPERACIÓN DE CONTRASEÑA POR CORREO */}
          {mode === 'FORGOT_REQUEST' && (
            <form onSubmit={handleForgotRequestSubmit}>
              <div className="form-group" style={{ marginBottom: 22 }}>
                <label htmlFor="fpc-forgot-email">
                  Correo electrónico institucional
                </label>
                <input
                  id="fpc-forgot-email"
                  type="text"
                  className="input"
                  placeholder="usuario@fpc.pe"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    setErrorMsg(null);
                    setMode('CREDENTIALS');
                  }}
                  style={{ flex: 1 }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={loading}
                  style={{ flex: 2, fontWeight: 700 }}
                >
                  {loading ? 'Enviando código...' : 'Enviar código al correo'}
                </button>
              </div>
            </form>
          )}

          {/* 4. CONFIRMAR CÓDIGO DE CORREO Y NUEVA CONTRASEÑA */}
          {mode === 'FORGOT_CONFIRM' && (
            <form onSubmit={handleForgotConfirmSubmit}>
              <div className="form-group" style={{ marginBottom: 16 }}>
                <label htmlFor="fpc-reset-otp">
                  Código de validación enviado a {maskedEmail}
                </label>
                <input
                  id="fpc-reset-otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  className="input"
                  style={{
                    fontSize: 18,
                    fontFamily: 'monospace',
                    letterSpacing: '0.25em',
                    textAlign: 'center',
                    fontWeight: 700,
                  }}
                  placeholder="000000"
                  value={resetOtp}
                  onChange={(e) =>
                    setResetOtp(e.target.value.replace(/[^0-9]/g, ''))
                  }
                  required
                />
              </div>

              <div className="form-group" style={{ marginBottom: 14 }}>
                <label htmlFor="fpc-reset-newpass">Nueva contraseña</label>
                <input
                  id="fpc-reset-newpass"
                  type="password"
                  className="input"
                  placeholder="Mínimo 8 caracteres (letras y números)"
                  value={resetNewPassword}
                  onChange={(e) => setResetNewPassword(e.target.value)}
                  required
                />
              </div>

              <div className="form-group" style={{ marginBottom: 22 }}>
                <label htmlFor="fpc-reset-confirmpass">
                  Confirmar nueva contraseña
                </label>
                <input
                  id="fpc-reset-confirmpass"
                  type="password"
                  className="input"
                  placeholder="Repita su nueva contraseña"
                  value={resetConfirmPassword}
                  onChange={(e) => setResetConfirmPassword(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    setErrorMsg(null);
                    setMode('FORGOT_REQUEST');
                  }}
                  style={{ flex: 1 }}
                >
                  Volver
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={loading}
                  style={{ flex: 2, fontWeight: 700 }}
                >
                  {loading ? 'Actualizando...' : 'Guardar contraseña'}
                </button>
              </div>
            </form>
          )}

          {/* 5. CONFIGURAR CONTRASEÑA DESDE EL LINK COMPARTIDO POR EL ADMINISTRADOR */}
          {mode === 'SETUP_PASSWORD' && (
            <form onSubmit={handleSetupPasswordSubmit}>
              <div className="form-group" style={{ marginBottom: 16 }}>
                <label htmlFor="fpc-setup-email">
                  Confirme su correo electrónico institucional{' '}
                  {setupUserInfo?.maskedEmail
                    ? `(${setupUserInfo.maskedEmail})`
                    : ''}
                </label>
                <input
                  id="fpc-setup-email"
                  type="email"
                  className="input"
                  placeholder="usuario@fpc.pe"
                  value={setupEmailVerify}
                  onChange={(e) => setSetupEmailVerify(e.target.value)}
                  required
                />
              </div>

              <div className="form-group" style={{ marginBottom: 14 }}>
                <label htmlFor="fpc-setup-pass">Crear contraseña</label>
                <input
                  id="fpc-setup-pass"
                  type="password"
                  className="input"
                  placeholder="Mínimo 8 caracteres (letras y números)"
                  value={setupNewPassword}
                  onChange={(e) => setSetupNewPassword(e.target.value)}
                  required
                />
              </div>

              <div className="form-group" style={{ marginBottom: 22 }}>
                <label htmlFor="fpc-setup-confirm">Confirmar contraseña</label>
                <input
                  id="fpc-setup-confirm"
                  type="password"
                  className="input"
                  placeholder="Repita su contraseña"
                  value={setupConfirmPassword}
                  onChange={(e) => setSetupConfirmPassword(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    clearUrlSetupParam();
                    setErrorMsg(null);
                    setMode('CREDENTIALS');
                  }}
                  style={{ flex: 1 }}
                >
                  Ir al login
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={loading || !setupUserInfo}
                  style={{ flex: 2, fontWeight: 700 }}
                >
                  {loading ? 'Activando cuenta...' : 'Activar cuenta e ingresar'}
                </button>
              </div>
            </form>
          )}
        </section>
      </main>

      <footer
        style={{
          padding: '16px 36px',
          borderTop: '1px solid #E7E3DC',
          fontSize: 12,
          color: '#78716C',
          textAlign: 'center',
        }}
      >
        Fundación Peruana de Cáncer (FPC) · Programa de Navegación de Pacientes SEPA
      </footer>
    </div>
  );
}
