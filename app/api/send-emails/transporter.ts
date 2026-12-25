import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

/* SMTP-Transporter für den E-Mail-Versand */

// Lade die Umgebungsvariablen
dotenv.config();

// SMTP-Transporter konfigurieren
const iserv_transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT),
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    type: 'login',
    user: `${process.env.SMTP_USER}`,
    pass: `${process.env.SMTP_PASSWORD}`,
  },
  debug: true,
});

export default iserv_transporter;