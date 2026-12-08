import { Request, Response } from 'express';
import { UserService } from '../services/user.service';

export class UserController {
  private userService = new UserService();

  private handleCreateError(error: unknown, res: Response) {
    const serviceError = error instanceof Error ? error as Error & { code?: string } : null;
    if (serviceError?.code === 'LEGAL_CONSENT_REQUIRED') {
      return res.status(400).json({ success: false, error: serviceError.message });
    }
    if (serviceError?.code === 'VALIDATION_ERROR') {
      return res.status(400).json({ success: false, error: serviceError.message });
    }
    if (serviceError?.code === 'P2002') {
      return res.status(409).json({
        success: false,
        error: 'Este email já está cadastrado.',
      });
    }

    console.error('Error creating user:', error);
    return res.status(500).json({ success: false, error: 'Erro interno no servidor' });
  }

  async create(req: Request, res: Response) {
    try {
      const user = await this.userService.createUser(req.body);
      res.json({ id: user.id, email: user.email, name: user.name, role: user.role });
    } catch (error) {
      return this.handleCreateError(error, res);
    }
  }

  async createGestor(req: Request, res: Response) {
    try {
      const actor = (req as any).user;
      const user = await this.userService.createGestor(req.body, actor);
      return res.json({ id: user.id, email: user.email, name: user.name, role: user.role });
    } catch (error) {
      return this.handleCreateError(error, res);
    }
  }

  async getAll(req: Request, res: Response) {
    try {
      const role = req.query.role;
      if (role !== undefined && typeof role !== 'string') {
        return res.status(400).json({ success: false, error: 'Filtro de role inválido.' });
      }
      if (role && role !== 'DENUNCIANTE' && role !== 'GESTOR') {
        return res.status(400).json({ success: false, error: 'Filtro de role inválido.' });
      }
      const users = role ? await this.userService.getUsersByRole(role) : [];
      res.json(users);
    } catch (error) {
      console.error('Error fetching users:', error);
      res.status(500).json({ success: false, error: 'Erro interno no servidor' });
    }
  }

  async delete(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ success: false, error: 'ID inválido.' });
      }
      
      const actor = (req as any).user;
      await this.userService.deleteUser(id, actor);
      res.json({ success: true, message: 'Usuário deletado com sucesso' });
    } catch (error: unknown) {
      const serviceError = error instanceof Error ? error as Error & { code?: string } : null;
      if (serviceError?.code === 'P2025') {
        return res.status(404).json({ success: false, error: 'Usuário não encontrado.' });
      }
      console.error('Error deleting user:', error);
      res.status(500).json({ success: false, error: 'Erro interno no servidor' });
    }
  }
}
