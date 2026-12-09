import { Request, Response } from 'express';
import { DenunciaService } from '../services/denuncia.service';
import { AuditService } from '../services/audit.service';

function queryFilter(value: unknown): string | string[] | undefined {
  const values = (Array.isArray(value) ? value : [value])
    .filter((entry): entry is string => typeof entry === 'string')
    .map((entry) => entry.trim())
    .filter(Boolean);

  if (values.length === 0) return undefined;
  return values.length === 1 ? values[0] : values;
}

export class DenunciaController {
  private denunciaService = new DenunciaService();
  private auditService = new AuditService();

  async audit(req: Request, res: Response) {
    try {
      const limit = req.query.limit === undefined ? 100 : Number(req.query.limit);
      const logs = await this.auditService.listLatest(limit);
      res.json({ data: logs });
    } catch {
      res.status(500).json({ success: false, error: 'Internal server error' });
    }
  }

  async list(req: Request, res: Response) {
    try {
      const page = req.query._page === undefined ? 1 : Number(req.query._page);
      const limit = req.query._limit === undefined ? 50 : Number(req.query._limit);
      if (!Number.isInteger(page) || page <= 0 || !Number.isInteger(limit) || limit <= 0 || limit > 100) {
        return res.status(400).json({ success: false, error: 'Paginação inválida.' });
      }
      const filtros = {
        tipoDenuncia: queryFilter(req.query.tipoDenuncia),
        bairroOcorrencia: queryFilter(req.query.bairroOcorrencia),
        situacao: queryFilter(req.query.situacao),
      };
      const result = await this.denunciaService.getDenuncias(page, limit, undefined, filtros);
      res.json(result);
    } catch (error: unknown) {
      const serviceError = error instanceof Error ? error as Error & { code?: string } : null;
      if (serviceError?.code === 'VALIDATION_ERROR') {
        return res.status(400).json({ success: false, error: serviceError.message });
      }
      res.status(500).json({ success: false, error: 'Internal server error' });
    }
  }

  async getMinhasDenuncias(req: Request, res: Response) {
    try {
      const page = req.query._page === undefined ? 1 : Number(req.query._page);
      const limit = req.query._limit === undefined ? 50 : Number(req.query._limit);
      if (!Number.isInteger(page) || page <= 0 || !Number.isInteger(limit) || limit <= 0 || limit > 100) {
        return res.status(400).json({ success: false, error: 'Paginação inválida.' });
      }
      const userId = (req as any).user.id;
      const filtros = {
        tipoDenuncia: queryFilter(req.query.tipoDenuncia),
        bairroOcorrencia: queryFilter(req.query.bairroOcorrencia),
        situacao: queryFilter(req.query.situacao),
      };
      const result = await this.denunciaService.getDenuncias(page, limit, userId, filtros);
      res.json(result);
    } catch (error: unknown) {
      const serviceError = error instanceof Error ? error as Error & { code?: string } : null;
      if (serviceError?.code === 'VALIDATION_ERROR') {
        return res.status(400).json({ success: false, error: serviceError.message });
      }
      res.status(500).json({ success: false, error: 'Internal server error' });
    }
  }

  async getById(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ success: false, error: 'ID inválido.' });
      }
      const user = (req as any).user;
      const denuncia = await this.denunciaService.getDenunciaById(id, user);
      if (!denuncia) return res.status(404).json({ success: false, error: 'Not found' });
      res.json(denuncia);
    } catch (error: unknown) {
      const serviceError = error instanceof Error ? error as Error & { code?: string } : null;
      if (serviceError?.code === 'VALIDATION_ERROR') {
        return res.status(400).json({ success: false, error: serviceError.message });
      }
      res.status(500).json({ success: false, error: 'Internal server error' });
    }
  }

  async create(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      const denuncia = await this.denunciaService.createDenuncia(
        req.body,
        { id: user.id, name: user.name, email: user.email },
      );
      res.json(denuncia);
    } catch (error: unknown) {
      const serviceError = error instanceof Error ? error as Error & { code?: string } : null;
      if (serviceError?.code === 'VALIDATION_ERROR') {
        return res.status(400).json({ success: false, error: serviceError.message });
      }
      res.status(500).json({ success: false, error: 'Internal server error' });
    }
  }

  async update(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ success: false, error: 'ID inválido.' });
      }
      const { situacao, prioritaria } = req.body ?? {};
      const actor = (req as any).user;
      const denuncia = await this.denunciaService.updateDenuncia(id, { situacao, prioritaria }, actor);
      res.json(denuncia);
    } catch (error: unknown) {
      const serviceError = error instanceof Error ? error as Error & { code?: string } : null;
      if (serviceError?.code === 'VALIDATION_ERROR') {
        return res.status(400).json({ success: false, error: serviceError.message });
      }
      if (serviceError?.code === 'STATE_TRANSITION_INVALID') {
        return res.status(409).json({ success: false, error: serviceError.message });
      }
      if (serviceError?.code === 'P2025') {
        return res.status(404).json({ success: false, error: 'Denúncia não encontrada.' });
      }
      res.status(500).json({ success: false, error: 'Internal server error' });
    }
  }

  async delete(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ success: false, error: 'ID inválido.' });
      }
      const actor = (req as any).user;
      await this.denunciaService.deleteDenuncia(id, actor);
      res.json({ success: true });
    } catch (error: unknown) {
      const serviceError = error instanceof Error ? error as Error & { code?: string } : null;
      if (serviceError?.code === 'VALIDATION_ERROR') {
        return res.status(400).json({ success: false, error: serviceError.message });
      }
      if (serviceError?.code === 'P2025') {
        return res.status(404).json({ success: false, error: 'Denúncia não encontrada.' });
      }
      res.status(500).json({ success: false, error: 'Internal server error' });
    }
  }
}
