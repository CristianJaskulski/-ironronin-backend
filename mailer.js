// mailer.js
// Responsável por mandar o e-mail de confirmação do agendamento.
//
// Se as variáveis SMTP_* não estiverem configuradas no .env, o sistema
// não trava: ele só imprime o e-mail no console (modo "simulação"), pra
// dar pra testar tudo antes de ligar o envio de verdade.

const nodemailer = require('nodemailer');

const hasSmtpConfig = process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS;

let transporter = null;
if (hasSmtpConfig) {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 465,
    secure: Number(process.env.SMTP_PORT) !== 587, // true pra porta 465, false pra 587
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

function formatDateBR(isoDate) {
  const [y, m, d] = isoDate.split('-');
  return `${d}/${m}/${y}`;
}

async function sendConfirmationEmail(appointment) {
  const { service, barber, appt_date, appt_time, client_name, client_email } = appointment;

  const subject = `Agendamento confirmado — ${service} em ${formatDateBR(appt_date)} às ${appt_time}`;

  const html = `
    <div style="font-family: Arial, sans-serif; background:#0A0908; color:#EDE6D8; padding:32px;">
      <h2 style="color:#C9A24B; margin-bottom:4px;">IRON RONIN STUDIO</h2>
      <p style="color:#9A8F7E; margin-top:0;">Confirmação de agendamento</p>
      <div style="background:#161311; border:1px solid #332B24; border-radius:6px; padding:20px; margin-top:20px;">
        <p style="margin:6px 0;"><strong>Olá, ${client_name}!</strong></p>
        <p style="margin:6px 0;">Seu horário foi confirmado com sucesso:</p>
        <ul style="line-height:1.8;">
          <li><strong>Serviço:</strong> ${service}</li>
          <li><strong>Mestre:</strong> ${barber}</li>
          <li><strong>Data:</strong> ${formatDateBR(appt_date)}</li>
          <li><strong>Horário:</strong> ${appt_time}</li>
        </ul>
        <p style="margin-top:16px; color:#9A8F7E;">Chegue com 5 minutos de antecedência.</p>
      </div>
    </div>
  `;

  const text = `Olá, ${client_name}!\n\nSeu agendamento no Iron Ronin Studio foi confirmado:\n` +
    `Serviço: ${service}\nMestre: ${barber}\nData: ${formatDateBR(appt_date)}\nHorário: ${appt_time}\n\n` +
    `Chegue com 5 minutos de antecedência.`;

  if (!transporter) {
    console.log('\n[e-mail SIMULADO — configure SMTP_* no .env para enviar de verdade]');
    console.log(`Para: ${client_email}`);
    console.log(`Assunto: ${subject}`);
    console.log(text);
    console.log('---------------------------------------------------\n');
    return { simulated: true };
  }

  const info = await transporter.sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
    to: client_email,
    subject,
    text,
    html,
  });

  return { simulated: false, messageId: info.messageId };
}

module.exports = { sendConfirmationEmail };
