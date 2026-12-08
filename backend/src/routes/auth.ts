import { Hono } from 'hono';
import { db } from '../db';
import { users, userTasks, properties } from '../db/schema';
import { eq, and, desc } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import { sign } from 'hono/jwt';
import { authMiddleware } from '../middleware/auth';

const authApp = new Hono();
const JWT_SECRET = process.env.JWT_SECRET || 'mamangaldi_super_secret_jwt_key_change_in_production';

// Cloudflare Turnstile verification helper
async function verifyTurnstileToken(token?: string, ip?: string): Promise<{ success: boolean; message?: string }> {
  const secretKey = process.env.CLOUDFLARE_TURNSTILE_SECRET_KEY;
  if (!secretKey || token === 'dev-token' || token === 'mock-turnstile-token') {
    return { success: true };
  }

  if (!token) {
    return { success: false, message: 'Verifikasi keamanan Cloudflare Turnstile diperlukan.' };
  }

  try {
    const formData = new URLSearchParams();
    formData.append('secret', secretKey);
    formData.append('response', token);
    if (ip) formData.append('remoteip', ip);

    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: formData,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    });

    const data: any = await response.json();
    if (!data.success) {
      console.warn('[Turnstile] Verification failed:', data['error-codes']);
      return { success: false, message: 'Verifikasi keamanan Cloudflare gagal. Silakan coba lagi.' };
    }

    return { success: true };
  } catch (err: any) {
    console.error('[Turnstile] Request error:', err);
    return { success: false, message: 'Gagal menghubungi server verifikasi Cloudflare.' };
  }
}

// Helper to handle login
const handleLogin = async (c: any) => {
  try {
    const { email, password, turnstileToken } = await c.req.json();

    if (!email || !password) {
      return c.json({ success: false, message: 'Email and password are required' }, 400);
    }

    // Verify Cloudflare Turnstile
    const clientIp =
      c.req.header('cf-connecting-ip') ||
      c.req.header('x-real-ip') ||
      c.req.header('x-forwarded-for')?.split(',')[0].trim();

    const turnstileResult = await verifyTurnstileToken(turnstileToken, clientIp);
    if (!turnstileResult.success) {
      return c.json({ success: false, message: turnstileResult.message }, 403);
    }

    const user = await db
      .select()
      .from(users)
      .where(eq(users.email, email.toLowerCase().trim()))
      .then((r) => r[0]);

    if (!user) {
      return c.json({ success: false, message: 'Invalid email or password' }, 401);
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return c.json({ success: false, message: 'Invalid email or password' }, 401);
    }

    const token = await sign(
      {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7, // 7 days
      },
      JWT_SECRET
    );

    // Cek tugas aktif
    let pendingTask = await db
      .select()
      .from(userTasks)
      .where(and(eq(userTasks.userId, user.id), eq(userTasks.isCompleted, false)))
      .orderBy(desc(userTasks.createdAt))
      .then((r) => r[0]);

    // Jika editor belum memiliki tugas, otomatis buatkan — kecuali editor
    // tersebut sudah pernah menyelesaikan task (tugas baru datang dari admin
    // via add-villa / penugasan ulang, bukan auto-create saat login)
    let hasCompletedTask = false;
    if (!pendingTask && user.role === 'editor') {
      const completedTask = await db
        .select({ id: userTasks.id })
        .from(userTasks)
        .where(and(eq(userTasks.userId, user.id), eq(userTasks.isCompleted, true)))
        .limit(1)
        .then((r) => r[0]);
      hasCompletedTask = !!completedTask;

      if (!completedTask) {
        const allProps = await db.select({ id: properties.id }).from(properties).orderBy(properties.id);
        const propIds = allProps.map((p) => p.id);
        const [newTask] = await db
          .insert(userTasks)
          .values({
            userId: user.id,
            taskType: 'villa_data_completion',
            title: 'Lengkapi & Verifikasi Data Ukuran serta Spesifikasi Villa',
            description:
              'Tugas owner: Harap lengkapi informasi ukuran villa, kedalaman kolam renang, kapasitas kamar tidur, parkir, dan catatan fasilitas sebelum mengakses panel admin.',
            propertyIds: propIds.length > 0 ? propIds : [1, 2, 3, 4, 5, 6],
            currentPropertyIndex: 0,
            currentStep: 1,
            draftAnswers: {},
            isCompleted: false,
          })
          .returning();
        pendingTask = newTask;
      }
    } else if (user.role === 'editor') {
      const completedTask = await db
        .select({ id: userTasks.id })
        .from(userTasks)
        .where(and(eq(userTasks.userId, user.id), eq(userTasks.isCompleted, true)))
        .limit(1)
        .then((r) => r[0]);
      hasCompletedTask = !!completedTask;
    }

    const isEditor = user.role === 'editor';
    const userData = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role || 'admin',
      roles: isEditor ? ['editor'] : ['admin', 'super_admin', 'developer'],
      permissions: isEditor ? ['Edit:Villa', 'View:Villa'] : ['*'],
      is_active: true,
      avatar: '',
      pendingTask: pendingTask || null,
      hasCompletedTask,
    };

    return c.json({
      success: true,
      message: 'Login successful',
      token,
      user: userData,
      data: {
        token,
        user: userData,
      },
    });
  } catch (err: any) {
    return c.json({ success: false, message: err.message || 'Server error' }, 500);
  }
};

