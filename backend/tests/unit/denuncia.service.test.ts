jest.mock('../../src/lib/prisma', () => ({ prisma: {} }));
jest.mock('../../src/lib/redis', () => ({
  redisGet: jest.fn(async () => null),
  redisSet: jest.fn(async () => undefined),
  redisDel: jest.fn(async () => undefined),
  redisKeys: jest.fn(async () => []),
}));

import { decrypt, encrypt } from '../../src/lib/crypto';
import { redisGet } from '../../src/lib/redis';
import { DenunciaRepository } from '../../src/repositories/denuncia.repository';
import { DenunciaService } from '../../src/services/denuncia.service';
import { AuditService } from '../../src/services/audit.service';

const criar = jest.spyOn(DenunciaRepository.prototype, 'create');
const listar = jest.spyOn(DenunciaRepository.prototype, 'findAll');
const contar = jest.spyOn(DenunciaRepository.prototype, 'count');
const buscarPorId = jest.spyOn(DenunciaRepository.prototype, 'findById');
const atualizar = jest.spyOn(DenunciaRepository.prototype, 'update');

const base = {
  tipoDenuncia: 'Buraco na Via',
  bairroOcorrencia: 'Boa Viagem',
  descricaoOcorrencia: 'Buraco profundo na faixa direita da avenida',
  dataOcorrencia: '2026-10-14',
  userId: 1,
  userEmail: 'denunciante@sos.com',
};

const gravado = () => criar.mock.calls[0][0] as any;

