import { Hono } from 'hono';
import { db } from '../db';
import { properties, propertyTypes } from '../db/schema';
import { asc, eq, sql } from 'drizzle-orm';
import { authMiddleware } from '../middleware/auth';
import { JsonGeneratorService } from '../services/json-generator';

const propertyTypesApp = new Hono();

function slugifyType(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

// ─── 1. LIST PROPERTY TYPES ──────────────────────────────────────────────────
propertyTypesApp.get('/', async (c) => {
  try {
    const includeAll = c.req.query('all') === 'true' || c.req.query('include_inactive') === 'true';

    const rows = includeAll
      ? await db
          .select()
          .from(propertyTypes)
          .orderBy(asc(propertyTypes.sortOrder), asc(propertyTypes.id))
      : await db
          .select()
          .from(propertyTypes)
          .where(eq(propertyTypes.isActive, true))
          .orderBy(asc(propertyTypes.sortOrder), asc(propertyTypes.id));

    const counts = await db
      .select({
        propertyType: properties.propertyType,
        count: sql<number>`cast(count(*) as integer)`,
      })
      .from(properties)
      .where(eq(properties.status, 'published'))
      .groupBy(properties.propertyType);

    const countMap = new Map(counts.map((r) => [r.propertyType, r.count]));

    const data = rows.map((row) => ({
      id: row.id,
      slug: row.slug,
      name: row.name,
      description: row.description || '',
      sort_order: row.sortOrder,
      is_active: row.isActive,
      property_count: countMap.get(row.slug) || 0,
      created_at: row.createdAt,
      updated_at: row.updatedAt,
    }));

    return c.json({ success: true, data });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── 2. CREATE PROPERTY TYPE ─────────────────────────────────────────────────
propertyTypesApp.post('/', authMiddleware, async (c) => {
  try {
    const body = await c.req.json();
    const name = String(body.name || '').trim();
    if (!name) {
      return c.json({ success: false, message: 'Nama tipe properti wajib diisi' }, 400);
    }

    const slug = slugifyType(body.slug || name);
    if (!slug) {
      return c.json({ success: false, message: 'Slug tipe properti tidak valid' }, 400);
    }

    const existing = await db
      .select()
      .from(propertyTypes)
      .where(eq(propertyTypes.slug, slug))
      .then((r) => r[0]);

    if (existing) {
      return c.json({ success: false, message: `Slug "${slug}" sudah digunakan` }, 409);
    }

    const [created] = await db
      .insert(propertyTypes)
      .values({
        slug,
        name,
        description: body.description ? String(body.description).trim() : null,
        sortOrder: Number.isFinite(Number(body.sort_order)) ? Number(body.sort_order) : 0,
        isActive: body.is_active !== undefined ? Boolean(body.is_active) : true,
      })
      .returning();

    await JsonGeneratorService.generatePropertyTypesJson();
    await JsonGeneratorService.generateIndexJson();

    return c.json(
      {
        success: true,
        message: 'Tipe properti berhasil ditambahkan',
        data: {
          id: created.id,
          slug: created.slug,
          name: created.name,
          description: created.description || '',
          sort_order: created.sortOrder,
          is_active: created.isActive,
          property_count: 0,
        },
      },
      201
    );
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── 3. UPDATE PROPERTY TYPE ─────────────────────────────────────────────────
propertyTypesApp.put('/:id', authMiddleware, async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0', 10);
    if (!id) {
      return c.json({ success: false, message: 'ID tidak valid' }, 400);
    }

    const existing = await db
      .select()
      .from(propertyTypes)
      .where(eq(propertyTypes.id, id))
      .then((r) => r[0]);

    if (!existing) {
      return c.json({ success: false, message: 'Tipe properti tidak ditemukan' }, 404);
    }

    const body = await c.req.json();
    const nextName = body.name !== undefined ? String(body.name).trim() : existing.name;
    if (!nextName) {
      return c.json({ success: false, message: 'Nama tipe properti wajib diisi' }, 400);
    }

    const nextSlug =
      body.slug !== undefined && String(body.slug).trim()
        ? slugifyType(String(body.slug))
        : existing.slug;

    if (nextSlug !== existing.slug) {
      const conflict = await db
        .select()
        .from(propertyTypes)
        .where(eq(propertyTypes.slug, nextSlug))
        .then((r) => r[0]);
      if (conflict) {
        return c.json({ success: false, message: `Slug "${nextSlug}" sudah digunakan` }, 409);
      }
    }

    const [updated] = await db.transaction(async (tx) => {
      const res = await tx
        .update(propertyTypes)
        .set({
          slug: nextSlug,
          name: nextName,
          description:
            body.description !== undefined
              ? String(body.description).trim() || null
              : existing.description,
          sortOrder:
            body.sort_order !== undefined && Number.isFinite(Number(body.sort_order))
              ? Number(body.sort_order)
              : existing.sortOrder,
          isActive: body.is_active !== undefined ? Boolean(body.is_active) : existing.isActive,
          updatedAt: new Date(),
        })
        .where(eq(propertyTypes.id, id))
        .returning();

      if (nextSlug !== existing.slug) {
        await tx
          .update(properties)
          .set({ propertyType: nextSlug, updatedAt: new Date() })
          .where(eq(properties.propertyType, existing.slug));
      }

      return res;
    });

    await JsonGeneratorService.generatePropertyTypesJson();
    await JsonGeneratorService.generateIndexJson();

    return c.json({
      success: true,
      message: 'Tipe properti berhasil diperbarui',
      data: {
        id: updated.id,
        slug: updated.slug,
        name: updated.name,
        description: updated.description || '',
        sort_order: updated.sortOrder,
        is_active: updated.isActive,
      },
    });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── 4. DELETE PROPERTY TYPE ─────────────────────────────────────────────────
propertyTypesApp.delete('/:id', authMiddleware, async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0', 10);
    const existing = await db
      .select()
      .from(propertyTypes)
      .where(eq(propertyTypes.id, id))
      .then((r) => r[0]);

    if (!existing) {
      return c.json({ success: false, message: 'Tipe properti tidak ditemukan' }, 404);
    }

    const [usedCount] = await db
      .select({ count: sql<number>`cast(count(*) as integer)` })
      .from(properties)
      .where(eq(properties.propertyType, existing.slug));

    if ((usedCount?.count || 0) > 0) {
      return c.json(
        {
          success: false,
          message: `Tipe "${existing.name}" masih dipakai oleh ${usedCount.count} properti. Pindahkan tipe properti tersebut terlebih dahulu.`,
        },
        400
      );
    }

    await db.delete(propertyTypes).where(eq(propertyTypes.id, id));
    await JsonGeneratorService.generatePropertyTypesJson();
    await JsonGeneratorService.generateIndexJson();

    return c.json({ success: true, message: 'Tipe properti berhasil dihapus' });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

export default propertyTypesApp;
