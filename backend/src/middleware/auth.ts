import { Context, Next } from 'hono';
import { verify } from 'hono/jwt';

const JWT_SECRET = process.env.JWT_SECRET || 'mamangaldi_super_secret_jwt_key_change_in_production';

export async function authMiddleware(c: Context, next: Next) {
  const authHeader = c.req.header('Authorization');

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return c.json({ success: false, message: 'Unauthorized: Bearer token is missing' }, 401);
  }

  const token = authHeader.split(' ')[1];

  try {
    const payload = await verify(token, JWT_SECRET, 'HS256');
    c.set('jwtPayload', payload);
    await next();
  } catch (err) {
    return c.json({ success: false, message: 'Unauthorized: Invalid or expired token' }, 401);
  }
}