describe('DenunciaService: privacidade da denúncia e histórico do cidadão', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    criar.mockImplementation(async (dados: any) => ({ id: 20, ...dados }) as any);
    listar.mockResolvedValue([]);
    contar.mockResolvedValue(0);
    buscarPorId.mockReset();
    atualizar.mockReset();
  });

  it('UN-DENUNCIA-01: denúncia anônima grava "Anônimo" cifrado, sem o e-mail do autor, e devolve "Anônimo"', async () => {
    const criada = await new DenunciaService().createDenuncia({ ...base, identificacao: false });

    expect(gravado().nomeDenunciante).toBe('');
    expect(JSON.stringify(gravado())).not.toContain('denunciante@sos.com');
    expect(criada.nomeDenunciante).toBe('Anônimo');
    expect(criada).not.toHaveProperty('userId');
  });

  it('UN-DENUNCIA-02: denúncia anônima ignora o nome enviado no corpo', async () => {
    await new DenunciaService().createDenuncia({
      ...base,
      identificacao: false,
      nomeDenunciante: 'Fulano de Tal',
    });

    expect(gravado().nomeDenunciante).toBe('');
  });

  it('oculta nome e vínculo em registros anônimos legados, mesmo que o banco contenha um nome', async () => {
    const descricao = 'Descrição anônima legada';
    listar.mockResolvedValue([{
      id: 21,
      identificacao: false,
      nomeDenunciante: 'nome-cifrado-antigo',
      userId: 7,
      descricaoOcorrencia: encrypt(descricao),
      imagens: null,
    }] as any);

    const result = await new DenunciaService().getDenuncias(1, 50, 7);

    expect(result.data[0].nomeDenunciante).toBe('Anônimo');
    expect(result.data[0]).not.toHaveProperty('userId');
    expect(result.data[0].descricaoOcorrencia).toBe(descricao);
  });

  it('UN-DENUNCIA-03: denúncia identificada sem nome usa o e-mail do usuário logado', async () => {
    const criada = await new DenunciaService().createDenuncia(
      { ...base, identificacao: true },
      { id: 1, name: '', email: 'denunciante@sos.com' },
    );

    expect(decrypt(gravado().nomeDenunciante)).toBe('denunciante@sos.com');
    expect(criada.nomeDenunciante).toBe('denunciante@sos.com');
  });

  it('UN-DENUNCIA-04: a descrição é gravada cifrada e devolvida em texto puro', async () => {
    const criada = await new DenunciaService().createDenuncia(
      { ...base, identificacao: true },
      { id: 1, name: '', email: 'denunciante@sos.com' },
    );

    expect(gravado().descricaoOcorrencia).not.toBe(base.descricaoOcorrencia);
    expect(criada.descricaoOcorrencia).toBe(base.descricaoOcorrencia);
  });

  it('grava imagens cifradas e mantém compatibilidade com JSON legado', async () => {
    await new DenunciaService().createDenuncia({
      ...base,
      identificacao: true,
      imagens: ['data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB'],
    }, { id: 1, name: 'Denunciante', email: 'denunciante@sos.com' });

    const stored = gravado().imagens as string;
    expect(stored).not.toContain('data:image');
    expect(JSON.parse(decrypt(stored))).toEqual([
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB',
    ]);

    listar.mockResolvedValue([{
      id: 22,
      identificacao: true,
      nomeDenunciante: encrypt('Denunciante'),
      descricaoOcorrencia: encrypt('Descrição'),
      imagens: JSON.stringify(['data:image/png;base64,LEGADO']),
    }] as any);
    const legacy = await new DenunciaService().getDenuncias(1, 50);
    expect(legacy.data[0].imagens).toEqual(['data:image/png;base64,LEGADO']);
  });

  it('aceita URLs de imagens e normaliza URL legada sem criptografia', async () => {
    const imageUrl = 'https://cdn.example.test/fotos/ocorrencia.jpg';
    await new DenunciaService().createDenuncia({
      ...base,
      identificacao: true,
      imagens: [imageUrl],
    }, { id: 1, name: 'Denunciante', email: 'denunciante@sos.com' });

    expect(JSON.parse(decrypt(gravado().imagens))).toEqual([imageUrl]);

    buscarPorId.mockResolvedValue({
      id: 24,
      identificacao: true,
      userId: 1,
      nomeDenunciante: encrypt('Denunciante'),
      descricaoOcorrencia: encrypt('Descrição'),
      imagens: imageUrl,
    } as any);
    const legacy = await new DenunciaService().getDenunciaById(24, { id: 1, role: 'DENUNCIANTE' });

    expect(legacy?.imagens).toEqual([imageUrl]);
  });

  it('não devolve ciphertext adulterado em nome ou descrição', async () => {
    listar.mockResolvedValue([{
      id: 23,
      identificacao: true,
      nomeDenunciante: 'ciphertext-adulterado',
      descricaoOcorrencia: 'ciphertext-adulterado',
      imagens: 'ciphertext-adulterado',
    }] as any);

    const result = await new DenunciaService().getDenuncias(1, 50);

    expect(result.data[0].nomeDenunciante).toBe('[Conteúdo protegido indisponível]');
    expect(result.data[0].descricaoOcorrencia).toBe('[Conteúdo protegido indisponível]');
    expect(result.data[0].imagens).toBeNull();
  });

  it('UN-DENUNCIA-05: "minhas denúncias" filtra pelo usuário e usa chave de cache própria', async () => {
    await new DenunciaService().getDenuncias(1, 50, 7);

    expect(listar).toHaveBeenCalledWith(0, 50, 7, {});
    expect(contar).toHaveBeenCalledWith(7, {});
    expect(redisGet).toHaveBeenCalledWith('denuncias:v2:7:1:50');
  });

  it('aplica filtros à lista e à contagem, com uma chave de cache específica', async () => {
    const filtros = { tipoDenuncia: 'Buraco na Via', situacao: 'Em Andamento' };

    await new DenunciaService().getDenuncias(1, 50, undefined, filtros);

    expect(listar).toHaveBeenCalledWith(0, 50, undefined, filtros);
    expect(contar).toHaveBeenCalledWith(undefined, filtros);
    expect(redisGet).toHaveBeenCalledWith(
      'denuncias:v2:all:1:50:{"tipoDenuncia":"Buraco na Via","bairroOcorrencia":null,"situacao":"Em Andamento"}'
    );
  });

  it('gera situação e protocolo no servidor e ignora campos forjados', async () => {
    await new DenunciaService().createDenuncia({
      ...base,
      identificacao: true,
      protocolo: 'FORJADO',
      situacao: 'Finalizada',
      createdAt: '2000-01-01T00:00:00.000Z',
      updatedAt: '2000-01-01T00:00:00.000Z',
      userId: 999,
    }, { id: 1, name: 'Denunciante', email: 'denunciante@sos.com' });

    expect(gravado().protocolo).toMatch(/^SOS-\d{4}-[A-F0-9]{8}$/);
    expect(gravado().situacao).toBe('Em Andamento');
    expect(gravado().createdAt).toBeUndefined();
    expect(gravado().updatedAt).toBeUndefined();
  });

  it('recusa criação sem campos obrigatórios', async () => {
    await expect(new DenunciaService().createDenuncia({
      tipoDenuncia: '',
      bairroOcorrencia: 'Boa Viagem',
      descricaoOcorrencia: 'Descrição válida',
      dataOcorrencia: '2026-12-08',
    })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('valida o bairro na criação e nos filtros', async () => {
    await expect(new DenunciaService().createDenuncia({
      ...base,
      bairroOcorrencia: 'Recife (Centro)',
    })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });

    await expect(new DenunciaService().getDenuncias(1, 50, undefined, {
      bairroOcorrencia: ['Boa Viagem', 'Bairro inexistente'],
    })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('recusa imagem com Data URL válida mas magic byte inválido', async () => {
    await expect(new DenunciaService().createDenuncia({
      ...base,
      imagens: ['data:image/png;base64,bm90LWEtcG5n'],
    })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('permite Em Andamento -> Finalizada', async () => {
    buscarPorId.mockResolvedValue({ id: 20, situacao: 'Em andamento' } as any);
    atualizar.mockResolvedValue({ id: 20, situacao: 'Finalizada' } as any);

    await new DenunciaService().updateDenuncia(20, { situacao: 'Finalizada' });

    expect(atualizar).toHaveBeenCalledWith(20, { situacao: 'Finalizada' });
  });

  it('rejeita transição repetida ou inválida', async () => {
    buscarPorId.mockResolvedValue({ id: 20, situacao: 'Finalizada' } as any);

    await expect(new DenunciaService().updateDenuncia(20, { situacao: 'Finalizada' }))
      .rejects.toMatchObject({ code: 'STATE_TRANSITION_INVALID' });
  });

  it('atualiza e audita prioridade sem alterar a situação', async () => {
    buscarPorId.mockResolvedValue({ id: 20, situacao: 'Em Andamento', prioritaria: false } as any);
    atualizar.mockResolvedValue({ id: 20, situacao: 'Em Andamento', prioritaria: true } as any);
    const audit = jest.spyOn(AuditService.prototype, 'record').mockResolvedValue();

    await new DenunciaService().updateDenuncia(
      20,
      { prioritaria: true },
      { id: 5, role: 'GESTOR' },
    );

    expect(atualizar).toHaveBeenCalledWith(20, { prioritaria: true });
    expect(audit).toHaveBeenCalledWith(expect.objectContaining({
      action: 'UPDATE_PRIORITY',
      previousValue: 'false',
      newValue: 'true',
    }));
  });

  it('rejeita prioridade que não seja booleana', async () => {
    buscarPorId.mockResolvedValue({ id: 20, situacao: 'Em Andamento', prioritaria: false } as any);

    await expect(new DenunciaService().updateDenuncia(20, { prioritaria: 'true' }))
      .rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });
});
