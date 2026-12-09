const TEST_DATABASE_URL =
  'postgresql://postgres:password@127.0.0.1:5432/soscidade_test?schema=public';

process.env.DATABASE_URL = TEST_DATABASE_URL;
process.env.DIRECT_URL = TEST_DATABASE_URL;
process.env.REDIS_URL = 'redis://127.0.0.1:6379';

if (
  !TEST_DATABASE_URL.startsWith('postgresql://postgres:password@127.0.0.1:5432/')
  || !TEST_DATABASE_URL.includes('/soscidade_test')
) {
  throw new Error('SEC-02 integration tests require the local soscidade_test database.');
}

const { PrismaClient } = require('@prisma/client') as typeof import('@prisma/client');
const supertest = require('supertest') as typeof import('supertest');
const { generateDenuncianteToken, generateGestorToken, getBearerHeader } =
  require('./helpers/authHelper') as typeof import('./helpers/authHelper');
const app = require('../backend/src/app').default;
const { anonimizarDenunciasExpiradas } =
  require('../backend/src/jobs/cron') as typeof import('../backend/src/jobs/cron');
const { redis } = require('../backend/src/lib/redis') as typeof import('../backend/src/lib/redis');

const prisma = new PrismaClient({
  datasources: { db: { url: TEST_DATABASE_URL } },
});

