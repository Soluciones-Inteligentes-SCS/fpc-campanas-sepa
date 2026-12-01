import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

export function isSmtpConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST &&
      process.env.SMTP_USER &&
      process.env.SMTP_PASS
  );
}

function createTransporter() {
  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT || 587);
  const secure =
    process.env.SMTP_SECURE === 'true' || port === 465;

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

function getFromAddress(): string {
  return (
    process.env.SMTP_FROM ||
    `"Fundación Peruana de Cáncer - SEPA" <${process.env.SMTP_USER || 'no-reply@fpc.pe'}>`
  );
}

export async function sendOtpEmail(params: {
  to: string;
  nombre: string;
  otpCode: string;
  purpose: 'LOGIN_2FA' | 'PASSWORD_RESET';
}): Promise<{ sent: boolean; error?: string }> {
  if (!isSmtpConfigured()) {
    return { sent: false, error: 'SMTP_NOT_CONFIGURED' };
  }

  const title =
    params.purpose === 'LOGIN_2FA'
      ? 'Código de verificación de inicio de sesión'
      : 'Código para restablecer su contraseña';

  const subtitle =
    params.purpose === 'LOGIN_2FA'
      ? 'Se ha solicitado un ingreso a su cuenta en el Sistema de Gestión de Campañas Preventivas y Derivación al Programa SEPA.'
      : 'Se ha solicitado restablecer la contraseña de su cuenta en el Sistema de Gestión de Campañas Preventivas y Derivación al Programa SEPA.';

  const html = `
  <div style="font-family: 'Segoe UI', Arial, sans-serif; background-color: #F9F8F6; padding: 32px 16px; color: #1C1917;">
    <div style="max-width: 520px; margin: 0 auto; background: #FFFFFF; border: 1px solid #E7E3DC; border-radius: 10px; overflow: hidden;">
      <div style="background: #1C1917; border-bottom: 3px solid #D91E49; padding: 18px 24px; color: #FFFFFF;">
        <div style="font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: #FDA4AF; font-weight: 700;">
          FUNDACIÓN PERUANA DE CÁNCER · PROGRAMA SEPA
        </div>
        <div style="font-size: 16px; font-weight: 700; margin-top: 4px;">
          ${title}
        </div>
      </div>
      <div style="padding: 26px 24px;">
        <p style="margin: 0 0 14px; font-size: 14px;">Hola <strong>${params.nombre}</strong>,</p>
        <p style="margin: 0 0 20px; font-size: 13.5px; color: #57534E; line-height: 1.55;">
          ${subtitle}
        </p>
        <div style="background: #F2EFE9; border: 1px solid #D6D1C7; border-radius: 8px; padding: 18px; text-align: center; margin-bottom: 20px;">
          <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #57534E; margin-bottom: 6px;">
            SU CÓDIGO DE VERIFICACIÓN
          </div>
          <div style="font-size: 28px; font-family: monospace; font-weight: 700; letter-spacing: 0.25em; color: #1C1917;">
            ${params.otpCode}
          </div>
        </div>
        <p style="margin: 0; font-size: 12px; color: #78716C;">
          Este código es de un solo uso. Si usted no realizó esta solicitud, puede ignorar este correo de manera segura.
        </p>
      </div>
    </div>
  </div>`;

  try {
    const transporter = createTransporter();
    await transporter.sendMail({
      from: getFromAddress(),
      to: params.to,
      subject: `[FPC SEPA] ${title}: ${params.otpCode}`,
      html,
    });
    return { sent: true };
  } catch (err: any) {
    console.error('[EmailService] Error enviando correo OTP:', err?.message || err);
    return { sent: false, error: err?.message || 'SEND_ERROR' };
  }
}

export async function sendInviteSetupEmail(params: {
  to: string;
  nombre: string;
  rol: string;
  setupLink: string;
}): Promise<{ sent: boolean; error?: string }> {
  if (!isSmtpConfigured()) {
    return { sent: false, error: 'SMTP_NOT_CONFIGURED' };
  }

  const html = `
  <div style="font-family: 'Segoe UI', Arial, sans-serif; background-color: #F9F8F6; padding: 32px 16px; color: #1C1917;">
    <div style="max-width: 520px; margin: 0 auto; background: #FFFFFF; border: 1px solid #E7E3DC; border-radius: 10px; overflow: hidden;">
      <div style="background: #1C1917; border-bottom: 3px solid #D91E49; padding: 18px 24px; color: #FFFFFF;">
        <div style="font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: #FDA4AF; font-weight: 700;">
          FUNDACIÓN PERUANA DE CÁNCER · PROGRAMA SEPA
        </div>
        <div style="font-size: 16px; font-weight: 700; margin-top: 4px;">
          Activación de cuenta institucional
        </div>
      </div>
      <div style="padding: 26px 24px;">
        <p style="margin: 0 0 14px; font-size: 14px;">Hola <strong>${params.nombre}</strong>,</p>
        <p style="margin: 0 0 18px; font-size: 13.5px; color: #57534E; line-height: 1.55;">
          Se ha creado su cuenta con el perfil de <strong>${params.rol}</strong> en el Sistema de Gestión de Campañas Preventivas y Derivación al Programa SEPA.
        </p>
        <p style="margin: 0 0 22px; font-size: 13.5px; color: #57534E; line-height: 1.55;">
          Haga clic en el siguiente botón para validar su correo y configurar su contraseña personal:
        </p>
        <div style="text-align: center; margin-bottom: 22px;">
          <a href="${params.setupLink}" style="display: inline-block; background: #D91E49; color: #FFFFFF; text-decoration: none; font-weight: 700; font-size: 14px; padding: 12px 24px; border-radius: 6px;">
            Configurar mi contraseña
          </a>
        </div>
        <p style="margin: 0; font-size: 11.5px; color: #78716C; word-break: break-all;">
          O copie y pegue este enlace en su navegador:<br/>
          ${params.setupLink}
        </p>
      </div>
    </div>
  </div>`;

  try {
    const transporter = createTransporter();
    await transporter.sendMail({
      from: getFromAddress(),
      to: params.to,
      subject: '[FPC SEPA] Active su cuenta y configure su contraseña',
      html,
    });
    return { sent: true };
  } catch (err: any) {
    console.error('[EmailService] Error enviando correo de invitación:', err?.message || err);
    return { sent: false, error: err?.message || 'SEND_ERROR' };
  }
}
