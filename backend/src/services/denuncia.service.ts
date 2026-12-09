import { DenunciaRepository, type DenunciaFiltros } from '../repositories/denuncia.repository';
import { redisGet, redisSet, redisDel, redisKeys } from '../lib/redis';
import { encrypt, decrypt } from '../lib/crypto';
import { randomBytes } from 'crypto';
import { AuditService } from './audit.service';
import { BAIRROS_RECIFE } from '../constants/bairros';

const validationError = (message: string) =>
  Object.assign(new Error(message), { code: 'VALIDATION_ERROR' });

const stateError = (message: string) =>
  Object.assign(new Error(message), { code: 'STATE_TRANSITION_INVALID' });

function validarBairros(value: string | string[] | undefined): void {
  if (value === undefined) return;
  const bairros = Array.isArray(value) ? value : [value];
  if (bairros.some((bairro) => !BAIRROS_RECIFE.includes(bairro))) {
    throw validationError('Bairro inválido. Selecione um dos bairros oficiais do Recife.');
  }
}

function gerarProtocolo(): string {
  const ano = new Date().getFullYear();
  const aleatorio = randomBytes(4).toString('hex').toUpperCase();
  return `SOS-${ano}-${aleatorio}`;
}

function validarImagens(imagens: unknown): void {
  if (imagens === undefined || imagens === null) return;
  if (!Array.isArray(imagens) || imagens.length > 4) {
    throw validationError('A denúncia deve conter no máximo 4 imagens.');
  }

  for (const imagem of imagens) {
    if (typeof imagem !== 'string') {
      throw validationError('Formato de imagem inválido.');
    }
    if (imagem.length > 2048 && !imagem.startsWith('data:image/')) {
      throw validationError('A URL da imagem excede o limite permitido.');
    }

    if (/^https?:\/\//i.test(imagem)) {
      try {
        const url = new URL(imagem);
        if ((url.protocol === 'http:' || url.protocol === 'https:') && url.hostname) continue;
      } catch {
        // Continue to the Data URL validation below.
      }
      throw validationError('A URL da imagem deve usar HTTP ou HTTPS.');
    }

    const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(imagem);
    if (!match) {
      throw validationError('A imagem deve ser uma URL HTTP(S) ou Data URL JPEG, PNG ou WebP válida.');
    }

    const base64 = match[2];
    const buffer = Buffer.from(base64, 'base64');
    if (buffer.length > 2 * 1024 * 1024) {
      throw validationError('Cada imagem deve ter no máximo 2 MB.');
    }

    const jpeg = buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    const png = buffer.length >= 8
      && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    const webp = buffer.length >= 12
      && buffer.subarray(0, 4).toString('ascii') === 'RIFF'
      && buffer.subarray(8, 12).toString('ascii') === 'WEBP';

    if (!jpeg && !png && !webp) {
      throw validationError('Conteúdo da imagem não corresponde ao formato declarado.');
    }
  }
}

function normalizarSituacao(value: unknown): 'Em Andamento' | 'Finalizada' | null {
  if (typeof value !== 'string') return null;
  const normalized = value.trim().toLowerCase().replace(/\s+/g, ' ');
  if (normalized === 'em andamento') return 'Em Andamento';
  if (normalized === 'finalizada') return 'Finalizada';
  return null;
}

export class DenunciaService {
  private denunciaRepository = new DenunciaRepository();
  private auditService = new AuditService();

