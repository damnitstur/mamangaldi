import React from 'react';
import texts from '../../constants/reservationEmailTexts.json';
import { COLORS, formatCurrency, formatDate } from './emailStyles';

// ─── Props ──────────────────────────────────────────────────

interface ReservationConfirmationProps {
  reservation: {
    booking_code: string;
    guest_name: string;
    guest_count?: number;
    checkin_date: string;
    checkout_date: string;
    property_name?: string;
    villa_name?: string;
  };
  payment: {
    total_amount: number;
    paid_amount: number;
    remaining_amount: number;
    due_date?: string;
  };
  customMessage?: string;
}

// ─── Colors ─────────────────────────────────────────────────

const C = {
  bgOuter: '#f1f1f1',
  bgCard: '#ffffff',
  bgHelpCard: '#f6f6f6',
  textHeading: '#354148',
  textBody: '#354148',
  textMuted: '#687176',
  textLabel: '#687176',
  border: '#cdd0d1',
  borderLight: '#dadada',
  accent: '#0770cd',
  barBlue: '#0C2C27',
  barGold: '#B8860B',
  green: '#166534',
  footerText: '#8f8f8f',
  helpText: '#434343',
};

// ─── Sizes (single source of truth) ─────────────────────────

const SIZE = {
  // Layout
  cardMax: '600px',
  cardMin: '320px',
  cellPad: '0 16px',
  outerPad: '16px 0',
  radius: '4px',

  // Decorative bar
  barW: '32px',
  barH: '3px',
  barGap: '8px',
  barRadius: '40px',

  // Font sizes
  xl:'20px',
  lg: '16px',
  sm: '14px',
  base: '12px',

  // Line heights
  lhHeading: '30px',
  lhBody: '28px',
  lhValue: '24px',
  lhHelp: '26px',
  lhHelpLink: '22px',
  lhHelpLabel: '20px',
  lhFooter: '20px',
  lhSpacer: '4px',

  // Spacers
  gapXl: 40,
  gapLg: 24,
  gapMd: 16,
  gapSm: 8,
  gapXs: 4,
};

// ─── Styles ─────────────────────────────────────────────────

