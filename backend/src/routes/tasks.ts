import { Hono } from 'hono';
import { db } from '../db';
import {
  users,
  userTasks,
  properties,
  propertySpecs,
  propertyCapacity,
  propertyLocations,
  propertyMarketing,
  propertyDetails,
  propertyRooms,
  propertyBeds,
} from '../db/schema';
import { eq, and, desc, inArray } from 'drizzle-orm';
import { authMiddleware } from '../middleware/auth';
import { JsonGeneratorService } from '../services/json-generator';

export const tasksApp = new Hono();

// Helper untuk memetakan nama label kasur dari kuesioner ke enum tipe database dan ukuran
function parseBedInfo(bedStr: string): { bedType: string; size: string } {
  if (bedStr.includes('King')) {
    return { bedType: 'king', size: '180x200 cm' };
  }
  if (bedStr.includes('Queen')) {
    return { bedType: 'queen', size: '160x200 cm' };
  }
  if (bedStr.includes('Bunk')) {
    return { bedType: 'bunk', size: 'Kasur Tingkat' };
  }
  if (bedStr.includes('Sofa')) {
    return { bedType: 'sofa', size: 'Sofa Bed' };
  }
  if (bedStr.includes('Single')) {
    return { bedType: 'single', size: '90x200 cm' };
  }
  return { bedType: 'single', size: bedStr };
}

function formatBedLabel(bedType: string, size?: string | null): string {
  if (bedType === 'king') return 'King Bed (180x200 cm)';
  if (bedType === 'queen') return 'Queen Bed (160x200 cm)';
  if (bedType === 'bunk') return 'Bunk Bed / Kasur Tingkat';
  if (bedType === 'sofa') return 'Sofa Bed';
  if (bedType === 'single') return 'Single Bed (90x200 cm)';
  return size || bedType;
}

// Semua rute tasks memerlukan autentikasi
tasksApp.use('*', authMiddleware);

/**
 * 1. Ambil tugas aktif user saat ini
 */
