/* Contact form ("Solicitar reunión").
   Sends the request to hola@empoderarsv.com through the company's Google Workspace
   mailbox, so the data only passes through Vercel (hosting) and Google (email), the two
   providers already named in the privacy notice. Nothing is stored or logged.

   Vercel environment variables:
     SMTP_USER   Google Workspace account that sends, e.g. hola@empoderarsv.com
     SMTP_PASS   an app password for that account (requires 2-Step Verification)
     CONTACT_TO  optional, defaults to hola@empoderarsv.com */
const nodemailer = require('nodemailer');

const TO = process.env.CONTACT_TO || 'hola@empoderarsv.com';
const PRIVACY_URL = 'https://www.empoderarsv.com/privacidad/';
const ALLOWED_HOSTS = ['empoderarsv.com', 'www.empoderarsv.com', 'localhost'];
const MOTIVOS = {
  proyecto: 'Presentación de proyecto',
  consulta: 'Consulta general',
  propuesta: 'Propuesta empresarial',
  alianza: 'Colaboración / Alianza',
  otros: 'Otros'
};
const MAX = { nombre: 120, email: 200, telefono: 40, mensaje: 5000 };

const text = v => (typeof v === 'string' ? v.trim() : '');
const oneLine = v => text(v).replace(/[\r\n]+/g, ' ');

function originAllowed(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    const host = new URL(origin).hostname;
    return ALLOWED_HOSTS.includes(host) || host.endsWith('.vercel.app');
  } catch (e) {
    return false;
  }
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'method_not_allowed' });
  }
  if (!originAllowed(req)) return res.status(403).json({ ok: false, error: 'forbidden' });

  const body = req.body && typeof req.body === 'object' ? req.body : {};

  // Honeypot: real visitors never see or fill this field.
  if (text(body.website)) return res.status(200).json({ ok: true });

  const data = {
    nombre: oneLine(body.nombre),
    email: oneLine(body.email),
    telefono: oneLine(body.telefono),
    motivo: text(body.motivo),
    mensaje: text(body.mensaje),
    idioma: body.idioma === 'en' ? 'en' : 'es'
  };

  const invalid = new Set();
  for (const field of Object.keys(MAX)) {
    if (!data[field] || data[field].length > MAX[field]) invalid.add(field);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) invalid.add('email');
  if (data.motivo && !MOTIVOS[data.motivo]) invalid.add('motivo');
  if (body.consent !== 'yes') invalid.add('consent');
  if (invalid.size) return res.status(400).json({ ok: false, error: 'invalid', fields: [...invalid] });

  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    return res.status(500).json({ ok: false, error: 'not_configured' });
  }

  const now = new Date();
  const stamp = now.toLocaleString('es-SV', { timeZone: 'America/El_Salvador', dateStyle: 'long', timeStyle: 'medium' });
  const consentLine =
    'Consentimiento: Sí. El visitante marcó la casilla "He leído el aviso de privacidad y autorizo a EmpoderarSV ' +
    'a usar mis datos para responder a esta solicitud" (' + PRIVACY_URL + '). ' +
    'Recibido el ' + stamp + ' (hora de El Salvador), ' + now.toISOString() + '.';

  const lines = [
    'Nueva solicitud de reunión desde empoderarsv.com',
    '',
    'Nombre: ' + data.nombre,
    'Correo: ' + data.email,
    'Teléfono: ' + data.telefono,
    'Motivo: ' + (MOTIVOS[data.motivo] || 'No indicado'),
    'Idioma del sitio: ' + (data.idioma === 'en' ? 'Inglés' : 'Español'),
    '',
    'Mensaje:',
    data.mensaje,
    '',
    '---',
    consentLine
  ];

  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
  });

  try {
    await transporter.sendMail({
      from: { name: 'EmpoderarSV web', address: process.env.SMTP_USER },
      to: TO,
      replyTo: { name: data.nombre, address: data.email },
      subject: 'Solicitud de reunión: ' + data.nombre,
      text: lines.join('\n')
    });
    return res.status(200).json({ ok: true });
  } catch (err) {
    // Log only the error type, never the visitor's data.
    console.error('contact: send failed', err && (err.code || err.responseCode || err.name));
    return res.status(502).json({ ok: false, error: 'send_failed' });
  }
};