const S = {
  body: {
    margin: 0,
    padding: 0,
    backgroundColor: C.bgOuter,
    fontFamily: 'sans-serif',
    WebkitTextSizeAdjust: '100%' } as React.CSSProperties,
  outerWrap: {
    padding: SIZE.outerPad,
    backgroundColor: C.bgOuter,
    minWidth: SIZE.cardMin } as React.CSSProperties,
  card: {
    margin: '0 auto',
    backgroundColor: C.bgCard,
    overflow: 'hidden' as const,
    borderRadius: SIZE.radius,
    maxWidth: SIZE.cardMax } as React.CSSProperties,
  spacerCard: {
    margin: '0 auto',
    maxWidth: SIZE.cardMax } as React.CSSProperties,
  fullWidth: {
    padding: 0,
    width: '100%' } as React.CSSProperties,

  // Decorative bar
  barEven: {
    width: SIZE.barW,
    height: SIZE.barH,
    borderRadius: SIZE.barRadius,
    backgroundColor: C.barBlue } as React.CSSProperties,
  barOdd: {
    width: SIZE.barW,
    height: SIZE.barH,
    borderRadius: SIZE.barRadius,
    backgroundColor: C.barGold } as React.CSSProperties,
  barGap: {
    width: SIZE.barGap,
    height: SIZE.barH } as React.CSSProperties,

  // Spacers
  spacer: (h: number) => ({ fontSize: SIZE.base, height: `${h}px` }) as React.CSSProperties,
  miniSpacer: { fontSize: SIZE.base, lineHeight: SIZE.lhSpacer, margin: 0 } as React.CSSProperties,

  // Cell padding
  cell: {
    textAlign: 'left' as const,
    padding: SIZE.cellPad } as React.CSSProperties,
  separator: {
    lineHeight: '1px' } as React.CSSProperties,
  separatorBar: {
    backgroundColor: C.border
   } as React.CSSProperties,

  // Brand
  brand: {
    margin: 0,
    fontSize: SIZE.xl,
    fontWeight: 'bold' as const,
    color: C.barBlue,
    letterSpacing: '-0.5px' } as React.CSSProperties,

  // Typography
  heading: {
    fontStyle: 'normal',
    fontWeight: 400,
    fontSize: SIZE.sm,
    lineHeight: SIZE.lhHeading,
    margin: 0,
    color: C.textHeading } as React.CSSProperties,
  greeting: {
    fontStyle: 'normal',
    fontWeight: 400,
    fontSize: SIZE.base,
    lineHeight: SIZE.lhBody,
    color: C.textMuted,
    margin: 0
  } as React.CSSProperties,

  bodyText: {
    textAlign: 'left' as const,
    padding: SIZE.cellPad,
    fontWeight: 400,
    fontSize: SIZE.base,
    lineHeight: SIZE.lhBody,
    color: C.textBody
  } as React.CSSProperties,
  sectionTitle: {
    fontStyle: 'normal',
    fontWeight: 600,
    fontSize: SIZE.base,
    lineHeight: SIZE.lhBody,
    margin: 0,
    color: C.textHeading
  } as React.CSSProperties,
  label: { fontStyle: 'normal', fontWeight: 600, fontSize: SIZE.base, lineHeight: SIZE.lhValue, margin: 0, color: C.textLabel } as React.CSSProperties,
  value: { fontStyle: 'normal', fontWeight: 400, fontSize: SIZE.base, lineHeight: SIZE.lhValue, margin: 0 } as React.CSSProperties,
  valueMono: { fontStyle: 'normal', fontWeight: 400, fontSize: SIZE.base, lineHeight: SIZE.lhValue, margin: 0, fontFamily: 'monospace' } as React.CSSProperties,
  valueSub: { fontStyle: 'normal', fontWeight: 400, fontSize: SIZE.base, lineHeight: SIZE.lhValue, margin: 0, color: C.textMuted } as React.CSSProperties,

  // Payment rows
  payCell: { verticalAlign: 'baseline' as const } as React.CSSProperties,
  payLabel: { fontSize: SIZE.base, fontStyle: 'normal', fontWeight: 400, lineHeight: SIZE.lhValue, margin: 0, color: C.textMuted } as React.CSSProperties,
  payValue: { fontSize: SIZE.base, fontStyle: 'normal', fontWeight: 400, lineHeight: SIZE.lhValue, margin: 0, textAlign: 'right' as const } as React.CSSProperties,
  payPaid: { fontSize: SIZE.base, fontStyle: 'normal', fontWeight: 600, lineHeight: SIZE.lhValue, margin: 0, textAlign: 'right' as const, color: C.green } as React.CSSProperties,
  payRemLabel: { fontSize: SIZE.base, fontStyle: 'normal', fontWeight: 600, lineHeight: SIZE.lhValue, margin: 0 } as React.CSSProperties,
  payRemValue: { fontSize: SIZE.base, fontStyle: 'normal', fontWeight: 600, lineHeight: SIZE.lhValue, margin: 0, textAlign: 'right' as const, color: COLORS.badgeAmberText } as React.CSSProperties,

  // Note
  noteText: { textAlign: 'left' as const, fontWeight: 400, fontSize: SIZE.base, lineHeight: SIZE.lhBody, color: C.textBody, margin: 0 } as React.CSSProperties,

  // Policies
  policyCell: { textAlign: 'left' as const, padding: SIZE.cellPad, fontWeight: 400, fontSize: SIZE.base, lineHeight: SIZE.lhValue, color: C.textMuted } as React.CSSProperties,
  policyItem: { margin: `0 0 ${SIZE.gapXs}px 0` } as React.CSSProperties,

  // Help
  helpTitle: { fontSize: SIZE.sm, lineHeight: SIZE.lhHelp, fontWeight: 600, color: C.helpText, margin: 0 } as React.CSSProperties,
  helpDesc: { fontSize: SIZE.base, color: C.helpText, margin: 0 } as React.CSSProperties,
  helpBg: { padding: 0, width: '100%', backgroundColor: C.bgHelpCard } as React.CSSProperties,
  helpLabel: { fontSize: SIZE.base, lineHeight: SIZE.lhHelpLabel, color: C.textMuted, margin: `0 0 ${SIZE.gapXs}px 0` } as React.CSSProperties,
  helpLink: { margin: 0, color: C.accent, display: 'block' as const, fontFamily: 'sans-serif', fontSize: SIZE.base, fontWeight: 700, lineHeight: SIZE.lhHelpLink, padding: 0, textAlign: 'left' as const, textDecoration: 'none', whiteSpace: 'nowrap' as const } as React.CSSProperties,
  helpDivider: { padding: SIZE.cellPad, borderLeft: `1px solid ${C.borderLight}` } as React.CSSProperties,

  // Footer
  footerTop: { 
    color: C.footerText,
    fontSize: SIZE.base,
    lineHeight: SIZE.lhFooter,
    paddingBottom: `${SIZE.gapMd}px`,
    paddingLeft: `${SIZE.gapMd}px`,
    paddingRight: `${SIZE.gapMd}px`,
    textAlign: 'center' as const,
    borderBottom: `1px solid ${C.border}` } as React.CSSProperties,
  footerBottom: {
    color: C.footerText,
    fontSize: SIZE.base,
    lineHeight: SIZE.lhFooter,
    paddingBottom: `${SIZE.gapLg}px`,
    paddingLeft: `${SIZE.gapMd}px`,
    paddingRight: `${SIZE.gapMd}px`,
    paddingTop: `${SIZE.gapLg}px`,
    textAlign: 'center' as const } as React.CSSProperties,
};

