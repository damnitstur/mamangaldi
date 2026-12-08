import axios, { AxiosInstance, InternalAxiosRequestConfig } from "axios";
import { MockStorage } from "./mockStorage";
import { MOCK_ADMIN_USER, MOCK_AUTH_TOKEN } from "./data/mockAuth";

export function isMockEnabled(): boolean {
  if (typeof window === "undefined") return false;

  // If explicitly overridden via environment variable
  if (import.meta.env.VITE_ENABLE_MOCK === "false") return false;
  if (import.meta.env.VITE_ENABLE_MOCK === "true") return true;

  // If in production build, disable mock by default
  if (import.meta.env.PROD) return false;

  // In local development (bun dev / npm run dev)
  const devSetting = localStorage.getItem("dev_mock_mode");
  if (devSetting === "false") return false;
  return true;
}

function parseUrl(urlStr: string = ""): { pathname: string; segments: string[] } {
  const clean = urlStr.split("?")[0].replace(/^https?:\/\/[^/]+/, "");
  const segments = clean.split("/").filter(Boolean);
  return { pathname: clean, segments };
}

async function handleMockRequest(config: InternalAxiosRequestConfig): Promise<any> {
  let url = config.url || "";
  if (config.baseURL && !url.startsWith("http://") && !url.startsWith("https://")) {
    const base = config.baseURL.replace(/\/+$/, "");
    if (!url.startsWith(base)) {
      const path = url.startsWith("/") ? url : `/${url}`;
      url = `${base}${path}`;
    }
  }
  const method = (config.method || "get").toLowerCase();
  const { pathname, segments } = parseUrl(url);
  const data = typeof config.data === "string" ? JSON.parse(config.data || "{}") : config.data || {};
  const params = config.params || {};

  // Small natural delay so UI loading spinners work realistically
  await new Promise((res) => setTimeout(res, 120));

  // --- Auth Endpoints ---
  if (pathname.includes("/auth/login")) {
    const isEditor = data.email && String(data.email).toLowerCase().includes("editor");
    localStorage.setItem("auth_token", MOCK_AUTH_TOKEN);
    if (isEditor) {
      localStorage.setItem("mock_user_role", "editor");
    } else {
      localStorage.removeItem("mock_user_role");
    }

    const taskCompleted = localStorage.getItem("editor_task_completed") === "true";
    const userRole = isEditor ? "editor" : "admin";
    const mockUser = {
      ...MOCK_ADMIN_USER,
      name: isEditor ? "Editor Mamang Aldi" : MOCK_ADMIN_USER.name,
      email: isEditor ? "editor@mamangaldi.com" : MOCK_ADMIN_USER.email,
      role: userRole,
      roles: isEditor ? ["editor"] : ["admin", "super_admin", "developer"],
      permissions: isEditor ? ["Edit:Villa", "View:Villa"] : ["*"],
      pendingTask: isEditor
        ? {
            id: 101,
            taskType: "villa_data_completion",
            title: "Lengkapi & Verifikasi Data Ukuran serta Spesifikasi Villa",
            isCompleted: taskCompleted,
          }
        : null,
    };

    return {
      success: true,
      message: "Login berhasil (Mock Dev)",
      token: MOCK_AUTH_TOKEN,
      user: mockUser,
      data: { token: MOCK_AUTH_TOKEN, user: mockUser },
    };
  }

  if (pathname.includes("/auth/me") || pathname.includes("/admin/me")) {
    const isEditor = localStorage.getItem("mock_user_role") === "editor";
    const taskCompleted = localStorage.getItem("editor_task_completed") === "true";
    const userRole = isEditor ? "editor" : "admin";
    const mockUser = {
      ...MOCK_ADMIN_USER,
      name: isEditor ? "Editor Mamang Aldi" : MOCK_ADMIN_USER.name,
      email: isEditor ? "editor@mamangaldi.com" : MOCK_ADMIN_USER.email,
      role: userRole,
      roles: isEditor ? ["editor"] : ["admin", "super_admin", "developer"],
      permissions: isEditor ? ["Edit:Villa", "View:Villa"] : ["*"],
      pendingTask: isEditor
        ? {
            id: 101,
            taskType: "villa_data_completion",
            title: "Lengkapi & Verifikasi Data Ukuran serta Spesifikasi Villa",
            isCompleted: taskCompleted,
          }
        : null,
    };

    return {
      success: true,
      data: { user: mockUser },
      user: mockUser,
    };
  }

  if (pathname.includes("/auth/logout")) {
    localStorage.removeItem("mock_user_role");
    return { success: true, message: "Logged out" };
  }

  if (pathname.includes("/auth/verify-otp")) {
    localStorage.setItem("auth_token", MOCK_AUTH_TOKEN);
    return {
      success: true,
      data: { user: MOCK_ADMIN_USER },
    };
  }

  // --- Tasks (Editor Survey Questionnaire) ---
  if (pathname.includes("/tasks")) {
    if (pathname.includes("/my-task")) {
      const taskCompleted = localStorage.getItem("editor_task_completed") === "true";
      const savedDraftRaw = localStorage.getItem("editor_task_draft");
      const draftAnswers = savedDraftRaw ? JSON.parse(savedDraftRaw) : {};
      const currentPropIdx = Number(localStorage.getItem("editor_task_prop_idx") || 0);
      const currentStep = Number(localStorage.getItem("editor_task_step") || 1);

      const villas = MockStorage.getVillas().map((v) => ({
        id: v.numeric_id || v.id,
        name: v.nama_villa,
        slug: v.slug,
        specs: {
          totalArea: v.luas_total ? Number(v.luas_total) : 500,
          buildingCount: v.jumlah_bangunan || 1,
          floorCount: v.jumlah_lantai || 2,
          bedroomCount: v.bedroom || 3,
          bathroomCount: v.bathroom || 2,
          poolType: v.private_pool ? "private" : "none",
          poolLength: v.pool_length ? Number(v.pool_length) : 8,
          poolWidth: v.pool_width ? Number(v.pool_width) : 4,
          poolDepthShallow: v.pool_depth_shallow ? Number(v.pool_depth_shallow) : 80,
          poolDepthDeep: v.pool_depth_deep ? Number(v.pool_depth_deep) : 140,
          poolRules: "Anak wajib didampingi orang dewasa. Dilarang loncat.",
          floatiesIncluded: Boolean(v.floaties),
          floatiesIsFree: true,
          floatiesFee: 0,
        },
        capacity: {
          maxGuests: v.kapasitas || 20,
          recommendedGuests: v.kapasitas ? Math.round(v.kapasitas * 0.75) : 15,
          defaultCapacity: v.kapasitas ? Math.round(v.kapasitas * 0.5) : 10,
          extraBedCapacity: 4,
          extraBedFee: 150000,
        },
        location: {
          viewType: v.pemandangan || "Pegunungan & City Light",
          parkingCars: 6,
          parkingMotorcycles: 10,
          parking: v.parkir || "Kapasitas 6 Mobil",
        },
        marketing: {
          pros: ["Pemandangan alam spektakuler", "Kolam renang pribadi bersih", "Biliard & Karaoke lengkap"],
          cons: ["Jalan masuk sedikit menanjak"],
        },
        details: {
          additionalNotes: v.additional || "",
        },
      }));

      return {
        success: true,
        hasTask: true,
        task: {
          id: 101,
          userId: 2,
          taskType: "villa_data_completion",
          title: "Lengkapi & Verifikasi Data Ukuran serta Spesifikasi Villa",
          description:
            "Tugas owner: Harap lengkapi informasi ukuran villa, kedalaman kolam renang, kapasitas kamar tidur, parkir, dan catatan fasilitas sebelum mengakses panel admin.",
          propertyIds: villas.map((v) => v.id),
          currentPropertyIndex: currentPropIdx,
          currentStep: currentStep,
          draftAnswers,
          isCompleted: taskCompleted,
        },
        villas,
      };
    }

    if (pathname.includes("/save-draft") && method === "post") {
      localStorage.setItem("editor_task_draft", JSON.stringify(data.draftAnswers || {}));
      if (typeof data.currentPropertyIndex === "number") {
        localStorage.setItem("editor_task_prop_idx", String(data.currentPropertyIndex));
      }
      if (typeof data.currentStep === "number") {
        localStorage.setItem("editor_task_step", String(data.currentStep));
      }
      return {
        success: true,
        message: "Draft berhasil disimpan secara otomatis (Mock Dev)",
      };
    }

    if (pathname.includes("/submit-villa") && method === "post") {
      const propId = Number(data.propertyId);
      if (propId) {
        MockStorage.saveVilla({
          id: propId,
          nama_villa: "",
          luas_total: String(data.totalArea || ""),
          jumlah_bangunan: Number(data.buildingCount || 1),
          jumlah_lantai: Number(data.floorCount || 1),
          pemandangan: data.viewType || "",
          kapasitas: Number(data.maxGuests || 20),
          bedroom: Number(data.bedroomCount || 1),
          pool_length: String(data.poolLength || ""),
          pool_width: String(data.poolWidth || ""),
          pool_depth_shallow: String(data.poolDepthShallow || ""),
          pool_depth_deep: String(data.poolDepthDeep || ""),
          parkir: data.parkingNotes || `Kapasitas ${data.parkingCars || 0} Mobil`,
          kelebihan: Array.isArray(data.pros) ? data.pros : [],
          kekurangan: Array.isArray(data.cons) ? data.cons : [],
          additional: data.additionalNotes || "",
        });
      }

      return {
        success: true,
        message: "Data spesifikasi villa berhasil disimpan ke katalog (Mock Dev)",
      };
    }

    if (pathname.includes("/complete") && method === "post") {
      localStorage.setItem("editor_task_completed", "true");
      return {
        success: true,
        message: "Selamat! Seluruh tugas telah selesai dan akses panel admin telah terbuka (Mock Dev).",
      };
    }

    if (pathname.includes("/reset") && method === "post") {
      localStorage.removeItem("editor_task_completed");
      localStorage.removeItem("editor_task_draft");
      localStorage.removeItem("editor_task_prop_idx");
      localStorage.removeItem("editor_task_step");
      return {
        success: true,
        message: "Tugas berhasil di-reset untuk pengujian ulang (Mock Dev).",
      };
    }
  }

  // --- Dashboard ---
  if (pathname.includes("/dashboard")) {
    return {
      success: true,
      data: MockStorage.getDashboard(),
    };
  }

  // --- Calendar ---
  if (pathname.includes("/calendar")) {
    if (pathname.includes("/villas")) {
      const villas = MockStorage.getVillas().map((v) => ({
        id: v.numeric_id || v.id,
        name: v.nama_villa,
        slug: v.slug,
      }));
      return { success: true, data: villas };
    }

    if (pathname.includes("/events")) {
      return {
        success: true,
        events: MockStorage.getCalendarEvents(),
      };
    }

    if (pathname.includes("/block") && method === "post") {
      const createdBlock = MockStorage.addCalendarBlock(data);
      return {
        success: true,
        message: "Jadwal blok berhasil disimpan (Mock)",
        data: createdBlock,
      };
    }

    if (pathname.includes("/unblock") && method === "post") {
      MockStorage.unblockCalendar(data.property_id, data.dates || data);
      return {
        success: true,
        message: "Blok tanggal berhasil dibuka (Mock)",
      };
    }

    if (pathname.includes("/update-price") && method === "post") {
      return {
        success: true,
        message: "Harga kalender berhasil diperbarui (Mock)",
      };
    }
  }

  // --- Google Calendar (OTA Sync) ---
  if (pathname.includes("/google-calendar")) {
    if (pathname.includes("/summary-all")) {
      const villas = MockStorage.getVillas();
      const mockSummaries = villas.map((v) => ({
        property_id: v.numeric_id || v.id,
        property_name: v.nama_villa,
        property_slug: v.slug,
        connected: true,
        email: "admin@mamangaldivilla.com",
        calendar_id: `${v.slug}@group.calendar.google.com`,
        calendar_name: `${v.nama_villa} - Mamang Aldi`,
        is_active: true,
        last_synced_at: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
        last_sync_error: null,
        blocked_dates_count: 3,
        // Legacy camelCase support
        propertyId: v.numeric_id || v.id,
        propertyName: v.nama_villa,
        calendarId: `${v.slug}@group.calendar.google.com`,
        calendarName: `${v.nama_villa} - Mamang Aldi`,
        isActive: true,
        lastSyncedAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
        lastSyncError: null,
        totalUnavailable: 3,
      }));
      return {
        success: true,
        data: mockSummaries,
        auth_url_all: "https://accounts.google.com/o/oauth2/v2/auth?mock=true",
        redirect_uri: "http://localhost:5173/admin/ota/google-calendar",
      };
    }

    if (pathname.includes("/auth-url-all") || pathname.includes("/auth-url")) {
      return {
        success: true,
        url: "https://accounts.google.com/o/oauth2/v2/auth?mock=true",
      };
    }

    if (pathname.includes("/sync-all")) {
      return {
        success: true,
        message: "Sinkronisasi seluruh 6 villa berhasil (Mock Dev)",
        data: { totalImported: 2, details: [] },
      };
    }

    if (pathname.includes("/push-all-blocks")) {
      return {
        success: true,
        message: "Berhasil mengekspor seluruh jadwal blokir 6 villa ke Google Calendar (Mock Dev)",
        data: { totalPushed: 6, details: [] },
      };
    }

    if (pathname.includes("/disconnect-all")) {
      return {
        success: true,
        message: "Seluruh koneksi Google Calendar berhasil diputuskan (Mock Dev)",
      };
    }

    if (pathname.includes("/sync")) {
      return {
        success: true,
        message: "Sinkronisasi villa berhasil (Mock Dev)",
        data: { importedCount: 1, deletedCount: 0 },
      };
    }

    if (pathname.includes("/push-blocks")) {
      return {
        success: true,
        message: "Berhasil mengekspor jadwal blokir villa ke Google Calendar (Mock Dev)",
      };
    }

    if (pathname.includes("/disconnect")) {
      return {
        success: true,
        message: "Koneksi Google Calendar villa berhasil diputuskan (Mock Dev)",
      };
    }

    if (pathname.includes("/connect")) {
      return {
        success: true,
        message: "Google Calendar villa berhasil dihubungkan (Mock Dev)",
      };
    }
  }

  // --- Villas / Katalog ---
  if (pathname.includes("/villas") || pathname.includes("/properties")) {
    // OTA Sub-endpoints: /villas/:id/ota
    if (pathname.includes("/ota")) {
      const villaIdMatch = pathname.match(/\/villas\/([^/]+)\/ota/);
      const villaId = villaIdMatch ? villaIdMatch[1] : "1";
      const villa = MockStorage.getVillaByIdOrSlug(villaId) || MockStorage.getVillas()[0];

      if (pathname.includes("/ics-link") && method === "delete") {
        return { success: true, message: "Tautan iCal OTA berhasil dihapus (Mock Dev)" };
      }

      if (pathname.includes("/ics-link") && method === "post") {
        return { success: true, message: "Tautan iCal OTA berhasil disimpan (Mock Dev)" };
      }

      if (pathname.includes("/sync") && method === "post") {
        return { success: true, message: "Sinkronisasi iCal OTA berhasil dijalankan (Mock Dev)" };
      }

      if (pathname.includes("/direct-api") && method === "post") {
        return { success: true, message: "Konfigurasi Direct API OTA berhasil disimpan (Mock Dev)" };
      }

      return {
        success: true,
        data: {
          id: villa.numeric_id || villa.id,
          name: villa.nama_villa,
          slug: villa.slug,
          ota_channels: [
            {
              channel: "airbnb",
              channel_name: "Airbnb",
              export_ical_url: `${window.location.origin}/api/v1/calendar/ical/${villa.slug}.ics`,
              import_ical_url: "https://www.airbnb.com/calendar/ical/12345678.ics?s=mock",
              is_active: true,
              last_synced_at: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
            },
            {
              channel: "booking",
              channel_name: "Booking.com",
              export_ical_url: `${window.location.origin}/api/v1/calendar/ical/${villa.slug}.ics`,
              import_ical_url: "",
              is_active: false,
              last_synced_at: null,
            },
            {
              channel: "agoda",
              channel_name: "Agoda",
              export_ical_url: `${window.location.origin}/api/v1/calendar/ical/${villa.slug}.ics`,
              import_ical_url: "",
              is_active: false,
              last_synced_at: null,
            },
          ],
          direct_apis: [
            {
              channel: "airbnb",
              channel_name: "Airbnb Partner API",
              is_connected: true,
              client_id: "abnb_dev_sandbox_01",
              webhook_url: "https://api.mamangaldi.com/api/v1/ota/webhook/airbnb",
            },
            {
              channel: "booking",
              channel_name: "Booking.com Connectivity",
              is_connected: false,
              client_id: "",
              webhook_url: "https://api.mamangaldi.com/api/v1/ota/webhook/booking",
            },
            {
              channel: "agoda",
              channel_name: "Agoda YCS API",
              is_connected: false,
              client_id: "",
              webhook_url: "https://api.mamangaldi.com/api/v1/ota/webhook/agoda",
            },
            {
              channel: "traveloka",
              channel_name: "Traveloka TERA API",
              is_connected: false,
              client_id: "",
              webhook_url: "https://api.mamangaldi.com/api/v1/ota/webhook/traveloka",
            },
            {
              channel: "tiket",
              channel_name: "Tiket.com T-Connect",
              is_connected: false,
              client_id: "",
              webhook_url: "https://api.mamangaldi.com/api/v1/ota/webhook/tiket",
            },
          ],
        },
      };
    }

    // Specific villa sub-actions
    // e.g. /villas/:id/pricing
    if (pathname.includes("/pricing") && method === "post") {
      const villaIdMatch = pathname.match(/\/villas\/([^/]+)\/pricing/);
      if (villaIdMatch) {
        const id = parseInt(villaIdMatch[1], 10);
        MockStorage.updateBasePrice(id, {
          weekday: Number(data.price_weekday ?? data.harga_minggu_kamis ?? 0),
          friday: Number(data.price_friday ?? data.harga_jumat ?? 0),
          weekend: Number(data.price_weekend ?? data.harga_sabtu ?? 0),
        });
        MockStorage.saveVilla({
          id,
          nama_villa: "",
          harga_minggu_kamis: Number(data.price_weekday ?? data.harga_minggu_kamis ?? 0),
          harga_jumat: Number(data.price_friday ?? data.harga_jumat ?? 0),
          harga_sabtu: Number(data.price_weekend ?? data.harga_sabtu ?? 0),
        });
      }
      return { success: true, message: "Harga villa berhasil disimpan (Mock)" };
    }

    // Single Villa by ID or Slug: /villas/:id
    const villaIdSegment = segments[segments.length - 1];
    const isSingleVilla =
      (segments.includes("villas") || segments.includes("properties")) &&
      villaIdSegment !== "villas" &&
      villaIdSegment !== "properties";

    if (isSingleVilla) {
      if (method === "get") {
        const villa = MockStorage.getVillaByIdOrSlug(villaIdSegment);
        if (villa) {
          return { success: true, data: villa };
        }
        // Fallback to first villa if not found
        return { success: true, data: MockStorage.getVillas()[0] };
      }

      if (method === "put" || method === "patch") {
        const numericId = parseInt(villaIdSegment, 10);
        const saved = MockStorage.saveVilla({ ...data, id: isNaN(numericId) ? undefined : numericId });
        return { success: true, data: saved, message: "Villa berhasil diperbarui (Mock)" };
      }

      if (method === "delete") {
        const numericId = parseInt(villaIdSegment, 10);
        MockStorage.deleteVilla(numericId);
        return { success: true, message: "Villa berhasil dihapus (Mock)" };
      }
    }

    // List Villas
    if (method === "get") {
      let items = MockStorage.getVillas();
      if (params.search) {
        const q = String(params.search).toLowerCase();
        items = items.filter((v) => v.nama_villa.toLowerCase().includes(q) || v.slug.includes(q));
      }
      return {
        success: true,
        data: {
          items,
          pagination: {
            total: items.length,
            per_page: 50,
            current_page: 1,
            last_page: 1,
            from: 1,
            to: items.length,
            has_more: false,
          },
        },
      };
    }

    if (method === "post") {
      const created = MockStorage.saveVilla(data);
      return { success: true, data: created, message: "Villa baru berhasil ditambahkan (Mock)" };
    }
  }

  // --- Gallery ---
  if (pathname.includes("/gallery")) {
    if (pathname.includes("/stats")) {
      const villaIdMatch = pathname.match(/villas\/(\d+)\/stats/);
      const villaId = villaIdMatch ? parseInt(villaIdMatch[1], 10) : undefined;
      const images = MockStorage.getGalleryImages(villaId);
      return {
        success: true,
        data: {
          total: images.length,
          featured: images.filter((i) => i.is_featured).length,
          cover: images.filter((i) => i.is_cover).length,
          categories: {
            exterior: images.filter((i) => i.category === "exterior").length || 8,
            bedroom: images.filter((i) => i.category === "bedroom").length || 6,
            pool: images.filter((i) => i.category === "pool").length || 4,
            living: images.filter((i) => i.category === "living").length || 4,
          },
        },
      };
    }

    if (pathname.includes("/upload") && method === "post") {
      const villaIdMatch = pathname.match(/villas\/(\d+)\/upload/);
      const villaId = villaIdMatch ? parseInt(villaIdMatch[1], 10) : 1;
      const newImg = MockStorage.saveGalleryImage({
        property_id: villaId,
        url: "/images/villas/mock-upload.webp",
        alt_text: "Mock Upload",
        category: "exterior",
      });
      return { success: true, message: "Foto berhasil diunggah (Mock)", data: newImg };
    }

    if (pathname.includes("/cover") && method === "put") {
      return { success: true, message: "Cover berhasil diperbarui (Mock)" };
    }

    if (method === "delete") {
      const imgId = parseInt(segments[segments.length - 1], 10);
      if (!isNaN(imgId)) MockStorage.deleteGalleryImage(imgId);
      return { success: true, message: "Foto berhasil dihapus (Mock)" };
    }

    // Default gallery images list
    const villaIdMatch = pathname.match(/villas\/(\d+)/);
    const villaId = villaIdMatch ? parseInt(villaIdMatch[1], 10) : undefined;
    const images = MockStorage.getGalleryImages(villaId);
    return {
      success: true,
      message: "Success",
      data: {
        villa_id: villaId || 1,
        total: images.length,
        images,
      },
    };
  }

  // --- Pricing / Dynamic Pricing ---
  if (pathname.includes("/dynamic-pricing") || pathname.includes("/pricing")) {
    if (pathname.includes("/base-prices") || pathname.includes("/pricing")) {
      return {
        success: true,
        data: MockStorage.getBasePrices(),
      };
    }
  }

  // --- Taxonomies ---
  if (pathname.includes("/taxonomies")) {
    if (method === "get") {
      const taxId = parseInt(segments[segments.length - 1], 10);
      if (!isNaN(taxId)) {
        const item = MockStorage.getTaxonomies().find((t) => t.id === taxId);
        return { success: true, data: item || MockStorage.getTaxonomies()[0] };
      }
      return {
        success: true,
        data: MockStorage.getTaxonomies(params.type),
      };
    }

    if (method === "post") {
      const created = MockStorage.saveTaxonomy(data);
      return { success: true, data: created, message: "Taksonomi berhasil disimpan (Mock)" };
    }

    if (method === "put" || method === "patch") {
      const taxId = parseInt(segments[segments.length - 1], 10);
      const updated = MockStorage.saveTaxonomy({ ...data, id: isNaN(taxId) ? undefined : taxId });
      return { success: true, data: updated, message: "Taksonomi berhasil diperbarui (Mock)" };
    }

    if (method === "delete") {
      const taxId = parseInt(segments[segments.length - 1], 10);
      if (!isNaN(taxId)) MockStorage.deleteTaxonomy(taxId);
      return { success: true, message: "Taksonomi berhasil dihapus (Mock)" };
    }
  }

  // --- JSON Sync ---
  if (pathname.includes("/json-sync")) {
    return {
      success: true,
      message: "Sinkronisasi berhasil disimulasikan (Local Dev Mode)",
      elapsed: "0.24s",
      steps: [
        { step: "generate_json", status: "done", message: "Data katalog & kalender disinkronkan" },
        { step: "cloudflare_r2", status: "done", message: "Penyimpanan publik diperbarui" },
        { step: "cache_purge", status: "done", message: "Cache website berhasil dibersihkan" },
      ],
    };
  }

  // Default fallback for any other admin api request
  return {
    success: true,
    message: "Operasi berhasil disimulasikan (Mock Dev)",
    data: {},
  };
}

