const request = require('supertest');
const { expect } = require('chai');
const mongoose = require('mongoose');
const app = require('../app');
const User = require('../models/User');
const Appointment = require('../models/Appointment');
const jwt = require('jsonwebtoken');

describe('Appointment API - Criação', () => {
  let patientToken;
  let patientId;

  before(async () => {
    const dbUri = process.env.MONGODB_URI_TEST || 'mongodb://127.0.0.1:27017/clinica_db_test';
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(dbUri);
    }
  });

  beforeEach(async () => {
    await User.deleteMany({});
    await Appointment.deleteMany({});

    // Criar um paciente para os testes
    const patient = await User.create({
      name: 'Paciente Teste',
      email: 'paciente@teste.com',
      password: 'senhaSegura123',
    });

    patientId = patient._id;
    patientToken = jwt.sign({ id: patient._id, role: patient.role }, process.env.JWT_SECRET, { expiresIn: '1h' });
  });

  it('Deve agendar uma consulta com sucesso (Status 201)', async () => {
    // Definir data no futuro
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 1);

    const res = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({
        date: futureDate.toISOString(),
        notes: 'Consulta de rotina'
      });

    expect(res.status).to.equal(201);
    expect(res.body.success).to.be.true;
    expect(res.body.data).to.have.property('_id');
    expect(res.body.data.patientId.toString()).to.equal(patientId.toString());
    expect(res.body.data.status).to.equal('scheduled');
  });

  it('Deve falhar ao tentar agendar em um horário que já está ocupado (Status 409)', async () => {
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 1);

    // Cria um agendamento prévio no banco
    await Appointment.create({
      patientId,
      date: futureDate,
      status: 'scheduled'
    });

    // Tenta agendar para a mesma exata data/hora
    const res = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({
        date: futureDate.toISOString()
      });

    expect(res.status).to.equal(409);
    expect(res.body.success).to.be.false;
    expect(res.body.error).to.equal('Este horário já está ocupado');
  });

  it('Deve falhar ao tentar agendar sem estar logado (Status 401)', async () => {
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 1);

    const res = await request(app)
      .post('/api/appointments')
      .send({
        date: futureDate.toISOString()
      });

    expect(res.status).to.equal(401);
    expect(res.body.success).to.be.false;
  });

  it('Deve falhar ao tentar agendar uma data no passado (Status 400)', async () => {
    const pastDate = new Date();
    pastDate.setDate(pastDate.getDate() - 1);

    const res = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({
        date: pastDate.toISOString()
      });

    expect(res.status).to.equal(400);
    expect(res.body.success).to.be.false;
    expect(res.body.error).to.equal('Não é possível agendar uma consulta no passado');
  });
});

describe('Appointment API - Histórico de Consultas', () => {
  let patient1Token;
  let patient2Token;

  before(async () => {
    const dbUri = process.env.MONGODB_URI_TEST || 'mongodb://127.0.0.1:27017/clinica_db_test';
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(dbUri);
    }
  });

  beforeEach(async () => {
    await User.deleteMany({});
    await Appointment.deleteMany({});

    // Criar Paciente 1
    const p1 = await User.create({
      name: 'Paciente Um',
      email: 'p1@teste.com',
      password: 'senhaSegura123',
    });
    patient1Token = jwt.sign({ id: p1._id, role: p1.role }, process.env.JWT_SECRET, { expiresIn: '1h' });

    // Criar Paciente 2
    const p2 = await User.create({
      name: 'Paciente Dois',
      email: 'p2@teste.com',
      password: 'senhaSegura123',
    });
    patient2Token = jwt.sign({ id: p2._id, role: p2.role }, process.env.JWT_SECRET, { expiresIn: '1h' });

    // Agendamentos para Paciente 1
    const d1 = new Date(); d1.setDate(d1.getDate() + 1);
    const d2 = new Date(); d2.setDate(d2.getDate() + 2);

    await Appointment.create({ patientId: p1._id, date: d1 });
    await Appointment.create({ patientId: p1._id, date: d2 });

    // Agendamento para Paciente 2
    const d3 = new Date(); d3.setDate(d3.getDate() + 3);
    await Appointment.create({ patientId: p2._id, date: d3 });
  });

  it('Deve retornar apenas os agendamentos do paciente logado (Isolamento de Dados)', async () => {
    const res = await request(app)
      .get('/api/appointments')
      .set('Authorization', `Bearer ${patient1Token}`);

    expect(res.status).to.equal(200);
    expect(res.body.success).to.be.true;
    // O Paciente 1 tem 2 consultas marcadas
    expect(res.body.count).to.equal(2);
    expect(res.body.data).to.be.an('array').that.has.lengthOf(2);
  });

  it('Deve falhar ao tentar buscar sem estar logado', async () => {
    const res = await request(app)
      .get('/api/appointments');

    expect(res.status).to.equal(401);
    expect(res.body.success).to.be.false;
  });
});
