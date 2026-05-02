const swaggerJSDoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');

const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Sistema de Agendamento de Clínicas API',
      version: '1.0.0',
      description: 'Documentação da API RESTful para gestão de pacientes e consultas médicas.',
    },
    servers: [
      {
        url: 'http://localhost:3000',
        description: 'Servidor de Desenvolvimento'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Insira o token JWT gerado no endpoint de login.'
        }
      }
    },
    tags: [
      { name: 'Auth', description: 'Endpoints de Autenticação' },
      { name: 'Patient Appointments', description: 'Endpoints de agendamento (Visão do Paciente)' },
      { name: 'Admin Appointments', description: 'Endpoints administrativos (Visão da Recepção)' }
    ],
    paths: {
      '/api/auth/register': {
        post: {
          tags: ['Auth'],
          summary: 'Registrar um novo paciente',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    name: { type: 'string', example: 'João Silva' },
                    email: { type: 'string', example: 'joao@teste.com' },
                    password: { type: 'string', example: 'senhaSegura123' }
                  }
                }
              }
            }
          },
          responses: {
            201: { description: 'Paciente cadastrado com sucesso' },
            400: { description: 'Erro de validação (ex: e-mail já existe)' }
          }
        }
      },
      '/api/auth/login': {
        post: {
          tags: ['Auth'],
          summary: 'Realizar login (Retorna o Token JWT)',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    email: { type: 'string', example: 'joao@teste.com' },
                    password: { type: 'string', example: 'senhaSegura123' }
                  }
                }
              }
            }
          },
          responses: {
            200: { description: 'Login realizado com sucesso. Retorna o token JWT.' },
            401: { description: 'Credenciais inválidas' }
          }
        }
      },
      '/api/appointments': {
        post: {
          tags: ['Patient Appointments'],
          summary: 'Agendar uma consulta',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    date: { type: 'string', format: 'date-time', example: '2026-10-15T14:30:00.000Z' },
                    notes: { type: 'string', example: 'Primeira consulta de rotina' }
                  }
                }
              }
            }
          },
          responses: {
            201: { description: 'Agendamento criado com sucesso' },
            400: { description: 'Data inválida ou no passado' },
            401: { description: 'Não autorizado (Token não enviado ou inválido)' },
            409: { description: 'Conflito de horários (Data ocupada)' }
          }
        },
        get: {
          tags: ['Patient Appointments'],
          summary: 'Listar histórico de consultas do paciente logado',
          security: [{ bearerAuth: [] }],
          responses: {
            200: { description: 'Lista de agendamentos retornada com sucesso' },
            401: { description: 'Não autorizado' }
          }
        }
      },
      '/api/admin/appointments': {
        get: {
          tags: ['Admin Appointments'],
          summary: 'Listar todos os agendamentos da clínica',
          security: [{ bearerAuth: [] }],
          parameters: [
            {
              in: 'query',
              name: 'date',
              schema: { type: 'string', format: 'date', example: '2026-10-15' },
              description: 'Filtrar por data específica'
            },
            {
              in: 'query',
              name: 'status',
              schema: { type: 'string', enum: ['scheduled', 'confirmed', 'canceled', 'completed'] },
              description: 'Filtrar por status da consulta'
            }
          ],
          responses: {
            200: { description: 'Agendamentos listados com sucesso' },
            401: { description: 'Não autorizado' },
            403: { description: 'Acesso Negado (Apenas Admin)' }
          }
        }
      },
      '/api/admin/appointments/{id}/status': {
        patch: {
          tags: ['Admin Appointments'],
          summary: 'Atualizar o status de um agendamento',
          security: [{ bearerAuth: [] }],
          parameters: [
            {
              in: 'path',
              name: 'id',
              required: true,
              schema: { type: 'string' },
              description: 'ID do Agendamento (MongoDB ObjectId)'
            }
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    status: { type: 'string', enum: ['scheduled', 'confirmed', 'canceled', 'completed'], example: 'confirmed' }
                  }
                }
              }
            }
          },
          responses: {
            200: { description: 'Status atualizado com sucesso' },
            400: { description: 'Status inválido' },
            401: { description: 'Não autorizado' },
            403: { description: 'Acesso Negado (Apenas Admin)' },
            404: { description: 'Agendamento não encontrado' }
          }
        }
      }
    }
  },
  apis: [] // Usamos a definição estática acima para não poluir os arquivos com comentários
};

const swaggerSpec = swaggerJSDoc(swaggerOptions);

const setupSwagger = (app) => {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
    customCss: '.swagger-ui .topbar { display: none }',
    customSiteTitle: "API Clínica - Documentação"
  }));
};

module.exports = setupSwagger;