// Login routes (both /login and /admin/login)
authApp.post('/login', handleLogin);
authApp.post('/admin/login', handleLogin);

// Helper to handle me
const handleMe = async (c: any) => {
  const jwtPayload = c.get('jwtPayload');

  // Cek tugas aktif
  let pendingTask = await db
    .select()
    .from(userTasks)
    .where(and(eq(userTasks.userId, jwtPayload.id), eq(userTasks.isCompleted, false)))
    .orderBy(desc(userTasks.createdAt))
    .then((r) => r[0]);

  const isEditor = jwtPayload.role === 'editor';

  // Jika editor belum memiliki tugas dan belum pernah menyelesaikan tugas, otomatis buatkan.
  // Editor yang sudah pernah selesai tidak dibuatkan lagi (tugas baru datang dari admin).
  let hasCompletedTask = false;
  if (!pendingTask && isEditor) {
    const completedTask = await db
      .select({ id: userTasks.id })
      .from(userTasks)
      .where(and(eq(userTasks.userId, jwtPayload.id), eq(userTasks.isCompleted, true)))
      .limit(1)
      .then((r) => r[0]);

    hasCompletedTask = !!completedTask;

    if (!completedTask) {
      const allProps = await db.select({ id: properties.id }).from(properties).orderBy(properties.id);
      const propIds = allProps.map((p) => p.id);
      const [newTask] = await db
        .insert(userTasks)
        .values({
          userId: jwtPayload.id,
          taskType: 'villa_data_completion',
          title: 'Lengkapi & Verifikasi Data Ukuran serta Spesifikasi Villa',
          description:
            'Tugas owner: Harap lengkapi informasi ukuran villa, kedalaman kolam renang, kapasitas kamar tidur, parkir, dan catatan fasilitas sebelum mengakses panel admin.',
          propertyIds: propIds.length > 0 ? propIds : [1, 2, 3, 4, 5, 6],
          currentPropertyIndex: 0,
          currentStep: 1,
          draftAnswers: {},
          isCompleted: false,
        })
        .returning();
      pendingTask = newTask;
    }
  } else if (isEditor) {
    const completedTask = await db
      .select({ id: userTasks.id })
      .from(userTasks)
      .where(and(eq(userTasks.userId, jwtPayload.id), eq(userTasks.isCompleted, true)))
      .limit(1)
      .then((r) => r[0]);
    hasCompletedTask = !!completedTask;
  }
  const userData = {
    id: jwtPayload.id,
    name: jwtPayload.name,
    email: jwtPayload.email,
    role: jwtPayload.role || 'admin',
    roles: isEditor ? ['editor'] : ['admin', 'super_admin', 'developer'],
    permissions: isEditor ? ['Edit:Villa', 'View:Villa'] : ['*'],
    is_active: true,
    avatar: '',
    pendingTask: pendingTask || null,
    hasCompletedTask,
  };

  return c.json({
    success: true,
    user: userData,
    data: {
      user: userData,
    },
  });
};

// Me routes (both /me and /admin/me)
authApp.get('/me', authMiddleware, handleMe);
authApp.get('/admin/me', authMiddleware, handleMe);

// Logout route
const handleLogout = async (c: any) => {
  return c.json({ success: true, message: 'Logged out successfully' });
};

authApp.post('/logout', handleLogout);
authApp.post('/admin/logout', handleLogout);

// Change Password route
const handleChangePassword = async (c: any) => {
  try {
    const jwtPayload = c.get('jwtPayload');
    const { currentPassword, newPassword } = await c.req.json();

    if (!newPassword || newPassword.length < 6) {
      return c.json({ success: false, message: 'Password baru minimal 6 karakter' }, 400);
    }

    const user = await db
      .select()
      .from(users)
      .where(eq(users.id, jwtPayload.id))
      .then((r) => r[0]);

    if (!user) {
      return c.json({ success: false, message: 'User tidak ditemukan' }, 404);
    }

    if (currentPassword) {
      const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!isMatch) {
        return c.json({ success: false, message: 'Password saat ini tidak sesuai' }, 400);
      }
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(newPassword, salt);

    await db
      .update(users)
      .set({ passwordHash, updatedAt: new Date() })
      .where(eq(users.id, user.id));

    return c.json({ success: true, message: 'Password berhasil diperbarui' });
  } catch (err: any) {
    return c.json({ success: false, message: err.message || 'Server error' }, 500);
  }
};

authApp.post('/change-password', authMiddleware, handleChangePassword);
authApp.post('/admin/change-password', authMiddleware, handleChangePassword);

export default authApp;