// ─── Component ──────────────────────────────────────────────

export const ReservationConfirmationEmail: React.FC<ReservationConfirmationProps> = ({
  reservation,
  payment,
  customMessage,
}) => {
  const t = texts.reservationConfirmation;
  const propertyName = reservation.property_name || reservation.villa_name || 'Villa';

  const checkin = new Date(reservation.checkin_date);
  const checkout = new Date(reservation.checkout_date);
  const nights = Math.max(1, Math.round((checkout.getTime() - checkin.getTime()) / 86400000));

  return (
    <html>
      <head>
        <meta charSet="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>{`${t.header} — ${reservation.booking_code}`}</title>
      </head>
      <body style={S.body}>

        {/* ═══ OUTER WRAPPER ═══ */}
        <table align="center" role="presentation" cellSpacing="0" cellPadding="0" border={0} width="100%" style={S.outerWrap}>
          <tbody>
            <tr>
              <td>

                {/* ═══ MAIN CARD ═══ */}
                <table align="center" role="presentation" cellSpacing="0" cellPadding="0" border={0} width="600" style={S.card}>

                  {/* ── Decorative color bar ── */}
                  <tr>
                    <td>
                      <table cellSpacing="0" cellPadding="0" border={0} style={S.fullWidth}>
                        <tr style={{ overflow: 'hidden', whiteSpace: 'nowrap' }}>
                          {Array.from({ length: 12 }).map((_, i) => (
                            <React.Fragment key={i}>
                              <td style={i % 2 === 0 ? S.barEven : S.barOdd} />
                              {i < 11 && <td style={S.barGap} />}
                            </React.Fragment>
                          ))}
                        </tr>
                      </table>
                    </td>
                  </tr>

                  {/* Spacer */}
                  <tr><td style={S.spacer(SIZE.gapLg)}>&nbsp;</td></tr>

                  {/* ── Brand ── */}
                  <tr>
                    <td style={S.cell}>
                      <p style={S.brand}>{texts.brand.name}</p>
                    </td>
                  </tr>

                  {/* ── Content ── */}
                  <tr>
                    <td>
                      <table cellSpacing="0" cellPadding="0" border={0} style={S.fullWidth}>

                        <tr><td style={S.spacer(SIZE.gapXl)}>&nbsp;</td></tr>

                        {/* Heading */}
                        <tr>
                          <td style={S.cell}>
                            <p style={S.heading}>Reservasi Anda telah dikonfirmasi</p>
                          </td>
                        </tr>

                        <tr><td style={S.spacer(SIZE.gapMd)}>&nbsp;</td></tr>

                        {/* Greeting */}
                        <tr>
                          <td style={S.cell}>
                            <p style={S.greeting}>Yth. {reservation.guest_name},</p>
                          </td>
                        </tr>

                        {/* Body */}
                        <tr>
                          <td style={S.bodyText}>
                            <p>{customMessage || `Terima kasih telah memilih ${texts.brand.name}! Reservasi Anda dengan kode ${reservation.booking_code} telah dikonfirmasi dan pembayaran Anda sedang kami proses.`}</p>
                            <p>Detail konfirmasi dan informasi pembayaran dapat dilihat di bawah ini.</p>
                          </td>
                        </tr>

                        {/* Separator */}
                        <tr><td style={S.separator}><div style={S.separatorBar}>&nbsp;</div></td></tr>

                        <tr><td style={S.spacer(SIZE.gapMd)}>&nbsp;</td></tr>

                        {/* ── DETAIL RESERVASI ── */}
                        <tr><td style={S.cell}><p style={S.sectionTitle}>Detail Reservasi</p></td></tr>

                        <tr><td style={S.spacer(SIZE.gapMd)}>&nbsp;</td></tr>

                        {/* Kode Booking */}
                        <tr>
                          <td style={S.cell}>
                            <p style={S.label}>KODE BOOKING</p>
                            <p style={S.miniSpacer}>&nbsp;</p>
                            <p style={S.valueMono}>{reservation.booking_code}</p>
                          </td>
                        </tr>

                        <tr><td style={S.spacer(SIZE.gapMd)}>&nbsp;</td></tr>

                        {/* Properti */}
                        <tr>
                          <td style={S.cell}>
                            <p style={S.label}>PROPERTI</p>
                            <p style={S.miniSpacer}>&nbsp;</p>
                            <p style={S.value}>{propertyName}</p>
                          </td>
                        </tr>

                        <tr><td style={S.spacer(SIZE.gapMd)}>&nbsp;</td></tr>

                        {/* Detail Menginap */}
                        <tr>
                          <td style={S.cell}>
                            <p style={S.label}>DETAIL MENGINAP</p>
                            <p style={S.miniSpacer}>&nbsp;</p>
                            <p style={S.value}>{formatDate(reservation.checkin_date)} — {formatDate(reservation.checkout_date)} ({nights} {t.fields.nights})</p>
                            <p style={S.valueSub}>{reservation.guest_count || 1} tamu</p>
                          </td>
                        </tr>

                        <tr><td style={S.spacer(SIZE.gapMd)}>&nbsp;</td></tr>

                        {/* ── DETAIL PEMBAYARAN ── */}
                        <tr>
                          <td style={S.cell}>
                            <p style={S.label}>DETAIL PEMBAYARAN</p>
                            <p style={S.miniSpacer}>&nbsp;</p>
                          </td>
                        </tr>

                        <tr>
                          <td style={S.cell}>
                            <table align="left" role="presentation" cellSpacing="0" cellPadding="0" border={0} width="100%">
                              <tr>
                                <td style={S.payCell}><p style={S.payLabel}>Total Reservasi</p></td>
                                <td style={S.payCell}><p style={S.payValue}>{formatCurrency(payment.total_amount)}</p></td>
                              </tr>
                              <tr>
                                <td style={S.payCell}><p style={S.payLabel}>Telah Dibayar</p></td>
                                <td style={S.payCell}><p style={S.payPaid}>{formatCurrency(payment.paid_amount)}</p></td>
                              </tr>
                              {payment.remaining_amount > 0 && (
                                <tr>
                                  <td style={S.payCell}><p style={S.payRemLabel}>Sisa Pembayaran</p></td>
                                  <td style={S.payCell}><p style={S.payRemValue}>{formatCurrency(payment.remaining_amount)}</p></td>
                                </tr>
                              )}
                            </table>
                          </td>
                        </tr>

                        <tr><td style={S.spacer(SIZE.gapXs)}>&nbsp;</td></tr>

                        {/* Note */}
                        {payment.remaining_amount > 0 && (
                          <tr>
                            <td style={S.cell}>
                              <p style={S.noteText}>
                                <em>{t.schedule.nextPayment}{payment.due_date ? ` Batas pelunasan: ${formatDate(payment.due_date)}.` : ''}</em>
                              </p>
                            </td>
                          </tr>
                        )}

                        <tr><td style={S.spacer(SIZE.gapMd)}>&nbsp;</td></tr>

                        {/* Bank details */}
                        {payment.remaining_amount > 0 && (
                          <>
                            <tr>
                              <td style={S.cell}>
                                <p style={S.label}>TRANSFER KE</p>
                                <p style={S.miniSpacer}>&nbsp;</p>
                                <p style={S.value}>{texts.bankDetails.name}</p>
                                <p style={{ ...S.value, fontWeight: 600 }}>{texts.bankDetails.accountNumber} — {texts.bankDetails.accountName}</p>
                              </td>
                            </tr>
                            <tr><td style={S.spacer(SIZE.gapMd)}>&nbsp;</td></tr>
                          </>
                        )}

                        {/* Policies */}
                        <tr><td style={S.separator}><div style={S.separatorBar}>&nbsp;</div></td></tr>
                        <tr><td style={S.spacer(SIZE.gapMd)}>&nbsp;</td></tr>
                        <tr>
                          <td style={S.policyCell}>
                            <p style={S.policyItem}>• {t.policies.checkinTime}</p>
                            <p style={S.policyItem}>• {t.policies.checkoutTime}</p>
                            <p style={{ margin: 0 }}>• {t.policies.cancellation}</p>
                          </td>
                        </tr>

                        <tr><td style={S.spacer(SIZE.gapLg)}>&nbsp;</td></tr>
                      </table>
                    </td>
                  </tr>
                </table>

                {/* ═══ SPACER ═══ */}
                <table align="center" role="presentation" cellSpacing="0" cellPadding="0" border={0} width="600" style={S.spacerCard}>
                  <tr><td style={S.spacer(SIZE.gapMd)}>&nbsp;</td></tr>
                </table>

                {/* ═══ HELP CARD ═══ */}
                <table align="center" role="presentation" cellSpacing="0" cellPadding="0" border={0} width="600" style={S.card}>
                  <tr><td style={S.spacer(SIZE.gapMd)}>&nbsp;</td></tr>

                  <tr>
                    <td style={{ ...S.cell, paddingBottom: `${SIZE.gapSm}px` }}>
                      <p style={S.helpTitle}>{texts.help.title}</p>
                    </td>
                  </tr>

                  <tr>
                    <td style={S.cell}>
                      <p style={S.helpDesc}>{texts.help.message}</p>
                    </td>
                  </tr>

                  <tr>
                    <td>
                      <table cellSpacing="0" cellPadding="0" border={0} style={S.helpBg}>
                        <tr><td style={S.spacer(SIZE.gapMd)}>&nbsp;</td></tr>
                        <tr>
                          <td style={S.cell}>
                            <p style={S.helpLabel}>Untuk tanggapan cepat</p>
                            <a href={`${texts.contacts.whatsapp}?text=Halo%20Admin%2C%20saya%20ingin%20bertanya%20tentang%20booking%20${reservation.booking_code}`} style={S.helpLink}>
                              WhatsApp
                            </a>
                          </td>
                          <td style={S.helpDivider}>
                            <p style={S.helpLabel}>Untuk hal lainnya</p>
                            <a href={`mailto:${texts.contacts.email}`} style={S.helpLink}>
                              {texts.contacts.email}
                            </a>
                          </td>
                        </tr>
                        <tr><td style={S.spacer(SIZE.gapMd)}>&nbsp;</td></tr>
                      </table>
                    </td>
                  </tr>
                </table>

                {/* ═══ SPACER ═══ */}
                <table align="center" role="presentation" cellSpacing="0" cellPadding="0" border={0} width="600" style={S.spacerCard}>
                  <tr><td style={S.spacer(SIZE.gapMd)}>&nbsp;</td></tr>
                </table>

                {/* ═══ FOOTER ═══ */}
                <table align="center" role="presentation" cellSpacing="0" cellPadding="0" border={0} width="600" style={{ ...S.spacerCard, borderRadius: SIZE.radius }}>
                  <tr>
                    <td style={S.footerTop}>
                      Email ini ditujukan untuk {reservation.guest_name}, terkait reservasi {reservation.booking_code}. Mohon tidak membalas email ini.
                    </td>
                  </tr>
                  <tr>
                    <td style={S.footerBottom}>
                      © {new Date().getFullYear()} {texts.footer.copyright}
                    </td>
                  </tr>
                </table>

              </td>
            </tr>
          </tbody>
        </table>

      </body>
    </html>
  );
};

export default ReservationConfirmationEmail;