// routes/appointments.js
const express = require('express');
const router = express.Router();
const db = require('../db');
const { sendConfirmationEmail } = require('../mailer');

// GET /api/availability?date=2026-08-25
// Devolve quais horários já estão ocupados naquele dia.
router.get('/availability', (req, res) => {
  const { date } = req.query;
  if (!date) {
    return res.status(400).json({ error: 'Informe a data no formato YYYY-MM-DD (?date=2026-08-25)' });
  }

  const bookedTimes = db.getBookedTimes(date);
  res.json({ date, bookedTimes });
});

// GET /api/appointments
// Lista todos os agendamentos (útil pra uma futura tela de administração).
router.get('/appointments', (req, res) => {
  res.json(db.getAllAppointments());
});

// POST /api/appointments
// Cria um novo agendamento e dispara o e-mail de confirmação.
router.post('/appointments', async (req, res) => {
  const { service, price, duration, barber, date, time, name, phone, email } = req.body;

  const required = { service, barber, date, time, name, phone, email };
  const missing = Object.entries(required).filter(([, v]) => !v).map(([k]) => k);
  if (missing.length) {
    return res.status(400).json({ error: `Campos obrigatórios faltando: ${missing.join(', ')}` });
  }

  try {
    const appointment = db.createAppointment({ service, price, duration, barber, date, time, name, phone, email });

    // Dispara o e-mail — se falhar, não desfaz o agendamento (ele já está salvo),
    // só avisa no retorno que o e-mail não pôde ser enviado.
    let emailStatus = 'sent';
    try {
      await sendConfirmationEmail(appointment);
    } catch (err) {
      console.error('Falha ao enviar e-mail de confirmação:', err.message);
      emailStatus = 'failed';
    }

    res.status(201).json({ ok: true, appointment, emailStatus });
  } catch (err) {
    if (err.code === 'SLOT_TAKEN') {
      return res.status(409).json({ error: 'Esse horário acabou de ser reservado por outra pessoa. Escolha outro.' });
    }
    console.error(err);
    res.status(500).json({ error: 'Erro interno ao salvar o agendamento.' });
  }
});

module.exports = router;