describe('SEC-02 integração real HTTP + PostgreSQL', () => {
  beforeAll(async () => {
    await prisma.auditLog.deleteMany();
    await prisma.denuncia.deleteMany();
    await prisma.user.deleteMany();
  });

  beforeEach(async () => {
    await prisma.auditLog.deleteMany();
    await prisma.denuncia.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await prisma.auditLog.deleteMany();
    await prisma.denuncia.deleteMany();
    await prisma.user.deleteMany();
    await prisma.$disconnect();
    if (redis) {
      await redis.quit();
    }
  });

  async function criarUsuarios() {
    const denunciante = await prisma.user.create({
      data: {
        email: 'integracao.denunciante@sos.local',
        name: 'Denunciante Integração',
        password: 'hash-de-teste',
        role: 'DENUNCIANTE',
      },
    });
    const gestor = await prisma.user.create({
      data: {
        email: 'integracao.gestor@sos.local',
        name: 'Gestor Integração',
        password: 'hash-de-teste',
        role: 'GESTOR',
      },
    });
    const alheio = await prisma.user.create({
      data: {
        email: 'integracao.alheio@sos.local',
        name: 'Usuário Alheio',
        password: 'hash-de-teste',
        role: 'DENUNCIANTE',
      },
    });
    return { denunciante, gestor, alheio };
  }

  it('POST usa servidor para protocolo, situação, data e autoria', async () => {
    const { denunciante, alheio } = await criarUsuarios();
    const token = generateDenuncianteToken({
      id: denunciante.id,
      email: denunciante.email,
      name: denunciante.name,
    });
    const before = new Date();

    const response = await supertest(app)
      .post('/denuncias')
      .set('Authorization', getBearerHeader(token))
      .send({
        tipoDenuncia: 'Buraco na Via',
        identificacao: true,
        bairroOcorrencia: 'Boa Viagem',
        descricaoOcorrencia: 'Buraco criado pelo teste integrado',
        dataOcorrencia: '2026-12-08',
        protocolo: 'FORJADO-POR-CLIENTE',
        situacao: 'Finalizada',
        createdAt: '2000-01-01T00:00:00.000Z',
        updatedAt: '2000-01-01T00:00:00.000Z',
        userId: alheio.id,
      });

    expect(response.status).toBe(200);
    const persisted = await prisma.denuncia.findUnique({ where: { id: response.body.id } });
    expect(persisted).not.toBeNull();
    expect(persisted?.protocolo).toMatch(/^SOS-\d{4}-[A-F0-9]{8}$/);
    expect(persisted?.protocolo).not.toBe('FORJADO-POR-CLIENTE');
    expect(persisted?.situacao).toBe('Em Andamento');
    expect(persisted?.userId).toBe(denunciante.id);
    expect(persisted?.createdAt.getTime()).toBeGreaterThanOrEqual(before.getTime());
  });

  it('PATCH avança, bloqueia retrocesso e bloqueia DENUNCIANTE', async () => {
    const { denunciante, gestor } = await criarUsuarios();
    const denuncia = await prisma.denuncia.create({
      data: {
        tipoDenuncia: 'Iluminação Pública',
        identificacao: true,
        nomeDenunciante: 'Nome cifrado pelo teste',
        userId: denunciante.id,
        bairroOcorrencia: 'Várzea',
        descricaoOcorrencia: 'Poste apagado',
        dataOcorrencia: '2026-12-08',
        protocolo: 'SOS-2026-STATE001',
        situacao: 'Em Andamento',
      },
    });

    const tokenGestor = generateGestorToken({
      id: gestor.id,
      email: gestor.email,
      name: gestor.name,
    });
    const advance = await supertest(app)
      .patch(`/denuncias/${denuncia.id}`)
      .set('Authorization', getBearerHeader(tokenGestor))
      .send({ situacao: 'Finalizada' });

    expect(advance.status).toBe(200);
    expect((await prisma.denuncia.findUnique({ where: { id: denuncia.id } }))?.situacao)
      .toBe('Finalizada');

    const rollback = await supertest(app)
      .patch(`/denuncias/${denuncia.id}`)
      .set('Authorization', getBearerHeader(tokenGestor))
      .send({ situacao: 'Em Andamento' });

    expect(rollback.status).toBe(409);
    expect((await prisma.denuncia.findUnique({ where: { id: denuncia.id } }))?.situacao)
      .toBe('Finalizada');

    const tokenDenunciante = generateDenuncianteToken({
      id: denunciante.id,
      email: denunciante.email,
      name: denunciante.name,
    });
    const forbidden = await supertest(app)
      .patch(`/denuncias/${denuncia.id}`)
      .set('Authorization', getBearerHeader(tokenDenunciante))
      .send({ situacao: 'Finalizada' });

    expect(forbidden.status).toBe(403);
  });

  it('DELETE /users/me remove denunciante, anonimiza denúncias e registra auditoria', async () => {
    const { denunciante } = await criarUsuarios();
    await prisma.denuncia.create({
      data: {
        tipoDenuncia: 'Buraco na Via',
        identificacao: true,
        nomeDenunciante: denunciante.name,
        userId: denunciante.id,
        bairroOcorrencia: 'Boa Viagem',
        descricaoOcorrencia: 'Denúncia vinculada à conta removida',
        dataOcorrencia: '2026-12-08',
        protocolo: 'SOS-2026-SELF001',
      },
    });
    const token = generateDenuncianteToken({
      id: denunciante.id,
      email: denunciante.email,
      name: denunciante.name,
    });

    const response = await supertest(app)
      .delete('/users/me')
      .set('Authorization', getBearerHeader(token));

    expect(response.status).toBe(200);
    expect(await prisma.user.findUnique({ where: { id: denunciante.id } })).toBeNull();
    expect(await prisma.denuncia.findUnique({ where: { protocolo: 'SOS-2026-SELF001' } }))
      .toMatchObject({
        identificacao: false,
        nomeDenunciante: '',
        userId: null,
      });
    expect(await prisma.auditLog.findFirst({
      where: {
        entity: 'User',
        entityId: denunciante.id,
        action: 'DELETE_USER_SELF',
        actorId: denunciante.id,
        actorRole: 'DENUNCIANTE',
      },
    })).not.toBeNull();
  });

  it('DELETE /users/me permite gestor sair quando outro gestor permanece', async () => {
    const { gestor } = await criarUsuarios();
    const outroGestor = await prisma.user.create({
      data: {
        email: 'integracao.outro-gestor@sos.local',
        name: 'Outro Gestor',
        password: 'hash-de-teste',
        role: 'GESTOR',
      },
    });
    const token = generateGestorToken({
      id: gestor.id,
      email: gestor.email,
      name: gestor.name,
    });

    const response = await supertest(app)
      .delete('/users/me')
      .set('Authorization', getBearerHeader(token));

    expect(response.status).toBe(200);
    expect(await prisma.user.findUnique({ where: { id: gestor.id } })).toBeNull();
    expect(await prisma.user.findUnique({ where: { id: outroGestor.id } })).not.toBeNull();
    expect(await prisma.auditLog.findFirst({
      where: { action: 'DELETE_USER_SELF', actorId: gestor.id, actorRole: 'GESTOR' },
    })).not.toBeNull();
  });

  it('DELETE /users/me bloqueia a exclusão do último gestor ativo', async () => {
    const { gestor } = await criarUsuarios();
    await prisma.user.delete({ where: { id: gestor.id } });
    const unicoGestor = await prisma.user.create({
      data: {
        email: 'integracao.unico-gestor@sos.local',
        name: 'Único Gestor',
        password: 'hash-de-teste',
        role: 'GESTOR',
      },
    });
    const token = generateGestorToken({
      id: unicoGestor.id,
      email: unicoGestor.email,
      name: unicoGestor.name,
    });

    const response = await supertest(app)
      .delete('/users/me')
      .set('Authorization', getBearerHeader(token));

    expect(response.status).toBe(400);
    expect(await prisma.user.findUnique({ where: { id: unicoGestor.id } })).not.toBeNull();
    expect(await prisma.auditLog.findFirst({
      where: { action: 'DELETE_USER_SELF', actorId: unicoGestor.id },
    })).toBeNull();
  });

  it('DELETE /users/me exige autenticação', async () => {
    const response = await supertest(app).delete('/users/me');

    expect(response.status).toBe(401);
  });

  it('POST /users/gestores autoriza gestor, registra e lista o novo gestor', async () => {
    const { gestor } = await criarUsuarios();
    const token = generateGestorToken({
      id: gestor.id,
      email: gestor.email,
      name: gestor.name,
    });
    const payload = {
      email: 'novo.gestor.integracao@sos.local',
      name: 'Novo Gestor Integração',
      password: 'senha-forte-123',
    };

    const created = await supertest(app)
      .post('/users/gestores')
      .set('Authorization', getBearerHeader(token))
      .send(payload);

    expect(created.status).toBe(200);
    expect(created.body).toMatchObject({
      email: payload.email,
      name: payload.name,
      role: 'GESTOR',
    });
    const listed = await supertest(app)
      .get('/users?role=GESTOR')
      .set('Authorization', getBearerHeader(token));
    expect(listed.status).toBe(200);
    expect(listed.body).toEqual(expect.arrayContaining([
      expect.objectContaining({ email: payload.email, role: 'GESTOR' }),
    ]));
    expect(await prisma.auditLog.findFirst({
      where: {
        entity: 'User',
        entityId: created.body.id,
        action: 'CREATE_GESTOR',
        actorId: gestor.id,
      },
    })).not.toBeNull();
  });

  it('POST /users/gestores bloqueia denunciante com 403', async () => {
    const { denunciante } = await criarUsuarios();
    const token = generateDenuncianteToken({
      id: denunciante.id,
      email: denunciante.email,
      name: denunciante.name,
    });

    const response = await supertest(app)
      .post('/users/gestores')
      .set('Authorization', getBearerHeader(token))
      .send({
        email: 'nao-autorizado@sos.local',
        name: 'Não Autorizado',
        password: 'senha-forte-123',
      });

    expect(response.status).toBe(403);
    expect(await prisma.user.findUnique({ where: { email: 'nao-autorizado@sos.local' } }))
      .toBeNull();
  });

  it('PATCH atualiza prioridade e status; a listagem de denúncias inclui as prioritárias', async () => {
    const { gestor, denunciante } = await criarUsuarios();
    const prioritizada = await prisma.denuncia.create({
      data: {
        tipoDenuncia: 'Iluminação Pública',
        identificacao: true,
        nomeDenunciante: denunciante.name,
        userId: denunciante.id,
        bairroOcorrencia: 'Várzea',
        descricaoOcorrencia: 'Poste apagado prioritário',
        dataOcorrencia: '2026-12-08',
        protocolo: 'SOS-2026-PRIOR001',
      },
    });
    await prisma.denuncia.create({
      data: {
        tipoDenuncia: 'Buraco na Via',
        identificacao: false,
        nomeDenunciante: '',
        bairroOcorrencia: 'Centro',
        descricaoOcorrencia: 'Buraco sem prioridade',
        dataOcorrencia: '2026-12-08',
        protocolo: 'SOS-2026-NORM001',
      },
    });
    const token = generateGestorToken({
      id: gestor.id,
      email: gestor.email,
      name: gestor.name,
    });

    const response = await supertest(app)
      .patch(`/denuncias/${prioritizada.id}`)
      .set('Authorization', getBearerHeader(token))
      .send({ situacao: 'Finalizada', prioritaria: true });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ situacao: 'Finalizada', prioritaria: true });
    const listed = await supertest(app)
      .get('/denuncias')
      .set('Authorization', getBearerHeader(token));
    expect(listed.status).toBe(200);
    expect(listed.body.data).toEqual(expect.arrayContaining([
      expect.objectContaining({ protocolo: 'SOS-2026-PRIOR001', prioritaria: true }),
    ]));
    expect(listed.body.data).not.toEqual(expect.arrayContaining([
      expect.objectContaining({ protocolo: 'SOS-2026-NORM001', prioritaria: true }),
    ]));
    expect(await prisma.auditLog.findFirst({
      where: { entity: 'Denuncia', entityId: prioritizada.id, action: 'UPDATE_PRIORITY' },
    })).not.toBeNull();
  });

  it('valida IDs e imagens inválidas', async () => {
    const { denunciante } = await criarUsuarios();
    const token = generateDenuncianteToken({
      id: denunciante.id,
      email: denunciante.email,
      name: denunciante.name,
    });

    const invalidId = await supertest(app)
      .get('/denuncias/-1')
      .set('Authorization', getBearerHeader(token));
    expect(invalidId.status).toBe(400);

    const invalidMagic = await supertest(app)
      .post('/denuncias')
      .set('Authorization', getBearerHeader(token))
      .send({
        tipoDenuncia: 'Buraco na Via',
        identificacao: true,
        bairroOcorrencia: 'Boa Viagem',
        descricaoOcorrencia: 'Imagem com magic bytes inválidos',
        dataOcorrencia: '2026-12-08',
        imagens: ['data:image/png;base64,bm90LXAtcG5n'],
      });
    expect(invalidMagic.status).toBe(400);

    const largeBuffer = Buffer.alloc(2 * 1024 * 1024 + 1);
    largeBuffer.set(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    const tooLarge = await supertest(app)
      .post('/denuncias')
      .set('Authorization', getBearerHeader(token))
      .send({
        tipoDenuncia: 'Buraco na Via',
        identificacao: true,
        bairroOcorrencia: 'Boa Viagem',
        descricaoOcorrencia: 'Imagem acima de dois megabytes',
        dataOcorrencia: '2026-12-08',
        imagens: [`data:image/png;base64,${largeBuffer.toString('base64')}`],
      });
    expect(tooLarge.status).toBe(400);
  });

  it('inclui cabeçalhos de segurança do helmet', async () => {
    const response = await supertest(app).get('/health');
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['x-dns-prefetch-control']).toBe('off');
  });

  it('anonimização LGPD afeta somente denúncia finalizada antiga', async () => {
    const { denunciante } = await criarUsuarios();
    const now = new Date();
    const oldFinalizada = await prisma.denuncia.create({
      data: {
        tipoDenuncia: 'Poda',
        identificacao: true,
        nomeDenunciante: 'Pessoa Antiga',
        userId: denunciante.id,
        bairroOcorrencia: 'Centro',
        descricaoOcorrencia: 'Árvore antiga',
        dataOcorrencia: '2026-01-01',
        protocolo: 'SOS-2026-OLD181',
        situacao: 'Finalizada',
        imagens: JSON.stringify(['data:image/png;base64,iVBORw0KGgo=']),
      },
    });
    const recentFinalizada = await prisma.denuncia.create({
      data: {
        tipoDenuncia: 'Poda',
        identificacao: true,
        nomeDenunciante: 'Pessoa Recente',
        userId: denunciante.id,
        bairroOcorrencia: 'Centro',
        descricaoOcorrencia: 'Árvore recente',
        dataOcorrencia: '2026-12-01',
        protocolo: 'SOS-2026-NEW010',
        situacao: 'Finalizada',
        imagens: JSON.stringify(['data:image/png;base64,iVBORw0KGgo=']),
      },
    });
    const oldEmAndamento = await prisma.denuncia.create({
      data: {
        tipoDenuncia: 'Poda',
        identificacao: true,
        nomeDenunciante: 'Pessoa Em Andamento',
        userId: denunciante.id,
        bairroOcorrencia: 'Centro',
        descricaoOcorrencia: 'Árvore em andamento',
        dataOcorrencia: '2026-01-01',
        protocolo: 'SOS-2026-OLD200',
        situacao: 'Em Andamento',
        imagens: JSON.stringify(['data:image/png;base64,iVBORw0KGgo=']),
      },
    });

    await prisma.denuncia.update({
      where: { id: oldFinalizada.id },
      data: { updatedAt: new Date(Date.now() - 181 * 24 * 60 * 60 * 1000) },
    });
    await prisma.denuncia.update({
      where: { id: recentFinalizada.id },
      data: { updatedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000) },
    });
    await prisma.denuncia.update({
      where: { id: oldEmAndamento.id },
      data: { updatedAt: new Date(Date.now() - 200 * 24 * 60 * 60 * 1000) },
    });

    await anonimizarDenunciasExpiradas(now);

    const old = await prisma.denuncia.findUnique({ where: { id: oldFinalizada.id } });
    const recent = await prisma.denuncia.findUnique({ where: { id: recentFinalizada.id } });
    const ongoing = await prisma.denuncia.findUnique({ where: { id: oldEmAndamento.id } });

    expect(old?.identificacao).toBe(false);
    expect(old?.userId).toBeNull();
    expect(old?.nomeDenunciante).toBe('');
    expect(old?.imagens).toBeNull();

    expect(recent?.identificacao).toBe(true);
    expect(recent?.userId).toBe(denunciante.id);
    expect(recent?.nomeDenunciante).toBe('Pessoa Recente');
    expect(recent?.imagens).not.toBeNull();

    expect(ongoing?.identificacao).toBe(true);
    expect(ongoing?.userId).toBe(denunciante.id);
    expect(ongoing?.nomeDenunciante).toBe('Pessoa Em Andamento');
    expect(ongoing?.imagens).not.toBeNull();
  });
});
