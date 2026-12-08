import { ParsedBookingData } from './types';

// ─── Indonesian Date Parser ────────────────────────────
export function parseIdDate(input: string): string | null {
  if (!input) return null;
  const clean = input.toLowerCase().trim();

  // Format DD/MM/YYYY, DD-MM-YYYY, atau DD.MM.YYYY
  const slashMatch = clean.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})$/);
  if (slashMatch) {
    const day = slashMatch[1].padStart(2, '0');
    const month = slashMatch[2].padStart(2, '0');
    const year = slashMatch[3];
    const d = new Date(`${year}-${month}-${day}`);
    if (!isNaN(d.getTime())) {
      return `${year}-${month}-${day}`;
    }
  }

  // Format ISO: YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    const d = new Date(clean);
    if (!isNaN(d.getTime())) return clean;
  }

  // Format teks nama bulan (contoh: 11 oktober 2026, 11-okt-2026)
  const months: Record<string, number> = {
    januari: 1, februari: 2, maret: 3, april: 4, mei: 5, juni: 6,
    juli: 7, agustus: 8, september: 9, oktober: 10, november: 11, desember: 12,
    jan: 1, feb: 2, mar: 3, apr: 4, jun: 6,
    jul: 7, aug: 8, sep: 9, okt: 10, nov: 11, des: 12,
  };
  const textMatch = clean.match(/(\d{1,2})\s*[-/ ]?\s*(januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember|jan|feb|mar|apr|mei|jun|jul|aug|sep|okt|nov|des)\s*[-/ ]?\s*(\d{4})/);
  if (textMatch) {
    const day = textMatch[1].padStart(2, '0');
    const month = months[textMatch[2]] || parseInt(textMatch[2]);
    const year = textMatch[3];
    const mStr = String(month).padStart(2, '0');
    const d = new Date(`${year}-${mStr}-${day}`);
    if (!isNaN(d.getTime())) {
      return `${year}-${mStr}-${day}`;
    }
  }

  return null;
}

export function formatDateDisplay(isoStr: string): string {
  if (!isoStr) return '-';
  const parts = isoStr.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return isoStr;
}

// ─── Booking Template ──────────────────────────────────
export const BOOKING_TEMPLATE = `Nama Pemesan : ...
Nama Pentransfer : 
No. WhatsApp : 
Tanggal Check-in : 
Tanggal Check-out : 
Estimasi Jam Datang : 
Jumlah Tamu : 
Harga Villa : 
DP Villa : 
Status DP : Sudah / Belum
Extra Bed : 0
Tambahan : 
Jumlah Kendaraan : 
Metode Pembayaran : 
Bank : 
No. Rekening : 
Atas Nama : `;

// Rekening default global (dipakai jika villa belum punya default sendiri)
export const DEFAULT_BANK = {
  bankName: 'BCA',
  bankAccountNumber: process.env.DEFAULT_BANK_ACCOUNT_NUMBER || '-',
  bankAccountName: process.env.DEFAULT_BANK_ACCOUNT_NAME || 'MAMANG ALDI',
};

// Resolve rekening final: custom dari form > default villa > default global
export function resolveBankAccount(
  custom: { bankName?: string; bankAccountNumber?: string; bankAccountName?: string },
  villaDefault?: { bankName?: string; bankAccountNumber?: string; bankAccountName?: string } | null
): { bankName: string; bankAccountNumber: string; bankAccountName: string; isCustom: boolean } {
  const hasCustom = Boolean(custom.bankAccountNumber || custom.bankName || custom.bankAccountName);
  if (hasCustom) {
    return {
      bankName: (custom.bankName || villaDefault?.bankName || DEFAULT_BANK.bankName).trim(),
      bankAccountNumber: (custom.bankAccountNumber || villaDefault?.bankAccountNumber || DEFAULT_BANK.bankAccountNumber).trim(),
      bankAccountName: (custom.bankAccountName || villaDefault?.bankAccountName || DEFAULT_BANK.bankAccountName).trim(),
      isCustom: true,
    };
  }
  return {
    bankName: (villaDefault?.bankName || DEFAULT_BANK.bankName).trim(),
    bankAccountNumber: (villaDefault?.bankAccountNumber || DEFAULT_BANK.bankAccountNumber).trim(),
    bankAccountName: (villaDefault?.bankAccountName || DEFAULT_BANK.bankAccountName).trim(),
    isCustom: false,
  };
}

