import { Request, Response } from 'express';
import { db } from '../../database/db';
import { generateSalt, hashPasswordWithSalt } from '../../utils/crypto';
import { successResponse, errorResponse } from '../../utils/response';

export class UserController {
  public static async getAll(req: Request, res: Response) {
    const users = Array.from(db.users.values()).map((u) => ({
      id: u.id,
      username: u.username,
      role: u.role,
      active: u.active,
      created_at: u.created_at,
    }));
    return successResponse(res, users);
  }

  public static async getById(req: Request, res: Response) {
    const id = parseInt(req.params.id, 10);
    const user = db.getUserById(id);
    if (!user) return errorResponse(res, 'NOT_FOUND', 404, 'المستخدم غير موجود');
    return successResponse(res, {
      id: user.id,
      username: user.username,
      role: user.role,
      active: user.active,
      created_at: user.created_at,
    });
  }

  private static readonly ALLOWED_ROLES = ['ADMIN', 'ACCOUNTANT', 'TREASURER', 'VIEWER'];

  public static async create(req: Request, res: Response) {
    try {
      const { username, password, role } = req.body;
      if (!username || !password || !role) {
        return errorResponse(res, 'VALIDATION_ERROR', 400, 'برجاء تقديم جميع البيانات المطلوبة');
      }

      const normalizedRole = String(role).toUpperCase();
      if (!UserController.ALLOWED_ROLES.includes(normalizedRole)) {
        return errorResponse(res, 'VALIDATION_ERROR', 400, `صلاحية المستخدم غير صالحة. الصلاحيات المتاحة: ${UserController.ALLOWED_ROLES.join(', ')}`);
      }

      const salt = generateSalt();
      const password_hash = hashPasswordWithSalt(password, salt);

      const user = db.createUser({
        username,
        password_hash,
        salt,
        role: normalizedRole as any,
        active: true,
      });

      return successResponse(
        res,
        { id: user.id, username: user.username, role: user.role, active: user.active },
        'تم إضافة المستخدم بنجاح',
        201
      );
    } catch (error: any) {
      return errorResponse(res, 'CREATE_USER_FAILED', 400, error.message);
    }
  }

  public static async update(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id, 10);
      const { username, password, role, active } = req.body;

      const updateData: any = {};
      if (username !== undefined) updateData.username = username;
      if (role !== undefined) {
        const normalizedRole = String(role).toUpperCase();
        if (!UserController.ALLOWED_ROLES.includes(normalizedRole)) {
          return errorResponse(res, 'VALIDATION_ERROR', 400, `صلاحية المستخدم غير صالحة. الصلاحيات المتاحة: ${UserController.ALLOWED_ROLES.join(', ')}`);
        }
        updateData.role = normalizedRole as any;
      }
      if (active !== undefined) updateData.active = active;

      if (password) {
        const salt = generateSalt();
        updateData.salt = salt;
        updateData.password_hash = hashPasswordWithSalt(password, salt);
      }

      const user = db.updateUser(id, updateData);
      return successResponse(res, {
        id: user.id,
        username: user.username,
        role: user.role,
        active: user.active,
      });
    } catch (error: any) {
      return errorResponse(res, 'UPDATE_USER_FAILED', 400, error.message);
    }
  }

  public static async delete(req: Request, res: Response) {
    const id = parseInt(req.params.id, 10);
    const success = db.deleteUser(id);
    if (!success) return errorResponse(res, 'NOT_FOUND', 404, 'المستخدم غير موجود');
    return successResponse(res, { id }, 'تم حذف المستخدم بنجاح');
  }
}