  // Deserializa o campo imagens de string JSON para array
  private parseImagens(d: any) {
    if (!d) return d;
    const parsed = { ...d };

    if (typeof d.imagens === 'string' && d.imagens.length > 0) {
      try {
        const rawImages = d.imagens.trim();
        if (/^(https?:\/\/|data:image\/)/i.test(rawImages)) {
          parsed.imagens = [rawImages];
        } else {
          parsed.imagens = rawImages.startsWith('[') || rawImages.startsWith('"')
            ? JSON.parse(rawImages)
            : JSON.parse(decrypt(rawImages));
        }
      } catch {
        console.error(`[DenunciaService] Falha técnica ao descriptografar imagens do registro id=${d.id ?? 'desconhecido'}, campo=imagens`);
        parsed.imagens = null;
      }
    } else {
      parsed.imagens = null;
    }

    const anonima = parsed.identificacao === false;
    if (anonima) {
      parsed.nomeDenunciante = 'Anônimo';
      delete parsed.userId;
    } else if (typeof parsed.nomeDenunciante === 'string') {
      try {
        parsed.nomeDenunciante = decrypt(parsed.nomeDenunciante);
      } catch {
        console.error(`[DenunciaService] Falha técnica de integridade no registro id=${d.id ?? 'desconhecido'}, campo=nomeDenunciante`);
        parsed.nomeDenunciante = '[Conteúdo protegido indisponível]';
      }
    }

    if (typeof parsed.descricaoOcorrencia === 'string') {
      try {
        parsed.descricaoOcorrencia = decrypt(parsed.descricaoOcorrencia);
      } catch {
        console.error(`[DenunciaService] Falha técnica de integridade no registro id=${d.id ?? 'desconhecido'}, campo=descricaoOcorrencia`);
        parsed.descricaoOcorrencia = '[Conteúdo protegido indisponível]';
      }
    }

    return parsed;
  }

  async getDenuncias(page: number, limit: number, userId?: number, filtros: DenunciaFiltros = {}) {
    if (!Number.isInteger(page) || page <= 0 || !Number.isInteger(limit) || limit <= 0 || limit > 100) {
      throw validationError('Paginação inválida.');
    }
    validarBairros(filtros.bairroOcorrencia);
    const hasFilters = Object.values(filtros).some(Boolean);
    const filterKey = hasFilters
      ? `:${JSON.stringify({
          tipoDenuncia: filtros.tipoDenuncia ?? null,
          bairroOcorrencia: filtros.bairroOcorrencia ?? null,
          situacao: filtros.situacao ?? null,
        })}`
      : '';
    const cacheKey = `denuncias:v2:${userId ?? 'all'}:${page}:${limit}${filterKey}`;
    
    const cached = await redisGet(cacheKey);
    if (cached) {
      try {
        return JSON.parse(cached);
      } catch (err) {
        console.error('[DenunciaService] Error parsing cache JSON:', err);
      }
    }

    try {
      const skip = (page - 1) * limit;
      const [denuncias, total] = await Promise.all([
        this.denunciaRepository.findAll(skip, limit, userId, filtros),
        this.denunciaRepository.count(userId, filtros)
      ]);

      const result = {
        data: (denuncias || []).map((d: any) => this.parseImagens(d)),
        meta: { total: total || 0, page, limit }
      };
      
      await redisSet(cacheKey, JSON.stringify(result), 60);
      return result;
    } catch (error) {
      console.error('[DenunciaService] Error fetching denuncias:', error);
      throw error;
    }
  }

  async getDenunciaById(id: number, requester: { id: number; role: string }) {
    if (!Number.isInteger(id) || id <= 0) {
      throw validationError('ID inválido.');
    }
    const d = await this.denunciaRepository.findById(id);
    if (!d || (requester.role !== 'GESTOR' && d.userId !== requester.id)) {
      return null;
    }
    return this.parseImagens(d);
  }

