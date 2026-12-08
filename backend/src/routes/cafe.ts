import { Hono } from 'hono';
import { db } from '../db';
import { cafeCategories, cafeProducts } from '../db/schema';
import { eq, asc, desc, and } from 'drizzle-orm';
import { JsonGeneratorService } from '../services/json-generator';
import { authMiddleware } from '../middleware/auth';

const cafeApp = new Hono();

// ─── 1. CATEGORIES ──────────────────────────────────────────────────────────

cafeApp.get('/categories', async (c) => {
  try {
    const list = await db
      .select()
      .from(cafeCategories)
      .orderBy(asc(cafeCategories.sortOrder), asc(cafeCategories.name));
    return c.json({ success: true, data: list });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

cafeApp.post('/categories', authMiddleware, async (c) => {
  try {
    const { name, slug, sort_order, is_active } = await c.req.json();

    if (!name) {
      return c.json({ success: false, message: 'Nama kategori wajib diisi' }, 400);
    }

    const categorySlug =
      slug ||
      name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');

    const [item] = await db
      .insert(cafeCategories)
      .values({
        name,
        slug: categorySlug,
        sortOrder: sort_order || 0,
        isActive: is_active !== undefined ? is_active : true,
      })
      .returning();

    JsonGeneratorService.generateCafeJson();

    return c.json({ success: true, message: 'Kategori cafe berhasil dibuat', data: item }, 201);
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

cafeApp.put('/categories/:id', authMiddleware, async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0');
    const { name, slug, sort_order, is_active } = await c.req.json();

    const [updated] = await db
      .update(cafeCategories)
      .set({
        name,
        slug,
        sortOrder: sort_order,
        isActive: is_active,
        updatedAt: new Date(),
      })
      .where(eq(cafeCategories.id, id))
      .returning();

    if (!updated) {
      return c.json({ success: false, message: 'Kategori tidak ditemukan' }, 404);
    }

    JsonGeneratorService.generateCafeJson();

    return c.json({ success: true, message: 'Kategori berhasil diperbarui', data: updated });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

cafeApp.delete('/categories/:id', authMiddleware, async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0');
    const [deleted] = await db.delete(cafeCategories).where(eq(cafeCategories.id, id)).returning();

    if (!deleted) {
      return c.json({ success: false, message: 'Kategori tidak ditemukan' }, 404);
    }

    JsonGeneratorService.generateCafeJson();

    return c.json({ success: true, message: 'Kategori berhasil dihapus' });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── 2. PRODUCTS ────────────────────────────────────────────────────────────

cafeApp.get('/products', async (c) => {
  try {
    const isFeatured = c.req.query('featured');
    const categoryId = c.req.query('category_id');
    const isAvailable = c.req.query('available');

    const conditions = [];
    if (isFeatured !== undefined) {
      conditions.push(eq(cafeProducts.isFeatured, isFeatured === 'true'));
    }
    if (categoryId) {
      conditions.push(eq(cafeProducts.categoryId, parseInt(categoryId)));
    }
    if (isAvailable !== undefined) {
      conditions.push(eq(cafeProducts.isAvailable, isAvailable === 'true'));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const products = await db
      .select({
        id: cafeProducts.id,
        categoryId: cafeProducts.categoryId,
        categoryName: cafeCategories.name,
        categorySlug: cafeCategories.slug,
        name: cafeProducts.name,
        slug: cafeProducts.slug,
        description: cafeProducts.description,
        price: cafeProducts.price,
        discountedPrice: cafeProducts.discountedPrice,
        imageUrl: cafeProducts.imageUrl,
        isFeatured: cafeProducts.isFeatured,
        isAvailable: cafeProducts.isAvailable,
        sortOrder: cafeProducts.sortOrder,
        tags: cafeProducts.tags,
      })
      .from(cafeProducts)
      .leftJoin(cafeCategories, eq(cafeProducts.categoryId, cafeCategories.id))
      .where(whereClause)
      .orderBy(asc(cafeProducts.sortOrder), desc(cafeProducts.isFeatured));

    return c.json({ success: true, data: products });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

cafeApp.get('/products/:idOrSlug', async (c) => {
  try {
    const idOrSlug = c.req.param('idOrSlug') || '';
    const isNumeric = /^\d+$/.test(idOrSlug);

    const product = await db
      .select({
        id: cafeProducts.id,
        categoryId: cafeProducts.categoryId,
        categoryName: cafeCategories.name,
        categorySlug: cafeCategories.slug,
        name: cafeProducts.name,
        slug: cafeProducts.slug,
        description: cafeProducts.description,
        price: cafeProducts.price,
        discountedPrice: cafeProducts.discountedPrice,
        imageUrl: cafeProducts.imageUrl,
        isFeatured: cafeProducts.isFeatured,
        isAvailable: cafeProducts.isAvailable,
        sortOrder: cafeProducts.sortOrder,
        tags: cafeProducts.tags,
      })
      .from(cafeProducts)
      .leftJoin(cafeCategories, eq(cafeProducts.categoryId, cafeCategories.id))
      .where(isNumeric ? eq(cafeProducts.id, parseInt(idOrSlug)) : eq(cafeProducts.slug, idOrSlug))
      .then((r) => r[0]);

    if (!product) {
      return c.json({ success: false, message: 'Produk tidak ditemukan' }, 404);
    }

    return c.json({ success: true, data: product });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

cafeApp.post('/products', authMiddleware, async (c) => {
  try {
    const {
      category_id,
      name,
      slug,
      description,
      price,
      discounted_price,
      image_url,
      is_featured,
      is_available,
      sort_order,
      tags,
    } = await c.req.json();

    if (!name || !price || !category_id) {
      return c.json({ success: false, message: 'Nama, kategori, dan harga wajib diisi' }, 400);
    }

    const productSlug =
      slug ||
      name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');

    const [item] = await db
      .insert(cafeProducts)
      .values({
        categoryId: parseInt(category_id),
        name,
        slug: productSlug,
        description: description || null,
        price: String(price),
        discountedPrice: discounted_price ? String(discounted_price) : null,
        imageUrl: image_url || null,
        isFeatured: !!is_featured,
        isAvailable: is_available !== undefined ? is_available : true,
        sortOrder: sort_order || 0,
        tags: tags || [],
      })
      .returning();

    JsonGeneratorService.generateCafeJson();

    return c.json({ success: true, message: 'Produk cafe berhasil dibuat', data: item }, 201);
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

cafeApp.put('/products/:id', authMiddleware, async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0');
    const body = await c.req.json();

    const [updated] = await db
      .update(cafeProducts)
      .set({
        categoryId: body.category_id ? parseInt(body.category_id) : undefined,
        name: body.name,
        slug: body.slug,
        description: body.description,
        price: body.price ? String(body.price) : undefined,
        discountedPrice: body.discounted_price ? String(body.discounted_price) : null,
        imageUrl: body.image_url,
        isFeatured: body.is_featured,
        isAvailable: body.is_available,
        sortOrder: body.sort_order,
        tags: body.tags,
        updatedAt: new Date(),
      })
      .where(eq(cafeProducts.id, id))
      .returning();

    if (!updated) {
      return c.json({ success: false, message: 'Produk tidak ditemukan' }, 404);
    }

    JsonGeneratorService.generateCafeJson();

    return c.json({ success: true, message: 'Produk berhasil diperbarui', data: updated });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

cafeApp.delete('/products/:id', authMiddleware, async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0');
    const [deleted] = await db.delete(cafeProducts).where(eq(cafeProducts.id, id)).returning();

    if (!deleted) {
      return c.json({ success: false, message: 'Produk tidak ditemukan' }, 404);
    }

    JsonGeneratorService.generateCafeJson();

    return c.json({ success: true, message: 'Produk berhasil dihapus' });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

export default cafeApp;