// ─── Nominal Parser ────────────────────────────────────
export function parseMoney(raw: string): number {
  if (!raw) return 0;
  const str = raw.trim().toLowerCase();

  // 1. Cek kata kunci juta / jt
  if (str.includes('jt') || str.includes('juta')) {
    const num = parseFloat(str.replace(/[^0-9.,]/g, '').replace(',', '.'));
    return isNaN(num) ? 0 : Math.round(num * 1_000_000);
  }

  // 2. Cek kata kunci rb / ribu / k
  if (str.includes('rb') || str.includes('ribu') || str.endsWith('k')) {
    const num = parseFloat(str.replace(/[^0-9.,]/g, '').replace(',', '.'));
    return isNaN(num) ? 0 : Math.round(num * 1_000);
  }

  // 3. Format ribuan standar (misal 2.500.000 atau 500.000)
  const dotCount = (str.match(/\./g) || []).length;
  if (dotCount > 1 || (dotCount === 1 && /\.\d{3}$/.test(str))) {
    const clean = str.replace(/[^0-9]/g, '');
    return parseInt(clean, 10) || 0;
  }

  // 4. Desimal atau angka polos
  const cleanComma = str.replace(',', '.');
  const num = parseFloat(cleanComma.replace(/[^0-9.]/g, ''));
  if (isNaN(num)) return 0;

  // Angka utuh nominal >= 10.000 (contoh 500000, 2500000)
  if (num >= 10000) {
    return Math.round(num);
  }

  // Angka ratusan 100 s/d 9999 (contoh 500 -> 500.000, 350 -> 350.000)
  if (num >= 100 && num < 10000) {
    return Math.round(num * 1_000);
  }

  // Angka kecil < 100 (contoh 2.5 -> 2.500.000, 3 -> 3.000.000)
  if (num < 100) {
    return Math.round(num * 1_000_000);
  }

  return Math.round(num);
}