  async createDenuncia(data: any, requester?: { id: number; name?: string; email?: string }) {
    const obrigatorios = ['tipoDenuncia', 'bairroOcorrencia', 'descricaoOcorrencia', 'dataOcorrencia'] as const;
    for (const campo of obrigatorios) {
      if (typeof data[campo] !== 'string' || data[campo].trim().length === 0) {
        throw validationError(`Campo obrigatório inválido: ${campo}.`);
      }
    }
    const bairroOcorrencia = data.bairroOcorrencia.trim();
    validarBairros(bairroOcorrencia);
    validarImagens(data.imagens);

    const protocolo = gerarProtocolo();
    const identificacao = data.identificacao === true;
    
    const denuncia = await this.denunciaRepository.create({
      tipoDenuncia: data.tipoDenuncia,
      identificacao,
      nomeDenunciante: identificacao
        ? encrypt(requester?.name || requester?.email || '')
        : '',
      user: requester?.id ? { connect: { id: requester.id } } : undefined,
      bairroOcorrencia,
      descricaoOcorrencia: encrypt(data.descricaoOcorrencia),
      dataOcorrencia: data.dataOcorrencia,
      protocolo,
      situacao: 'Em Andamento',
      imagens: data.imagens ? encrypt(JSON.stringify(data.imagens)) : null,
    });

    
    await this.clearCache();
    return this.parseImagens(denuncia);
  }

  async updateDenuncia(id: number, data: any, actor?: { id: number; role: 'DENUNCIANTE' | 'GESTOR' }) {
    if (!Number.isInteger(id) || id <= 0) {
      throw validationError('ID inválido.');
    }
    const atual = await this.denunciaRepository.findById(id);
    if (!atual) {
      const error = Object.assign(new Error('Denúncia não encontrada.'), { code: 'P2025' });
      throw error;
    }

    const updateData: { situacao?: string; prioritaria?: boolean } = {};
    let atualNormalizada: string | null = null;
    let destino: string | null = null;

    if (data.situacao !== undefined) {
      atualNormalizada = normalizarSituacao(atual.situacao);
      destino = normalizarSituacao(data.situacao);
      if (!destino || atualNormalizada !== 'Em Andamento' || destino !== 'Finalizada') {
        throw stateError('Transição de situação inválida.');
      }
      updateData.situacao = destino;
    }

    if (data.prioritaria !== undefined) {
      if (typeof data.prioritaria !== 'boolean') {
        throw validationError('O campo prioritaria deve ser booleano.');
      }
      updateData.prioritaria = data.prioritaria;
    }
    if (Object.keys(updateData).length === 0) {
      throw validationError('Informe uma situação ou prioridade para atualizar.');
    }

    const denuncia = await this.denunciaRepository.update(id, updateData);
    if (actor?.role === 'GESTOR' && destino) {
      await this.auditService.record({
        entity: 'Denuncia',
        entityId: id,
        action: 'UPDATE_SITUACAO',
        actorId: actor.id,
        actorRole: 'GESTOR',
        previousValue: atualNormalizada ?? undefined,
        newValue: destino,
      });
    }
    if (actor?.role === 'GESTOR' && data.prioritaria !== undefined) {
      await this.auditService.record({
        entity: 'Denuncia',
        entityId: id,
        action: 'UPDATE_PRIORITY',
        actorId: actor.id,
        actorRole: 'GESTOR',
        previousValue: String(Boolean(atual.prioritaria)),
        newValue: String(data.prioritaria),
      });
    }
    await this.clearCache();
    return this.parseImagens(denuncia);
  }

  async deleteDenuncia(id: number, actor?: { id: number; role: 'DENUNCIANTE' | 'GESTOR' }) {
    if (!Number.isInteger(id) || id <= 0) {
      throw validationError('ID inválido.');
    }
    const denuncia = await this.denunciaRepository.findById(id);
    await this.denunciaRepository.delete(id);
    if (actor?.role === 'GESTOR') {
      await this.auditService.record({
        entity: 'Denuncia',
        entityId: id,
        action: 'DELETE_DENUNCIA',
        actorId: actor.id,
        actorRole: 'GESTOR',
        previousValue: denuncia?.situacao,
      });
    }
    await this.clearCache();
  }

  private async clearCache() {
    const keys = await redisKeys('denuncias:*');
    await redisDel(...keys);
  }
}
