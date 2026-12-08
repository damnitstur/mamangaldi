/**
 * Prisma stub — Next.js tidak menggunakan database.
 * Semua data villa diambil dari R2/JSON yang dihasilkan Laravel.
 * Operasi write (booking, contact) dikirim ke WhatsApp / Phase 2 ke Laravel API.
 *
 * File ini mempertahankan export `prisma` agar tidak ada import error,
 * namun setiap pemanggilan method akan throw error yang jelas.
 */

const throwDisabled = (method: string) => {
  throw new Error(
    `[Prisma Disabled] ${method} dipanggil tapi database tidak dikonfigurasi di Next.js. ` +
    `Gunakan R2/JSON API atau Laravel backend.`
  )
}

const handler: ProxyHandler<any> = {
  get(_target, prop) {
    const key = String(prop)
    // Izinkan $disconnect/$connect agar tidak error saat cleanup
    if (key === '$disconnect' || key === '$connect') {
      return () => Promise.resolve()
    }
    // Kembalikan proxy baru untuk method chaining (e.g. prisma.users.findUnique)
    return new Proxy(
      () => throwDisabled(key),
      {
        get(_t, subProp) {
          return () => throwDisabled(`${key}.${String(subProp)}`)
        },
        apply() {
          throwDisabled(key)
        },
      }
    )
  },
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const prisma: any = new Proxy({}, handler)