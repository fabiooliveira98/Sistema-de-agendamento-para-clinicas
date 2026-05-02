const request = require('supertest');
const { expect } = require('chai');
const mongoose = require('mongoose');
const app = require('../app');
const User = require('../models/User');
const Appointment = require('../models/Appointment');
const jwt = require('jsonwebtoken');

describe('Admin API - Visão Global da Agenda', () => {
  let adminToken;
  let patientToken;

  before(async () => {
    const dbUri = process.env.MONGODB_URI_TEST || 'mongodb://127.0.0.1:27017/clinica_db_test';
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(dbUri);
    }
  });

  beforeEach(async () => {
    await User.deleteMany({});
    await Appointment.deleteMany({});

    // Criar Admin
    const admin = await User.create({
      name: 'Admin',
      email: 'admin@teste.com',
      password: 'senhaSegura123',
      role: 'admin'
    });
    adminToken = jwt.sign({ id: admin._id, role: admin.role }, process.env.JWT_SECRET, { expiresIn: '1h' });

    // Criar Paciente Comum
    const patient = await User.create({
      name: 'Paciente',
      email: 'paciente@teste.com',
      password: 'senhaSegura123',
      role: 'patient'
    });
    patientToken = jwt.sign({ id: patient._id, role: patient.role }, process.env.JWT_SECRET, { expiresIn: '1h' });

    // Criar Agendamentos
    const d1 = new Date(); d1.setDate(d1.getDate() + 1); // Amanhã
    const d2 = new Date(); d2.setDate(d2.getDate() + 2); // Depois de Amanhã

    await Appointment.create({ patientId: patient._id, date: d1, status: 'scheduled' });
    await Appointment.create({ patientId: patient._id, date: d2, status: 'canceled' });
  });

  it('Deve listar todos os agendamentos da clínica para o Admin', async () => {
    const res = await request(app)
      .get('/api/admin/appointments')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).to.equal(200);
    expect(res.body.success).to.be.true;
    expect(res.body.count).to.equal(2);
    expect(res.body.data).to.be.an('array').that.has.lengthOf(2);
    // Deve popular os dados do paciente
    expect(res.body.data[0].patientId).to.have.property('name');
    expect(res.body.data[0].patientId.name).to.equal('Paciente');
  });

  it('Deve filtrar agendamentos por status', async () => {
    const res = await request(app)
      .get('/api/admin/appointments?status=canceled')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).to.equal(200);
    expect(res.body.success).to.be.true;
    expect(res.body.count).to.equal(1);
    expect(res.body.data[0].status).to.equal('canceled');
  });

  it('Deve bloquear acesso de um paciente comum retornando erro 403', async () => {
    const res = await request(app)
      .get('/api/admin/appointments')
      .set('Authorization', `Bearer ${patientToken}`);

    expect(res.status).to.equal(403);
    expect(res.body.success).to.be.false;
    expect(res.body.error).to.include('não tem permissão');
  });
});

describe('Admin API - Atualização de Status da Consulta', () => {
  let adminToken;
  let appointmentId;

  before(async () => {
    const dbUri = process.env.MONGODB_URI_TEST || 'mongodb://127.0.0.1:27017/clinica_db_test';
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(dbUri);
    }
  });

  beforeEach(async () => {
    await User.deleteMany({});
    await Appointment.deleteMany({});

    const admin = await User.create({
      name: 'Admin',
      email: 'admin_status@teste.com',
      password: 'senhaSegura123',
      role: 'admin'
    });
    adminToken = jwt.sign({ id: admin._id, role: admin.role }, process.env.JWT_SECRET, { expiresIn: '1h' });

    const patient = await User.create({
      name: 'Paciente',
      email: 'paciente_status@teste.com',
      password: 'senhaSegura123',
      role: 'patient'
    });

    const d1 = new Date(); d1.setDate(d1.getDate() + 1);
    const appointment = await Appointment.create({ patientId: patient._id, date: d1, status: 'scheduled' });
    appointmentId = appointment._id;
  });

  it('Deve alterar o status de um agendamento com sucesso', async () => {
    const res = await request(app)
      .patch(`/api/admin/appointments/${appointmentId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'confirmed' });

    expect(res.status).to.equal(200);
    expect(res.body.success).to.be.true;
    expect(res.body.data.status).to.equal('confirmed');
  });

  it('Deve falhar ao tentar alterar para um status inválido', async () => {
    const res = await request(app)
      .patch(`/api/admin/appointments/${appointmentId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'invalido' });

    expect(res.status).to.equal(400);
    expect(res.body.success).to.be.false;
    expect(res.body.error).to.include('Status inválido');
  });
});