function attachMockToInstance(instance: AxiosInstance) {
  instance.interceptors.request.use(async (config) => {
    if (!isMockEnabled()) return config;

    // Set custom adapter to bypass network calls entirely
    config.adapter = async (cfg) => {
      try {
        const responseData = await handleMockRequest(cfg);
        return {
          data: responseData,
          status: 200,
          statusText: "OK",
          headers: { "content-type": "application/json" },
          config: cfg,
        };
      } catch (err: any) {
        return {
          data: { success: false, message: err.message || "Mock error" },
          status: 500,
          statusText: "Internal Server Error",
          headers: {},
          config: cfg,
        };
      }
    };

    return config;
  });
}

export function initMockAdapter() {
  if (!isMockEnabled()) {
    console.log("[MockAdapter] Mock mode is DISABLED.");
    return;
  }

  console.log(
    "%c[MockAdapter] 🚀 Mode Dev Offline (Tanpa Database) Aktif!",
    "color: #10b981; font-weight: bold; font-size: 14px;"
  );

  // Ensure storage is seeded
  MockStorage.init();

  // Auto-seed mock admin token in local dev if not present
  if (typeof window !== "undefined" && !localStorage.getItem("auth_token")) {
    localStorage.setItem("auth_token", MOCK_AUTH_TOKEN);
  }

  // Attach to global axios instance
  attachMockToInstance(axios);

  // Monkey patch axios.create so all existing clients (VillaApiClient, DashboardApiClient, etc.) use mock adapter
  const originalCreate = axios.create;
  axios.create = function (...args) {
    const instance = originalCreate.apply(this, args);
    attachMockToInstance(instance);
    return instance;
  };

  // Monkey patch window.fetch so components using direct fetch also hit mock data
  if (typeof window !== "undefined" && window.fetch) {
    const originalFetch = window.fetch.bind(window);
    window.fetch = async function (input: RequestInfo | URL, init?: RequestInit) {
      if (!isMockEnabled()) return originalFetch(input, init);
      const urlStr =
        typeof input === "string"
          ? input
          : input instanceof URL
          ? input.toString()
          : input.url;

      if (urlStr.includes("/api/") || urlStr.startsWith("/api")) {
        try {
          const cfg: any = {
            url: urlStr,
            method: init?.method || "get",
            data: init?.body,
          };
          const resData = await handleMockRequest(cfg);
          return new Response(JSON.stringify(resData), {
            status: 200,
            statusText: "OK",
            headers: { "Content-Type": "application/json" },
          });
        } catch (err: any) {
          console.warn("[MockAdapter] Fetch fallback error:", err);
        }
      }
      return originalFetch(input, init);
    };
  }
}

// Auto-initialize when module is loaded in browser
if (typeof window !== "undefined") {
  initMockAdapter();
}
