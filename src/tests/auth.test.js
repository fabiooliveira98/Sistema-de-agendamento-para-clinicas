const request = require('supertest');
const { expect } = require('chai');
const mongoose = require('mongoose');
const app = require('../app');
const User = require('../models/User');
require('dotenv').config();

describe('Auth API - Registro', () => {
  before(async () => {
    // Conectar ao banco de dados de teste (usaremos o próprio ou mock)
    // Para simplificar, vamos usar uma DB separada ou mock, mas como é teste de integração,
    // usaremos a URI do env ou uma de test.
    const dbUri = process.env.MONGODB_URI_TEST || 'mongodb://127.0.0.1:27017/clinica_db_test';
    await mongoose.connect(dbUri);
  });

  after(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.connection.close();
  });

  beforeEach(async () => {
    await User.deleteMany({});
  });

  it('Deve registrar um novo paciente com sucesso', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Fabio Paciente',
        email: 'fabio@teste.com',
        password: 'senhaSegura123',
        phone: '11999999999'
      });

    expect(res.status).to.equal(201);
    expect(res.body.success).to.be.true;
    expect(res.body.data).to.have.property('id');
    expect(res.body.data.name).to.equal('Fabio Paciente');
    expect(res.body.data.role).to.equal('patient');
  });

  it('Deve falhar ao tentar registrar sem email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Fabio Paciente',
        password: 'senhaSegura123'
      });

    expect(res.status).to.equal(400);
    expect(res.body.success).to.be.false;
    expect(res.body.error).to.include('Por favor, forneça nome, email e senha');
  });

  it('Deve falhar ao tentar registrar com email já existente', async () => {
    await User.create({
      name: 'Existente',
      email: 'existente@teste.com',
      password: 'senhaHash123',
    });

    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Outro',
        email: 'existente@teste.com',
        password: 'senha'
      });

    expect(res.status).to.equal(400);
    expect(res.body.success).to.be.false;
    expect(res.body.error).to.equal('Usuário já existe');
  });
});

describe('Auth API - Login', () => {
  before(async () => {
    const dbUri = process.env.MONGODB_URI_TEST || 'mongodb://127.0.0.1:27017/clinica_db_test';
    // Se a conexão ainda não existir, conecta. No mocha o before do registro pode manter aberto,
    // mas o mongoose.connect avisa se já estiver conectado. É seguro apenas assumir que já conectou, 
    // pois os describes rodam em série, mas por segurança vamos checar o status:
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(dbUri);
    }
  });

  after(async () => {
    // Só dropamos e fechamos no final de toda a suite geral, não de cada describe.
    // Vamos manter a limpeza apenas no beforeEach e dropar tudo apenas se quisermos.
  });

  beforeEach(async () => {
    await User.deleteMany({});
  });

  it('Deve fazer login com sucesso e retornar token', async () => {
    const bcrypt = require('bcrypt');
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('minhaSenha123', salt);

    await User.create({
      name: 'João Login',
      email: 'joao@login.com',
      password: hashedPassword,
    });

    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'joao@login.com',
        password: 'minhaSenha123'
      });

    expect(res.status).to.equal(200);
    expect(res.body.success).to.be.true;
    expect(res.body).to.have.property('token');
    expect(res.body.data.email).to.equal('joao@login.com');
  });

  it('Deve falhar ao tentar logar com senha incorreta', async () => {
    const bcrypt = require('bcrypt');
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('minhaSenha123', salt);

    await User.create({
      name: 'João Login',
      email: 'joao@login.com',
      password: hashedPassword,
    });

    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'joao@login.com',
        password: 'senha_errada'
      });

    expect(res.status).to.equal(401);
    expect(res.body.success).to.be.false;
    expect(res.body.error).to.equal('Credenciais inválidas');
  });

  it('Deve falhar ao tentar logar com email inexistente', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'naoexiste@login.com',
        password: '123'
      });

    expect(res.status).to.equal(401);
    expect(res.body.success).to.be.false;
    expect(res.body.error).to.equal('Credenciais inválidas');
  });
});
