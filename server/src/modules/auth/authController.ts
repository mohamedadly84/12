import { Request, Response } from 'express';
import { db } from '../../database/db';
import { verifyPassword } from '../../utils/crypto';
import { signJwt } from '../../utils/jwt';
import { successResponse, errorResponse } from '../../utils/response';

export class AuthController {
  public static async login(req: Request, res: Response) {
    try {
      const { username, password } = req.body;
      if (!username || !password) {
        return errorResponse(res, 'MISSING_CREDENTIALS', 400, 'برجاء تقديم اسم المستخدم وكلمة المرور');
      }

      const user = db.getUserByUsername(username);
      if (!user) {
        return errorResponse(res, 'INVALID_CREDENTIALS', 401, 'اسم المستخدم أو كلمة المرور غير صحيحة');
      }

      if (!user.active) {
        return errorResponse(res, 'USER_DISABLED', 403, 'حساب المستخدم معطل برمجياً');
      }

      const isMatch = verifyPassword(password, user.salt, user.password_hash);
      if (!isMatch) {
        return errorResponse(res, 'INVALID_CREDENTIALS', 401, 'اسم المستخدم أو كلمة المرور غير صحيحة');
      }

      const token = signJwt({
        id: user.id,
        username: user.username,
        role: user.role,
      });

      db.createAuditLog({
        user_id: user.id,
        username: user.username,
        action: 'LOGIN',
        entity: 'auth',
        details: { ip: req.ip },
        ip_address: req.ip,
      });

      return successResponse(
        res,
        {
          token,
          user: {
            id: user.id,
            username: user.username,
            role: user.role,
          },
        },
        'تم تسجيل الدخول بنجاح'
      );
    } catch (error: any) {
      return errorResponse(res, 'LOGIN_ERROR', 500, error.message);
    }
  }

  public static async me(req: any, res: Response) {
    if (!req.user) {
      return errorResponse(res, 'UNAUTHORIZED', 401, 'غير مسجل الدخول');
    }

    const user = db.getUserById(req.user.id);
    if (!user) {
      return errorResponse(res, 'USER_NOT_FOUND', 401, 'المستخدم غير موجود');
    }

    return successResponse(res, {
      id: user.id,
      username: user.username,
      role: user.role,
      active: user.active,
      created_at: user.created_at,
    });
  }
}