// ─── Multi-Error Validation & Form Parser ──────────────
export function validateAndParseBooking(text: string, defaultExtraBedFee: number = 100000): { data?: ParsedBookingData; errors?: string[] } {
  const raw: Record<string, string> = {};

  const patterns: [string, RegExp][] = [
    ['customerName', /Nama Pemesan\s*:\s*(.+)/i],
    ['transferName', /Nama Pentransfer\s*:\s*(.+)/i],
    ['customerPhone', /No\.?\s*WhatsApp\s*:\s*(.+)/i],
    ['checkInDate', /Tanggal Check-in\s*:\s*(.+)/i],
    ['checkOutDate', /Tanggal Check-out\s*:\s*(.+)/i],
    ['arrivalTime', /Estimasi Jam Datang\s*:\s*(.+)/i],
    ['pax', /Jumlah Tamu\s*:\s*(.+)/i],
    ['totalPrice', /Harga Villa\s*:\s*(.+)/i],
    ['dpAmount', /DP Villa\s*:\s*(.+)/i],
    ['statusDp', /Status DP\s*:\s*(.+)/i],
    ['extraBed', /Extra\s*Bed\s*:\s*(.+)/i],
    ['tambahan', /(?:Tambahan|Include|Layanan Tambahan)\s*:\s*(.*)/i],
    ['vehicleCount', /Jumlah Kendaraan\s*:\s*(.+)/i],
    ['paymentMethod', /Metode Pembayaran\s*:\s*(.+)/i],
    ['bankName', /Bank\s*:\s*(.+)/i],
    ['bankAccountNumber', /(?:No\.?\s*Rekening|Nomor Rekening)\s*:\s*(.+)/i],
    ['bankAccountName', /(?:Atas Nama(?: Rekening)?|A\/N)\s*:\s*(.+)/i],
  ];

  for (const [field, regex] of patterns) {
    const match = text.match(regex);
    if (match) {
      raw[field] = match[1].trim();
    }
  }

  const errors: string[] = [];

  // 1. Nama Pemesan
  if (!raw.customerName || raw.customerName.trim() === '') {
    errors.push('Nama Pemesan wajib diisi');
  }

  // 2. No. WhatsApp
  const cleanPhone = (raw.customerPhone || '').replace(/[^0-9]/g, '');
  if (!cleanPhone || cleanPhone.length < 8) {
    errors.push('No. WhatsApp harus diisi dengan nomor valid (minimal 8 digit)');
  }

  // 3. Tanggal Check-in
  const parsedCheckIn = parseIdDate(raw.checkInDate || '');
  if (!parsedCheckIn) {
    errors.push('Tanggal Check-in tidak valid (contoh: 11/10/2026 atau 11 oktober 2026)');
  }

  // 4. Tanggal Check-out
  const parsedCheckOut = parseIdDate(raw.checkOutDate || '');
  if (!parsedCheckOut) {
    errors.push('Tanggal Check-out tidak valid (contoh: 12/10/2026 atau 12 oktober 2026)');
  }

  // Check-out > Check-in
  if (parsedCheckIn && parsedCheckOut) {
    const dIn = new Date(parsedCheckIn);
    const dOut = new Date(parsedCheckOut);
    if (dOut <= dIn) {
      errors.push('Tanggal Check-out harus setelah Check-in');
    }
  }

  // 5. Pax / Jumlah Tamu
  let pax = 2;
  if (raw.pax) {
    const paxNum = parseInt(raw.pax.replace(/[^0-9]/g, ''), 10);
    if (isNaN(paxNum) || paxNum <= 0) {
      errors.push('Jumlah Tamu harus berupa angka positif');
    } else {
      pax = paxNum;
    }
  }

  // 6. Harga Villa & Extra Bed
  const villaPrice = parseMoney(raw.totalPrice || '');
  if (!raw.totalPrice || isNaN(villaPrice) || villaPrice <= 0) {
    errors.push('Harga Villa harus berupa angka positif (contoh: 2.5 atau 2500000)');
  }

  let extraBedQty = 0;
  let extraBedFee = defaultExtraBedFee > 0 ? defaultExtraBedFee : 100000;
  if (raw.extraBed) {
    const ebStr = raw.extraBed.trim();
    if (!/^(0|-|tidak|none|kosong|belum)$/i.test(ebStr)) {
      // Custom price in parentheses e.g. "2 (150rb)" or "2 @ 120000"
      const priceMatch = ebStr.match(/[\(@]([^\)]+)[\)]?/);
      if (priceMatch) {
        const parsedCustomFee = parseMoney(priceMatch[1]);
        if (parsedCustomFee > 0) {
          extraBedFee = parsedCustomFee;
        }
      }
      const qtyMatch = ebStr.match(/(\d+)/);
      if (qtyMatch) {
        extraBedQty = parseInt(qtyMatch[1], 10) || 0;
      }
    }
  }
  const extraBedTotal = extraBedQty * extraBedFee;

  let tambahanText = (raw.tambahan || '').trim();
  let tambahanFee = 0;
  if (tambahanText && !/^(0|-|tidak|none|kosong|belum)$/i.test(tambahanText)) {
    const priceMatch = tambahanText.match(/[\(@]([^\)]+)[\)]?/);
    if (priceMatch) {
      const parsedCustomFee = parseMoney(priceMatch[1]);
      if (parsedCustomFee > 0) {
        tambahanFee = parsedCustomFee;
      }
    }
  } else {
    tambahanText = '';
  }

  const totalPrice = villaPrice + extraBedTotal;

  // 7. DP Villa
  const dpAmount = parseMoney(raw.dpAmount || '');
  if (raw.dpAmount && isNaN(dpAmount)) {
    errors.push('DP Villa harus berupa angka valid');
  } else if (totalPrice > 0 && dpAmount > totalPrice) {
    errors.push(`DP Villa tidak boleh lebih besar dari Total Tagihan (Rp ${totalPrice.toLocaleString('id-ID')})`);
  }

  // 8. Status DP
  let isDpPaid = false;
  let statusDpLabel = 'Belum';
  const rawStatus = (raw.statusDp || '').toLowerCase();

  if (dpAmount > 0) {
    if (/sudah|lunas|ya|paid/i.test(rawStatus)) {
      isDpPaid = true;
      statusDpLabel = 'Sudah';
    } else if (/belum|unpaid|tidak/i.test(rawStatus)) {
      isDpPaid = false;
      statusDpLabel = 'Belum';
    } else if (!raw.statusDp) {
      isDpPaid = true;
      statusDpLabel = 'Sudah';
    } else {
      errors.push('Status DP harus bernilai "Sudah" atau "Belum"');
    }
  }

  if (errors.length > 0) {
    return { errors };
  }

  const dueAmount = isDpPaid ? Math.max(0, totalPrice - dpAmount) : totalPrice;

  // 9. Rekening custom (opsional — kosong = pakai default villa)
  const stripMd = (s: string) => s.replace(/[*_`]/g, '').trim();
  let bankName = raw.bankName ? stripMd(raw.bankName) : undefined;
  // Hindari salah tangkap "Transfer Bank" dari Metode Pembayaran jika regex Bank terlalu rakus:
  // abaikan jika nilainya sama persis dengan paymentMethod dan tidak ada No. Rekening.
  if (bankName && raw.paymentMethod && bankName.toLowerCase() === raw.paymentMethod.trim().toLowerCase() && !raw.bankAccountNumber) {
    bankName = undefined;
  }
  if (bankName && /^(0|-|tidak|none|kosong|belum|default)$/i.test(bankName)) bankName = undefined;
  let bankAccountNumber: string | undefined;
  if (raw.bankAccountNumber) {
    const digits = raw.bankAccountNumber.replace(/[^0-9]/g, '');
    if (digits.length >= 5) bankAccountNumber = digits;
  }
  let bankAccountName = raw.bankAccountName ? stripMd(raw.bankAccountName) : undefined;
  if (bankAccountName && /^(0|-|tidak|none|kosong|belum|default)$/i.test(bankAccountName)) bankAccountName = undefined;

  return {
    data: {
      customerName: raw.customerName,
      transferName: raw.transferName || undefined,
      customerPhone: cleanPhone,
      checkInDate: parsedCheckIn!,
      checkOutDate: parsedCheckOut!,
      rawCheckIn: raw.checkInDate,
      rawCheckOut: raw.checkOutDate,
      arrivalTime: raw.arrivalTime || undefined,
      pax,
      villaPrice,
      extraBedQty,
      extraBedFee,
      extraBedTotal,
      tambahan: tambahanText || undefined,
      totalPrice,
      dpAmount,
      isDpPaid,
      statusDpLabel,
      vehicleCount: raw.vehicleCount || undefined,
      paymentMethod: raw.paymentMethod || 'Transfer',
      bankName,
      bankAccountNumber,
      bankAccountName,
      dueAmount,
    },
  };
}

// ─── Format Summary Preview ────────────────────────────
export function formatBookingPreview(
  data: ParsedBookingData,
  villaName: string,
  bank?: { bankName: string; bankAccountNumber: string; bankAccountName: string; isCustom: boolean }
): string {
  const checkIn = new Date(data.checkInDate);
  const checkOut = new Date(data.checkOutDate);
  const nights = Math.max(1, Math.round((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24)));

  let extraBedLine = '';
  if (data.extraBedQty > 0) {
    extraBedLine = `\nExtra Bed: ${data.extraBedQty} set x Rp ${data.extraBedFee.toLocaleString('id-ID')} = Rp ${data.extraBedTotal.toLocaleString('id-ID')}`;
  }

  let tambahanLine = '';
  if (data.tambahan) {
    tambahanLine = `\nTambahan (Voucher): ${data.tambahan}`;
  }

  return `*BOOKING EL HAFZ*

Villa: ${villaName}
Nama Pemesan: ${data.customerName}
Nama Pentransfer: ${data.transferName || '-'}
WhatsApp: ${data.customerPhone}

Check-in: ${formatDateDisplay(data.checkInDate)}
Check-out: ${formatDateDisplay(data.checkOutDate)}
Durasi: ${nights} malam
Estimasi Datang: ${data.arrivalTime || '-'}
Jumlah Tamu: ${data.pax || '-'}
Jumlah Kendaraan: ${data.vehicleCount || '-'}

Harga Villa: Rp ${data.villaPrice.toLocaleString('id-ID')}${extraBedLine}
Total Biaya: Rp ${data.totalPrice.toLocaleString('id-ID')}
DP Villa: Rp ${data.dpAmount.toLocaleString('id-ID')}
Status DP: ${data.statusDpLabel}
Metode Pembayaran: ${data.paymentMethod || 'Transfer'}${tambahanLine}
${bank ? `Rekening: ${bank.bankName} ${bank.bankAccountNumber} a/n ${bank.bankAccountName}${bank.isCustom ? ' (custom)' : ''}` : ''}

Sisa Pembayaran: Rp ${data.dueAmount.toLocaleString('id-ID')}
Status Kalender: Otomatis BLOCK (${nights} malam)`;
}

// ─── Range Parser untuk Cek Ketersediaan ───────────────
export function parseDateRangeInput(text: string): { checkIn?: string; checkOut?: string; error?: string } {
  const clean = text.trim();

  // 1. Cek format form: Tanggal Check-in & Tanggal Check-out
  const inMatch = clean.match(/Tanggal\s*Check-?in\s*:\s*([^\n\r]+)/i);
  const outMatch = clean.match(/Tanggal\s*Check-?out\s*:\s*([^\n\r]+)/i);
  if (inMatch && outMatch) {
    const cIn = parseIdDate(inMatch[1].trim());
    const cOut = parseIdDate(outMatch[1].trim());
    if (!cIn) return { error: 'Format Tanggal Check-in tidak dikenali (contoh: 25/09/2026 atau 25 september 2026).' };
    if (!cOut) return { error: 'Format Tanggal Check-out tidak dikenali (contoh: 27/09/2026 atau 27 september 2026).' };
    if (new Date(cOut) <= new Date(cIn)) return { error: 'Tanggal Check-out harus setelah Check-in.' };
    return { checkIn: cIn, checkOut: cOut };
  }

  // 2. Cek pemisah rentang tanggal (s/d, sd, sampai, to, pemisah strip)
  const rangeDelimiters = [' s/d ', ' sd ', ' sampai ', ' to ', ' - ', ' – '];
  for (const sep of rangeDelimiters) {
    const lower = clean.toLowerCase();
    const idx = lower.indexOf(sep);
    if (idx !== -1) {
      const part1 = clean.substring(0, idx).trim();
      const part2 = clean.substring(idx + sep.length).trim();
      const cIn = parseIdDate(part1);
      const cOut = parseIdDate(part2);
      if (cIn && cOut) {
        if (new Date(cOut) <= new Date(cIn)) return { error: 'Tanggal Check-out harus setelah Check-in.' };
        return { checkIn: cIn, checkOut: cOut };
      }
    }
  }

  // 3. Format tanpa spasi misal 25/09/2026-27/09/2026
  if (clean.includes('-')) {
    const parts = clean.split('-').map((s) => s.trim());
    if (parts.length === 2) {
      const cIn = parseIdDate(parts[0]);
      const cOut = parseIdDate(parts[1]);
      if (cIn && cOut) {
        if (new Date(cOut) <= new Date(cIn)) return { error: 'Tanggal Check-out harus setelah Check-in.' };
        return { checkIn: cIn, checkOut: cOut };
      }
    }
  }

  // 4. Jika hanya 1 tanggal dimasukkan (misal: 25/09/2026 -> 1 malam menginap)
  const singleDate = parseIdDate(clean);
  if (singleDate) {
    const dNext = new Date(singleDate);
    dNext.setDate(dNext.getDate() + 1);
    const cOut = dNext.toISOString().split('T')[0];
    return { checkIn: singleDate, checkOut: cOut };
  }

  return {
    error:
      'Format tanggal tidak dikenali.\n\nContoh format yang didukung:\n• `25/09/2026 - 27/09/2026`\n• `25 september 2026 s/d 27 september 2026`\n• Atau form:\n`Tanggal Check-in : 25/09/2026`\n`Tanggal Check-out : 27/09/2026`',
  };
}
