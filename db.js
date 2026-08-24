// db.js
// Banco de dados simples, guardado num arquivo JSON comum
// (appointments.json, criado automaticamente na primeira vez que
// alguém agenda). Não precisa de nenhum programa extra instalado —
// só o Node.js, que já é exigido pelo resto do projeto.

const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'appointments.json');

function loadAll() {
  if (!fs.existsSync(DB_PATH)) return [];
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    return raw ? JSON.parse(raw) : [];
  } catch (err) {
    console.error('Não consegui ler appointments.json, começando do zero:', err.message);
    return [];
  }
}

function saveAll(list) {
  fs.writeFileSync(DB_PATH, JSON.stringify(list, null, 2));
}

// Horários já ocupados numa data (formato YYYY-MM-DD)
function getBookedTimes(date) {
  return loadAll()
    .filter(a => a.appt_date === date)
    .map(a => a.appt_time);
}

// Todos os agendamentos, ordenados por data/hora (útil pra uma futura tela de admin)
function getAllAppointments() {
  return loadAll().sort((a, b) =>
    (a.appt_date + a.appt_time).localeCompare(b.appt_date + b.appt_time)
  );
}

// Cria um agendamento. Lança um erro com code='SLOT_TAKEN' se o
// horário daquele dia já estiver ocupado (mesma proteção que tínhamos antes).
function createAppointment({ service, price, duration, barber, date, time, name, phone, email }) {
  const list = loadAll();

  const alreadyTaken = list.some(a => a.appt_date === date && a.appt_time === time);
  if (alreadyTaken) {
    const err = new Error('Horário já reservado');
    err.code = 'SLOT_TAKEN';
    throw err;
  }

  const appointment = {
    id: Date.now(),
    service,
    price: price || 0,
    duration: duration || '',
    barber,
    appt_date: date,
    appt_time: time,
    client_name: name,
    client_phone: phone,
    client_email: email,
    created_at: new Date().toISOString(),
  };

  list.push(appointment);
  saveAll(list);
  return appointment;
}

module.exports = { getBookedTimes, getAllAppointments, createAppointment };
