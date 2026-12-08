import { Hono } from 'hono';
import { db } from '../../db';
import { propertyPricing } from '../../db/schema';
import { eq } from 'drizzle-orm';
import { authMiddleware } from '../../middleware/auth';
import { JsonGeneratorService } from '../../services/json-generator';
import { resolveProperty } from './helpers';

export const pricingApp = new Hono();

// ─── 1. GET VILLA PRICING ────────────────────────────────────────────────────
pricingApp.get('/:idOrSlug/pricing', async (c) => {
  try {
    const prop = await resolveProperty(c.req.param('idOrSlug'));
    if (!prop) {
      return c.json({ success: false, message: 'Villa tidak ditemukan' }, 404);
    }

    const pricing = await db
      .select()
      .from(propertyPricing)
      .where(eq(propertyPricing.propertyId, prop.id))
      .then((r) => r[0]);

    const weekday = Number(pricing?.priceWeekday || 0);
    const friday = Number(pricing?.priceFriday || 0);
    const weekend = Number(pricing?.priceWeekend || 0);
    const discounts = (pricing as any)?.discounts || [];
  const pricingRules = (pricing as any)?.pricingRules || [];

    return c.json({
      success: true,
      data: {
        property_id: prop.id,
        price_weekday: weekday,
        price_friday: friday,
        price_weekend: weekend,
        harga_minggu_kamis: weekday,
        harga_jumat: friday,
        harga_sabtu: weekend,
        diskon: discounts,
        discounts: discounts,
        pricing_rules: pricingRules,
        pricing: { weekday, friday, weekend, discounts, pricing_rules: pricingRules },
        public_base_price: {
          price_weekday: weekday,
          price_friday: friday,
          price_weekend: weekend,
        },
      },
    });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── 2. UPDATE VILLA PRICING ────────────────────────────────────────────────
pricingApp.put('/:idOrSlug/pricing', authMiddleware, async (c) => {
  try {
    const prop = await resolveProperty(c.req.param('idOrSlug'));
    if (!prop) {
      return c.json({ success: false, message: 'Villa tidak ditemukan' }, 404);
    }

    const body = await c.req.json();
    const weekday = body.price_weekday ?? body.weekday ?? body.harga_minggu_kamis;
    const friday = body.price_friday ?? body.friday ?? body.harga_jumat;
    const weekend = body.price_weekend ?? body.weekend ?? body.harga_sabtu;
    const discounts = body.discounts !== undefined ? body.discounts : body.diskon;
    const pricingRules = body.pricing_rules !== undefined ? body.pricing_rules : body.pricingRules;
    const existingPricing = await db
      .select()
      .from(propertyPricing)
      .where(eq(propertyPricing.propertyId, prop.id))
      .then((r) => r[0]);

    if (existingPricing) {
      await db
        .update(propertyPricing)
        .set({
          priceWeekday: weekday !== undefined ? String(weekday) : existingPricing.priceWeekday,
          priceFriday: friday !== undefined ? String(friday) : existingPricing.priceFriday,
          priceWeekend: weekend !== undefined ? String(weekend) : existingPricing.priceWeekend,
          ...(discounts !== undefined ? { discounts } : {}),
          ...(pricingRules !== undefined ? { pricingRules } : {}),
          updatedAt: new Date(),
        })
        .where(eq(propertyPricing.propertyId, prop.id));
    } else {
      await db.insert(propertyPricing).values({
        propertyId: prop.id,
        priceWeekday: String(weekday || 0),
        priceFriday: String(friday || 0),
        priceWeekend: String(weekend || 0),
        discounts: discounts || [],
        pricingRules: pricingRules || [],
      });
    }

    // Regenerate static JSON
    await JsonGeneratorService.generateIndexJson();
    await JsonGeneratorService.generateVillaDetailJson(prop.id);

    const updatedPricing = await db
      .select()
      .from(propertyPricing)
      .where(eq(propertyPricing.propertyId, prop.id))
      .then((r) => r[0]);

    const resWeekday = Number(updatedPricing?.priceWeekday || 0);
    const resFriday = Number(updatedPricing?.priceFriday || 0);
    const resWeekend = Number(updatedPricing?.priceWeekend || 0);

    return c.json({
      success: true,
      message: 'Harga villa berhasil diperbarui',
      data: {
        property_id: prop.id,
        price_weekday: resWeekday,
        price_friday: resFriday,
        price_weekend: resWeekend,
        harga_minggu_kamis: resWeekday,
        harga_jumat: resFriday,
        harga_sabtu: resWeekend,
        discounts: (updatedPricing as any)?.discounts || [],
        diskon: (updatedPricing as any)?.discounts || [],
        pricing_rules: (updatedPricing as any)?.pricingRules || [],
        pricing: { weekday: resWeekday, friday: resFriday, weekend: resWeekend, discounts: (updatedPricing as any)?.discounts || [], pricing_rules: (updatedPricing as any)?.pricingRules || [] },
        public_base_price: {
          price_weekday: resWeekday,
          price_friday: resFriday,
          price_weekend: resWeekend,
        },
      },
    });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});
