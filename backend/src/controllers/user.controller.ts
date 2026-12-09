import { Request, Response } from 'express';
import { UserService } from '../services/user.service';
import { revokeToken } from '../lib/redis';

type AuthenticatedUser = {
  id: number;
  role: 'DENUNCIANTE' | 'GESTOR';
  jti?: string;
};

export class UserController {
  private userService = new UserService();

  private getAuthenticatedUser(req: Request): AuthenticatedUser | null {
    const user = (req as Request & { user?: AuthenticatedUser }).user;
    if (
      !user
      || !Number.isInteger(user.id)
      || user.id <= 0
      || (user.role !== 'DENUNCIANTE' && user.role !== 'GESTOR')
    ) {
      return null;
    }
    return user;
  }

  private clearSessionCookies(res: Response) {
    const secure = process.env.NODE_ENV === 'production';
    const sameSite: 'none' | 'lax' = secure ? 'none' : 'lax';
    res.clearCookie('authToken', { httpOnly: true, secure, sameSite });
    res.clearCookie('sessionActive', { secure, sameSite });
    res.clearCookie('userRole', { secure, sameSite });
  }

  private handleDeleteError(error: unknown, res: Response) {
    const serviceError = error instanceof Error ? error as Error & { code?: string } : null;
    if (serviceError?.code === 'LAST_GESTOR') {
      return res.status(400).json({ success: false, error: serviceError.message });
    }
    if (serviceError?.code === 'SELF_DELETE_ROUTE') {
      return res.status(400).json({ success: false, error: serviceError.message });
    }
    if (serviceError?.code === 'P2025') {
      return res.status(404).json({ success: false, error: 'Usuário não encontrado.' });
    }
    if (serviceError?.code === 'P2034') {
      return res.status(409).json({
        success: false,
        error: 'A exclusão foi alterada por outra operação. Tente novamente.',
      });
    }

    console.error('Error deleting user:', error);
    return res.status(500).json({ success: false, error: 'Erro interno no servidor' });
  }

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

  async getMe(req: Request, res: Response) {
    const actor = this.getAuthenticatedUser(req);
    if (!actor) {
      return res.status(401).json({ success: false, error: 'Sessão inválida.' });
    }

    try {
      const profile = await this.userService.getProfile(actor.id);
      if (!profile) {
        return res.status(404).json({ success: false, error: 'Usuário não encontrado.' });
      }
      return res.json(profile);
    } catch (error) {
      console.error('Error fetching own profile:', error);
      return res.status(500).json({ success: false, error: 'Erro interno no servidor' });
    }
  }

  async deleteMe(req: Request, res: Response) {
    const actor = this.getAuthenticatedUser(req);
    if (!actor) {
      return res.status(401).json({ success: false, error: 'Sessão inválida.' });
    }

    try {
      await this.userService.deleteOwnAccount(actor);
      if (actor.jti) {
        await revokeToken(actor.jti);
      }
      this.clearSessionCookies(res);
      return res.json({ success: true, message: 'Sua conta e seus dados pessoais foram excluídos.' });
    } catch (error) {
      return this.handleDeleteError(error, res);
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
      return res.json({ success: true, message: 'Usuário deletado com sucesso' });
    } catch (error: unknown) {
      return this.handleDeleteError(error, res);
    }
  }
}