tasksApp.get('/my-task', async (c) => {
  try {
    const payload = c.get('jwtPayload') as any;
    if (!payload || !payload.id) {
      return c.json({ success: false, message: 'Unauthorized' }, 401);
    }

    // Cari tugas aktif terbaru yang belum selesai atau yang baru dibuat
    let task = await db
      .select()
      .from(userTasks)
      .where(and(eq(userTasks.userId, payload.id), eq(userTasks.isCompleted, false)))
      .orderBy(desc(userTasks.createdAt))
      .then((r) => r[0]);

    // Jika user adalah editor dan belum punya tugas aktif, buatkan otomatis untuk ke-6 villa.
    // Editor yang sudah pernah menyelesaikan task tidak dibuatkan lagi agar tidak
    // terkunci ulang — tugas berikutnya datang dari admin (add-villa / penugasan ulang).
    if (!task && payload.role === 'editor') {
      const completedTask = await db
        .select({ id: userTasks.id })
        .from(userTasks)
        .where(and(eq(userTasks.userId, payload.id), eq(userTasks.isCompleted, true)))
        .limit(1)
        .then((r) => r[0]);

      if (!completedTask) {
        const allProps = await db.select({ id: properties.id }).from(properties).orderBy(properties.id);
        const propIds = allProps.map((p) => p.id);

        const [newTask] = await db
          .insert(userTasks)
          .values({
            userId: payload.id,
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

        task = newTask;
      }
    }

    if (!task) {
      return c.json({
        success: true,
        hasTask: false,
        task: null,
        villas: [],
      });
    }

    // Ambil data villa-villa yang ditugaskan
    const propIds = task.propertyIds as number[];
    const propertyList = await db
      .select()
      .from(properties)
      .where(inArray(properties.id, propIds))
      .orderBy(properties.id);

    const specsList = await db.select().from(propertySpecs).where(inArray(propertySpecs.propertyId, propIds));
    const capList = await db.select().from(propertyCapacity).where(inArray(propertyCapacity.propertyId, propIds));
    const locList = await db.select().from(propertyLocations).where(inArray(propertyLocations.propertyId, propIds));
    const mktList = await db.select().from(propertyMarketing).where(inArray(propertyMarketing.propertyId, propIds));
    const detList = await db.select().from(propertyDetails).where(inArray(propertyDetails.propertyId, propIds));
    const roomList = await db.select().from(propertyRooms).where(inArray(propertyRooms.propertyId, propIds)).orderBy(propertyRooms.id);

    const roomIds = roomList.map((r) => r.id);
    const bedList =
      roomIds.length > 0
        ? await db.select().from(propertyBeds).where(inArray(propertyBeds.propertyRoomId, roomIds))
        : [];

    const bedsByRoom = new Map<number, any[]>();
    for (const b of bedList) {
      const arr = bedsByRoom.get(b.propertyRoomId) || [];
      arr.push({
        id: b.id,
        bedType: b.bedType,
        quantity: b.quantity,
        size: b.size,
        label: formatBedLabel(b.bedType, b.size),
      });
      bedsByRoom.set(b.propertyRoomId, arr);
    }

    const roomsByProp = new Map<number, any[]>();
    for (const r of roomList) {
      const arr = roomsByProp.get(r.propertyId) || [];
      arr.push({
        id: r.id,
        name: r.name,
        floor: r.floor,
        capacity: r.capacity,
        bathroomType: r.bathroomType,
        notes: r.notes,
        beds: bedsByRoom.get(r.id) || [],
      });
      roomsByProp.set(r.propertyId, arr);
    }

    const specsMap = new Map(specsList.map((s) => [s.propertyId, s]));
    const capMap = new Map(capList.map((cp) => [cp.propertyId, cp]));
    const locMap = new Map(locList.map((l) => [l.propertyId, l]));
    const mktMap = new Map(mktList.map((m) => [m.propertyId, m]));
    const detMap = new Map(detList.map((d) => [d.propertyId, d]));

    const villas = propertyList.map((p) => {
      const s = specsMap.get(p.id);
      const cp = capMap.get(p.id);
      const l = locMap.get(p.id);
      const m = mktMap.get(p.id);
      const d = detMap.get(p.id);
      const rooms = roomsByProp.get(p.id) || [];

      return {
        id: p.id,
        name: p.name,
        slug: p.slug,
        specs: {
          totalArea: s?.totalArea ? Number(s.totalArea) : null,
          buildingCount: s?.buildingCount ?? 1,
          floorCount: s?.floorCount ?? 1,
          bedroomCount: s?.bedroomCount ?? 1,
          bathroomCount: s?.bathroomCount ?? 1,
          poolType: s?.poolType || 'none',
          poolLength: s?.poolLength ? Number(s.poolLength) : null,
          poolWidth: s?.poolWidth ? Number(s.poolWidth) : null,
          poolDepthShallow: s?.poolDepthShallow ?? null,
          poolDepthDeep: s?.poolDepthDeep ?? null,
          poolRules: s?.poolRules || '',
          floatiesIncluded: Boolean(s?.floatiesIncluded),
          floatiesIsFree: s?.floatiesIsFree ?? true,
          floatiesFee: s?.floatiesFee ? Number(s.floatiesFee) : 0,
        },
        capacity: {
          maxGuests: cp?.maxGuests ?? 2,
          recommendedGuests: cp?.recommendedGuests ?? 2,
          defaultCapacity: cp?.defaultCapacity ?? 2,
          extraBedCapacity: cp?.extraBedCapacity ?? 0,
          extraBedFee: cp?.extraBedFee ? Number(cp.extraBedFee) : 0,
        },
        location: {
          viewType: l?.viewType || '',
          parkingCars: l?.parkingCars ?? 0,
          parkingMotorcycles: l?.parkingMotorcycles ?? 0,
          parking: l?.parking || '',
        },
        marketing: {
          pros: m?.pros || [],
          cons: m?.cons || [],
        },
        details: {
          additionalNotes: d?.additionalNotes || '',
        },
        rooms,
      };
    });

    return c.json({
      success: true,
      hasTask: true,
      task,
      villas,
    });
  } catch (err: any) {
    console.error('Error in /my-task:', err);
    return c.json({ success: false, message: err.message }, 500);
  }
});

/**
 * 2. Simpan Draft Progres Kuesioner (Auto-Save)
 * Memastikan user tidak mengulang dari awal saat refresh / koneksi putus
 */
tasksApp.post('/save-draft', async (c) => {
  try {
    const payload = c.get('jwtPayload') as any;
    const body = await c.req.json();
    const { taskId, currentPropertyIndex, currentStep, draftAnswers } = body;

    if (!taskId) {
      return c.json({ success: false, message: 'taskId wajib diisi' }, 400);
    }

    await db
      .update(userTasks)
      .set({
        currentPropertyIndex: typeof currentPropertyIndex === 'number' ? currentPropertyIndex : 0,
        currentStep: typeof currentStep === 'number' ? currentStep : 1,
        draftAnswers: draftAnswers || {},
        updatedAt: new Date(),
      })
      .where(and(eq(userTasks.id, taskId), eq(userTasks.userId, payload.id)));

    return c.json({
      success: true,
      message: 'Draft berhasil disimpan secara otomatis',
    });
  } catch (err: any) {
    console.error('Error in /save-draft:', err);
    return c.json({ success: false, message: err.message }, 500);
  }
});

/**
 * 3. Submit Jawaban Spesifikasi Villa & Update Database
 */
tasksApp.post('/submit-villa', async (c) => {
  try {
    const body = await c.req.json();
    const propertyId = parseInt(body.propertyId, 10);

    if (!propertyId) {
      return c.json({ success: false, message: 'propertyId tidak valid' }, 400);
    }

    const {
      // Step 1: Bangunan & Ukuran
      totalArea,
      buildingCount,
      floorCount,
      viewType,

      // Step 2: Kapasitas
      maxGuests,
      recommendedGuests,
      defaultCapacity,

      // Step 3: Kamar & Extrabed
      bedroomCount,
      hasFloor1Rooms,
      floor1RoomCount,
      roomFloors,
      roomBeds,
      bedSizes,
      extraBedIsFree,
      extraBedFee,
      maxExtraBed,

      // Step 4: Kolam & Floaties
      hasPool,
      poolType,
      poolDepthShallow,
      poolDepthDeep,
      poolLength,
      poolWidth,
      hasFloaties,
      floatiesIsFree,
      floatiesFee,
      poolRules,

      // Step 5: Parkir
      parkingCars,
      parkingMotorcycles,
      parkingNotes,

      // Step 6: Kelebihan & Kekurangan
      pros,
      cons,

      // Step 7: Catatan Tambahan
      additionalNotes,
    } = body;

    // 1. Update/Insert propertySpecs
    const resolvedPoolType = hasPool ? (poolType || 'private') : 'none';
    // Tanpa kolam → dimensi & floaties dikosongkan agar tidak kontradiksi di halaman web
    const resolvedPoolLength = hasPool && poolLength ? String(poolLength) : null;
    const resolvedPoolWidth = hasPool && poolWidth ? String(poolWidth) : null;
    const resolvedPoolDepthShallow = hasPool && poolDepthShallow ? Number(poolDepthShallow) : null;
    const resolvedPoolDepthDeep = hasPool && poolDepthDeep ? Number(poolDepthDeep) : null;
    const resolvedPoolRules = hasPool ? (poolRules || null) : null;
    const resolvedFloatiesIncluded = hasPool ? Boolean(hasFloaties) : false;
    const resolvedFloatiesFee = hasPool ? (floatiesFee ? String(floatiesFee) : '0') : '0';
    await db
      .insert(propertySpecs)
      .values({
        propertyId,
        totalArea: totalArea ? String(totalArea) : null,
        buildingCount: buildingCount ? Number(buildingCount) : 1,
        floorCount: floorCount ? Number(floorCount) : 1,
        bedroomCount: bedroomCount ? Number(bedroomCount) : 1,
        poolType: resolvedPoolType,
        poolLength: resolvedPoolLength,
        poolWidth: resolvedPoolWidth,
        poolDepthShallow: resolvedPoolDepthShallow,
        poolDepthDeep: resolvedPoolDepthDeep,
        poolRules: resolvedPoolRules,
        floatiesIncluded: resolvedFloatiesIncluded,
        floatiesIsFree: floatiesIsFree ?? true,
        floatiesFee: resolvedFloatiesFee,
      })
      .onConflictDoUpdate({
        target: propertySpecs.propertyId,
        set: {
          totalArea: totalArea ? String(totalArea) : null,
          buildingCount: buildingCount ? Number(buildingCount) : 1,
          floorCount: floorCount ? Number(floorCount) : 1,
          bedroomCount: bedroomCount ? Number(bedroomCount) : 1,
          poolType: resolvedPoolType,
          poolLength: resolvedPoolLength,
          poolWidth: resolvedPoolWidth,
          poolDepthShallow: resolvedPoolDepthShallow,
          poolDepthDeep: resolvedPoolDepthDeep,
          poolRules: resolvedPoolRules,
          floatiesIncluded: resolvedFloatiesIncluded,
          floatiesIsFree: floatiesIsFree ?? true,
          floatiesFee: resolvedFloatiesFee,
          updatedAt: new Date(),
        },
      });

    // 2. Update/Insert propertyCapacity
    const resolvedExtraFee = extraBedIsFree ? '0' : String(extraBedFee || 0);
    await db
      .insert(propertyCapacity)
      .values({
        propertyId,
        maxGuests: maxGuests ? Number(maxGuests) : 2,
        recommendedGuests: recommendedGuests ? Number(recommendedGuests) : 2,
        defaultCapacity: defaultCapacity ? Number(defaultCapacity) : 2,
        extraBedCapacity: maxExtraBed ? Number(maxExtraBed) : 0,
        extraBedFee: resolvedExtraFee,
      })
      .onConflictDoUpdate({
        target: propertyCapacity.propertyId,
        set: {
          maxGuests: maxGuests ? Number(maxGuests) : 2,
          recommendedGuests: recommendedGuests ? Number(recommendedGuests) : 2,
          defaultCapacity: defaultCapacity ? Number(defaultCapacity) : 2,
          extraBedCapacity: maxExtraBed ? Number(maxExtraBed) : 0,
          extraBedFee: resolvedExtraFee,
          updatedAt: new Date(),
        },
      });

    // 3. Update/Insert propertyLocations
    await db
      .insert(propertyLocations)
      .values({
        propertyId,
        viewType: viewType || null,
        parkingCars: parkingCars ? Number(parkingCars) : 0,
        parkingMotorcycles: parkingMotorcycles ? Number(parkingMotorcycles) : 0,
        parking: parkingNotes || null,
      })
      .onConflictDoUpdate({
        target: propertyLocations.propertyId,
        set: {
          viewType: viewType || null,
          parkingCars: parkingCars ? Number(parkingCars) : 0,
          parkingMotorcycles: parkingMotorcycles ? Number(parkingMotorcycles) : 0,
          parking: parkingNotes || null,
          updatedAt: new Date(),
        },
      });

    // 4. Update/Insert propertyMarketing
    const cleanPros = Array.isArray(pros) ? pros.filter(Boolean) : [];
    const cleanCons = Array.isArray(cons) ? cons.filter(Boolean) : [];
    await db
      .insert(propertyMarketing)
      .values({
        propertyId,
        pros: cleanPros,
        cons: cleanCons,
      })
      .onConflictDoUpdate({
        target: propertyMarketing.propertyId,
        set: {
          pros: cleanPros,
          cons: cleanCons,
          updatedAt: new Date(),
        },
      });

    // 5. Update/Insert propertyDetails
    await db
      .insert(propertyDetails)
      .values({
        propertyId,
        additionalNotes: additionalNotes || null,
      })
      .onConflictDoUpdate({
        target: propertyDetails.propertyId,
        set: {
          additionalNotes: additionalNotes || null,
          updatedAt: new Date(),
        },
      });

    // 6. Sinkronisasi propertyRooms & propertyBeds dari Kuesioner Kamar Tidur
    const parsedBedCount = Math.max(1, Number(bedroomCount) || 1);
    
    // Hapus data kamar dan kasur lama untuk villa ini
    const oldRooms = await db
      .select({ id: propertyRooms.id })
      .from(propertyRooms)
      .where(eq(propertyRooms.propertyId, propertyId));
    const oldRoomIds = oldRooms.map((r) => r.id);

    if (oldRoomIds.length > 0) {
      await db.delete(propertyBeds).where(inArray(propertyBeds.propertyRoomId, oldRoomIds));
      await db.delete(propertyRooms).where(eq(propertyRooms.propertyId, propertyId));
    }

    // Insert kamar dan kasur baru sesuai konfigurasi kuesioner
    for (let i = 1; i <= parsedBedCount; i++) {
      const assignedFloor = roomFloors && roomFloors[i] ? Number(roomFloors[i]) : (floorCount === 1 ? 1 : (i <= (floor1RoomCount ?? 1) ? 1 : 2));
      const [newRoom] = await db
        .insert(propertyRooms)
        .values({
          propertyId,
          name: `Kamar ${i}`,
          floor: assignedFloor,
          capacity: 2,
        })
        .returning();

      const bedsForThisRoom = (roomBeds && roomBeds[i] && Array.isArray(roomBeds[i]) && roomBeds[i].length > 0)
        ? roomBeds[i]
        : (i === 1 ? ['King Bed (180x200 cm)'] : ['Single Bed (90x200 cm)']);

      for (const bedName of bedsForThisRoom) {
        const { bedType, size } = parseBedInfo(bedName);
        await db.insert(propertyBeds).values({
          propertyRoomId: newRoom.id,
          bedType,
          quantity: 1,
          size,
        });
      }
    }

    // 7. Regenerate Static JSON & Cache Revalidation
    await JsonGeneratorService.generateIndexJson();
    await JsonGeneratorService.generateVillaDetailJson(propertyId);
    await JsonGeneratorService.triggerNextjsRevalidation('all', undefined, { force: true });

    return c.json({
      success: true,
      message: `Data spesifikasi untuk villa berhasil disimpan dan dipublikasikan.`,
    });
  } catch (err: any) {
    console.error('Error in /submit-villa:', err);
    return c.json({ success: false, message: err.message }, 500);
  }
});

/**
 * 4. Tandai Seluruh Tugas Selesai (Membuka Layar Admin)
 */
tasksApp.post('/:id/complete', async (c) => {
  try {
    const payload = c.get('jwtPayload') as any;
    const taskId = parseInt(c.req.param('id'), 10);

    if (!taskId) {
      return c.json({ success: false, message: 'ID tugas tidak valid' }, 400);
    }

    await db
      .update(userTasks)
      .set({
        isCompleted: true,
        completedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(and(eq(userTasks.id, taskId), eq(userTasks.userId, payload.id)));

    return c.json({
      success: true,
      message: 'Selamat! Seluruh tugas telah selesai dan akses panel admin telah terbuka.',
    });
  } catch (err: any) {
    console.error('Error completing task:', err);
    return c.json({ success: false, message: err.message }, 500);
  }
});

/**
 * 6. Admin: ringkasan semua task editor + progres per villa (monitoring)
 * Hanya untuk non-editor (admin). Editor tetap lewat /my-task.
 */
tasksApp.get('/admin-overview', async (c) => {
  try {
    const payload = c.get('jwtPayload') as any;
    if (!payload || payload.role === 'editor') {
      return c.json({ success: false, message: 'Hanya admin yang dapat melihat ringkasan task' }, 403);
    }

    const editors = await db
      .select({ id: users.id, name: users.name, email: users.email })
      .from(users)
      .where(eq(users.role, 'editor'))
      .orderBy(users.id);

    const editorIds = editors.map((e) => e.id);
    const allTasks =
      editorIds.length > 0
        ? await db
            .select()
            .from(userTasks)
            .where(inArray(userTasks.userId, editorIds))
            .orderBy(desc(userTasks.createdAt))
        : [];

    const tasksByUser = new Map<number, typeof allTasks>();
    for (const t of allTasks) {
      const arr = tasksByUser.get(t.userId) || [];
      arr.push(t);
      tasksByUser.set(t.userId, arr);
    }

    const allProps = await db
      .select({ id: properties.id, name: properties.name, slug: properties.slug, status: properties.status })
      .from(properties)
      .orderBy(properties.id);
    const propMap = new Map(allProps.map((p) => [p.id, p]));

    const result = editors.map((e) => {
      const userTasksList = tasksByUser.get(e.id) || [];
      const activeTask = userTasksList.find((t) => !t.isCompleted) || null;
      const completedCount = userTasksList.filter((t) => t.isCompleted).length;

      let taskView = null;
      if (activeTask) {
        const propIds = (activeTask.propertyIds as number[]) || [];
        const drafts = (activeTask.draftAnswers as Record<string, any>) || {};
        const villas = propIds.map((pid, idx) => {
          const meta = propMap.get(pid);
          const d = drafts[String(pid)] ?? drafts[pid as any];
          const hasDraft = !!d && Object.keys(d).some((k) => k !== 'isSaved');
          const isSaved = !!d?.isSaved;
          return {
            id: pid,
            name: meta?.name || `Villa #${pid}`,
            slug: meta?.slug || '',
            status: meta?.status || 'unknown',
            exists: !!meta,
            isSaved,
            hasDraft,
            isCurrent: idx === (activeTask.currentPropertyIndex || 0) && !isSaved,
          };
        });
        const saved = villas.filter((v) => v.isSaved).length;
        taskView = {
          id: activeTask.id,
          title: activeTask.title,
          currentPropertyIndex: activeTask.currentPropertyIndex,
          currentStep: activeTask.currentStep,
          isCompleted: activeTask.isCompleted,
          updatedAt: activeTask.updatedAt,
          total: villas.length,
          saved,
          percent: villas.length > 0 ? Math.round((saved / villas.length) * 100) : 0,
          villas,
        };
      }

      return { ...e, activeTask: taskView, completedTasks: completedCount };
    });

    return c.json({ success: true, data: { editors: result, allVillas: allProps } });
  } catch (err: any) {
    console.error('Error in /admin-overview:', err);
    return c.json({ success: false, message: err.message }, 500);
  }
});

/**
 * 7. Admin: tambahkan villa ke task editor (komunikasi admin → editor)
 * Jika task sudah completed, task dibuka kembali agar editor mengerjakan villa baru.
 */
tasksApp.post('/:id/add-villa', async (c) => {
  try {
    const payload = c.get('jwtPayload') as any;
    if (!payload || payload.role === 'editor') {
      return c.json({ success: false, message: 'Hanya admin yang dapat menambah villa ke task' }, 403);
    }

    const taskId = parseInt(c.req.param('id'), 10);
    const body = await c.req.json().catch(() => ({}));
    const propertyId = Number(body.propertyId);

    if (!taskId) {
      return c.json({ success: false, message: 'ID tugas tidak valid' }, 400);
    }
    if (!propertyId) {
      return c.json({ success: false, message: 'propertyId wajib diisi' }, 400);
    }

    const task = await db.select().from(userTasks).where(eq(userTasks.id, taskId)).then((r) => r[0]);
    if (!task) {
      return c.json({ success: false, message: 'Tugas tidak ditemukan' }, 404);
    }

    const prop = await db.select({ id: properties.id }).from(properties).where(eq(properties.id, propertyId)).then((r) => r[0]);
    if (!prop) {
      return c.json({ success: false, message: 'Villa tidak ditemukan' }, 404);
    }

    const propIds = ((task.propertyIds as number[]) || []).map(Number);
    if (propIds.includes(propertyId)) {
      return c.json({ success: false, message: 'Villa sudah ada di task ini' }, 409);
    }

    await db
      .update(userTasks)
      .set({
        propertyIds: [...propIds, propertyId],
        // Buka kembali task yang sudah selesai agar villa baru ikut dikerjakan
        isCompleted: false,
        completedAt: null,
        updatedAt: new Date(),
      })
      .where(eq(userTasks.id, taskId));

    return c.json({ success: true, message: 'Villa berhasil ditambahkan ke task editor' });
  } catch (err: any) {
    console.error('Error in /add-villa:', err);
    return c.json({ success: false, message: err.message }, 500);
  }
});

/**
 * 8. Admin: keluarkan villa dari task editor
 */
tasksApp.post('/:id/remove-villa', async (c) => {
  try {
    const payload = c.get('jwtPayload') as any;
    if (!payload || payload.role === 'editor') {
      return c.json({ success: false, message: 'Hanya admin yang dapat mengeluarkan villa dari task' }, 403);
    }

    const taskId = parseInt(c.req.param('id'), 10);
    const body = await c.req.json().catch(() => ({}));
    const propertyId = Number(body.propertyId);

    if (!taskId) {
      return c.json({ success: false, message: 'ID tugas tidak valid' }, 400);
    }
    if (!propertyId) {
      return c.json({ success: false, message: 'propertyId wajib diisi' }, 400);
    }

    const task = await db.select().from(userTasks).where(eq(userTasks.id, taskId)).then((r) => r[0]);
    if (!task) {
      return c.json({ success: false, message: 'Tugas tidak ditemukan' }, 404);
    }

    const propIds = ((task.propertyIds as number[]) || []).map(Number).filter((id) => id !== propertyId);
    const drafts = { ...((task.draftAnswers as Record<string, any>) || {}) };
    delete drafts[String(propertyId)];

    await db
      .update(userTasks)
      .set({
        propertyIds: propIds,
        currentPropertyIndex: Math.min(task.currentPropertyIndex || 0, Math.max(0, propIds.length - 1)),
        draftAnswers: drafts,
        updatedAt: new Date(),
      })
      .where(eq(userTasks.id, taskId));

    return c.json({ success: true, message: 'Villa berhasil dikeluarkan dari task editor' });
  } catch (err: any) {
    console.error('Error in /remove-villa:', err);
    return c.json({ success: false, message: err.message }, 500);
  }
});
/**
 * 9. Reset Tugas (Untuk testing / Owner menugaskan ulang)
 */
tasksApp.post('/reset', async (c) => {
  try {
    const payload = c.get('jwtPayload') as any;
    const body = await c.req.json().catch(() => ({}));
    const targetUserId = body.userId || payload.id;

    await db
      .update(userTasks)
      .set({
        isCompleted: false,
        completedAt: null,
        currentPropertyIndex: 0,
        currentStep: 1,
        draftAnswers: {},
        updatedAt: new Date(),
      })
      .where(eq(userTasks.userId, targetUserId));

    return c.json({
      success: true,
      message: 'Tugas berhasil di-reset untuk pengujian ulang kuesioner.',
    });
  } catch (err: any) {
    console.error('Error resetting task:', err);
    return c.json({ success: false, message: err.message }, 500);
  }
});
