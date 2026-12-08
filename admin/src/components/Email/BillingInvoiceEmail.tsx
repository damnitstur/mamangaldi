import React from 'react';
import texts from '../../constants/reservationEmailTexts.json';

export interface BillingInvoiceEmailProps {
  guestName: string;
  villaName: string;
  bookingCode: string;
  checkinDate: string;
  checkoutDate: string;
  billing: {
    id: number;
    label: string;
    billingType: string;
    amount: number;
    dueDate: string | null;
    paymentMethodMode: 'manual' | 'midtrans' | 'both';
    paymentUrl?: string | null;
  };
  
  bankAccount?: {
    bank_name: string;
    account_name: string;
    account_number: string;
  } | null;
  adminWhatsapp?: string;
  adminPhone?: string;
}

function fmtCurrency(n: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(n);
}

function fmtDate(d: string | null) {
  if (!d) return '-';
  try {
    return new Date(d).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return d;
  }
}

function billingTypeLabel(type: string) {
  const map: Record<string, string> = {
    down_payment: 'Uang Muka (DP)',
    dp_installment: 'Cicilan DP',
    settlement: 'Pelunasan',
    deposit: 'Deposito',
    custom: 'Pembayaran',
  };
  return map[type] ?? 'Pembayaran';
}

const color = {
  brand: '#0C2C27',
  white: '#ffffff',
  text: '#202124',
  muted: '#737373',
  subtle: '#9AA0A6',
  border: '#F0F4F9',
  bgPage: '#ffffff',
  bgOuter: '#F0F4F9',
  bgCard: '#ffffff',
  link: '#35248C',
  accent: '#10a37f',
  ctaBg: '#202124',
};

const size = {
  sm: '0.85em',
  base: '1em',
  lg: '1.2em',
  hero: '1.4em',
  totalAmount: '19px',
};

const space = {
  xs: '4px',
  sm: '8px',
  md: '12px',
  lg: '20px',
  xl: '24px',
  xxl: '48px',
};

const br = {
  sm: '6px',
  md: '12px',
};

const FONT =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue', sans-serif";

const s = {
  outerTd: {
    fontFamily: FONT,
    fontSize: size.base,
    minHeight: '100%',
    lineHeight: '155%',
    backgroundColor: color.bgPage,
    color: color.text,
  } as React.CSSProperties,

  container: {
    maxWidth: '1024px',
    width: '100%',
    backgroundColor: color.bgOuter,
    borderRadius: br.md,
    lineHeight: '155%',
    color: color.text,
    overflow: 'hidden',
  } as React.CSSProperties,

  contentTd: {
    paddingTop: space.xxl,
    paddingRight: space.md,
    paddingBottom: space.xl,
    paddingLeft: space.md,
  } as React.CSSProperties,

  h3: {
    margin: 0,
    padding: 0,
    fontSize: size.hero,
    lineHeight: '1.08em',
    paddingTop: '0.389em',
    fontWeight: 600,
  } as React.CSSProperties,

  p: {
    margin: 0,
    padding: 0,
    fontSize: size.base,
    paddingTop: '0.5em',
    paddingBottom: '0.5em',
  } as React.CSSProperties,

  pSpacer: {
    margin: 0,
    padding: 0,
    fontSize: size.base,
    paddingTop: '0.5em',
    paddingBottom: '0.5em',
    lineHeight: '1.5%',
  } as React.CSSProperties,

  pLabel: {
    margin: 0,
    padding: 0,
    fontSize: size.base,
    paddingTop: '0.5em',
    paddingBottom: '0.5em',
    lineHeight: '1%',
    color: color.muted,
  } as React.CSSProperties,

  pValue: {
    margin: 0,
    padding: 0,
    fontSize: size.base,
    paddingTop: '0.5em',
    paddingBottom: '0.5em',
  } as React.CSSProperties,

  pSpacerBreak: {
    margin: 0,
    padding: 0,
    fontSize: size.base,
    paddingTop: '0.5em',
    paddingBottom: '0.5em',
    lineHeight: '100%',
  } as React.CSSProperties,

  pFieldLabel: {
    margin: 0,
    padding: 0,
    fontSize: size.base,
    paddingTop: '0',
    paddingBottom: '2px',
    color: color.muted,
    lineHeight: '1.2',
  } as React.CSSProperties,

  pFieldValue: {
    margin: 0,
    padding: 0,
    fontSize: size.base,
    paddingTop: '0',
    paddingBottom: '14px',
    lineHeight: '1.4',
  } as React.CSSProperties,

  cardHeader: {
    padding: `${space.sm} ${space.lg} ${space.sm} ${space.lg}`,
    boxSizing: 'border-box' as const,
    backgroundColor: color.bgCard,
    borderTopWidth: 0,
    borderRightWidth: 0,
    borderBottomWidth: '2.5px' as any,
    borderBottomStyle: 'dashed' as const,
    borderBottomColor: color.text,
    borderLeftWidth: 0,
    borderRadius: `${br.md} ${br.md} 0px 0px`,
  } as React.CSSProperties,

  cardBody: {
    padding: `${space.sm} ${space.lg} ${space.sm} ${space.lg}`,
    boxSizing: 'border-box' as const,
    borderStyle: 'solid' as const,
    borderRadius: `0px 0px ${br.md} ${br.md}`,
    backgroundColor: color.bgCard,
  } as React.CSSProperties,

  cardFull: {
    padding: `${space.sm} ${space.lg} ${space.sm} ${space.lg}`,
    boxSizing: 'border-box' as const,
    borderRadius: br.md,
    backgroundColor: color.bgCard,
  } as React.CSSProperties,

  totalAmount: {
    margin: 0,
    padding: 0,
    fontSize: size.totalAmount,
    paddingTop: '0.5em',
    paddingBottom: '0.5em',
    lineHeight: '100%',
    letterSpacing: '0.5px',
  } as React.CSSProperties,

  contactTd: {
    backgroundColor: color.bgCard,
    borderRadius: br.md,
    paddingTop: space.md,
    paddingRight: space.md,
    paddingBottom: space.xs,
    paddingLeft: space.md,
  } as React.CSSProperties,

  socialTd: {
    paddingRight: space.sm,
    width: '24px',
    boxSizing: 'content-box' as const,
  } as React.CSSProperties,

  socialImg: {
    display: 'block' as const,
    outline: 'none',
    border: 'none',
    textDecoration: 'none',
  } as React.CSSProperties,

  footerWrap: { fontSize: size.sm,
    backgroundColor: '#94381A',
    paddingTop: space.xl,
    paddingRight: space.xl,
    paddingBottom: space.xl,
    paddingLeft: space.xl, 
  } as React.CSSProperties,

  footerText: {
    margin: 0,
    padding: 0,
    fontSize: size.base,
    color: '#f0e5d3',
    paddingTop: '0.5em',
    paddingBottom: '0.5em',
  } as React.CSSProperties,

  footerLink: {
    textDecorationLine: 'none' as const,
    textDecoration: 'underline' as const,
  } as React.CSSProperties,

  ctaTd: {
    backgroundColor: color.ctaBg,
    borderRadius: br.sm,
    padding: `${space.md} ${space.xl}`,
  } as React.CSSProperties,

  ctaLink: {
    color: color.white,
    fontFamily: FONT,
    fontSize: size.base,
    fontWeight: 700,
    textDecoration: 'none',
    display: 'block' as const,
  } as React.CSSProperties,
};

export const BillingInvoiceEmail: React.FC<BillingInvoiceEmailProps> = ({
  guestName,
  villaName,
  bookingCode,
  checkinDate,
  checkoutDate,
  billing,
  bankAccount,
  adminWhatsapp,
  adminPhone,
}) => {
  const t = texts.billingInvoice;
  const adminWa = adminWhatsapp ?? texts.contacts.whatsapp;
  const adminTel = adminPhone ?? '+62 851-5515-7012';

  const showTransfer =
    billing.paymentMethodMode === 'manual' || billing.paymentMethodMode === 'both';
  const showMidtrans =
    (billing.paymentMethodMode === 'midtrans' || billing.paymentMethodMode === 'both') &&
    billing.paymentUrl;

  return (
    <html dir="ltr" lang="id">
      <head>
        <meta content="width=device-width" name="viewport" />
        <link rel="preload" as="image" href={texts.social.instagram.icon} />
        <link rel="preload" as="image" href={texts.social.tiktok.icon} />
        <meta content="text/html; charset=UTF-8" httpEquiv="Content-Type" />
        <meta name="x-apple-disable-message-reformatting" />
        <meta content="IE=edge" httpEquiv="X-UA-Compatible" />
        <meta content="telephone=no,address=no,email=no,date=no,url=no" name="format-detection" />
        <title>{`Rincian Pembayaran ${billing.label} — ${villaName}`}</title>
      </head>
      <body style={{ backgroundColor: '#ffffff' }}>
        <table
          border={0}
          width="100%"
          cellPadding={0}
          cellSpacing={0}
          role="presentation"
          align="center"
        >
          <tbody>
            <tr>
              <td style={s.outerTd}>
                <table
                  align="left"
                  width="100%"
                  border={0}
                  cellPadding={0}
                  cellSpacing={0}
                  role="presentation"
                  style={s.container}
                >
                  <tbody>
                    <tr style={{ width: '100%' }}>
                      <td style={s.contentTd}>
                        <h3 style={s.h3}>
                          Yth, <span>{guestName}</span>
                        </h3>
                        <p style={s.p}>{t.greeting}</p>
                        <p style={s.pSpacer}>
                          <br />
                        </p>
                        <table
                          width="100%"
                          border={0}
                          cellPadding={0}
                          cellSpacing={0}
                          role="presentation"
                          style={s.cardHeader}
                        >
                          <tbody>
                            <tr>
                              <td>
                                <p style={s.p}>
                                  <strong>Detail Pembayaran</strong>
                                </p>
                              </td>
                            </tr>
                          </tbody>
                        </table>
                        <table
                          width="100%"
                          border={0}
                          cellPadding={0}
                          cellSpacing={0}
                          role="presentation"
                          style={s.cardBody}
                        >
                          <tbody>
                            <tr>
                              <td>
                                <p style={s.pFieldLabel}>{t.fields.bookingCode}:</p>
                                <p style={s.pFieldValue}>
                                  <strong>{bookingCode}</strong>
                                </p>

                                <p style={s.pFieldLabel}>{t.fields.billingType}:</p>
                                <p style={s.pFieldValue}>
                                  <strong>
                                    {billing.label} &middot; {billingTypeLabel(billing.billingType)}
                                  </strong>
                                </p>

                                <p style={s.pFieldLabel}>{t.fields.villa}:</p>
                                <p style={s.pFieldValue}>
                                  <strong>{villaName}</strong>
                                </p>

                                <p style={s.pFieldLabel}>{t.fields.checkin}:</p>
                                <p style={s.pFieldValue}>
                                  <strong>
                                    {fmtDate(checkinDate)}, {t.fields.checkinTime}
                                  </strong>
                                </p>

                                <p style={s.pFieldLabel}>{t.fields.checkout}:</p>
                                <p
                                  style={{
                                    ...s.pFieldValue,
                                    paddingBottom: billing.dueDate ? '14px' : '4px',
                                  }}
                                >
                                  <strong>
                                    {fmtDate(checkoutDate)}, {t.fields.checkoutTime}
                                  </strong>
                                </p>
                              </td>
                            </tr>
                          </tbody>
                        </table>
                        <p style={s.pSpacerBreak}>
                          <br />
                        </p>
                        <table
                          width="100%"
                          border={0}
                          cellPadding={0}
                          cellSpacing={0}
                          role="presentation"
                          style={s.cardHeader}
                        >
                          <tbody>
                            <tr>
                              <td>
                                <p style={s.p}>
                                  <strong>{t.amount.label}</strong>
                                </p>
                              </td>
                            </tr>
                          </tbody>
                        </table>
                        <table
                          width="100%"
                          border={0}
                          cellPadding={0}
                          cellSpacing={0}
                          role="presentation"
                          style={{
                            ...s.cardBody,
                            paddingBottom: '10px',
                            borderColor: '#000000',
                          }}
                        >
                          <tbody>
                            <tr>
                              <td>
                                <p style={s.totalAmount}>
                                  <strong>{fmtCurrency(billing.amount)}</strong>
                                </p>
                              </td>
                            </tr>
                          </tbody>
                        </table>
                        {billing.dueDate && (
                          <table
                            width="100%"
                            border={0}
                            cellPadding={0}
                            cellSpacing={0}
                            role="presentation"
                          >
                            <tbody>
                              <tr>
                                <td style={{...s.pFieldLabel, paddingLeft: space.xl, marginTop: space.xl, marginBottom: space.xl}}>
                                  <p>Selesaikan sebelum: <strong>{fmtDate(billing.dueDate)}</strong></p>
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        )}
                        {showMidtrans && (
                          <>
                            <p style={s.pSpacer}>
                              <br />
                            </p>
                            <table cellPadding={0} cellSpacing={0} border={0} role="presentation">
                              <tbody>
                                <tr>
                                  <td style={s.ctaTd}>
                                    <a href={billing.paymentUrl!} style={s.ctaLink}>
                                      {t.cta.payNow}
                                    </a>
                                  </td>
                                </tr>
                              </tbody>
                            </table>
                          </>
                        )}
                        {showTransfer && bankAccount && (
                          <>
                            <p style={s.pSpacer}>
                              <br />
                            </p>
                            <table
                              width="100%"
                              border={0}
                              cellPadding={0}
                              cellSpacing={0}
                              role="presentation"
                              style={s.cardHeader}
                            >
                              <tbody>
                                <tr>
                                  <td>
                                    <p style={s.p}>
                                      <strong>{t.bank.title}</strong>
                                    </p>
                                  </td>
                                </tr>
                              </tbody>
                            </table>
                            <table
                              width="100%"
                              border={0}
                              cellPadding={0}
                              cellSpacing={0}
                              role="presentation"
                              style={{ ...s.cardBody, borderRadius: '0px 0px 12px 12px' }}
                            >
                              <tbody>
                                <tr>
                                  <td>
                                    <p style={s.pFieldLabel}>{t.bank.fieldBank}:</p>
                                    <p style={s.pFieldValue}>
                                      <strong>{bankAccount.bank_name}</strong>
                                    </p>

                                    <p style={s.pFieldLabel}>{t.bank.fieldName}:</p>
                                    <p style={s.pFieldValue}>
                                      <strong>{bankAccount.account_name}</strong>
                                    </p>

                                    <p style={s.pFieldLabel}>{t.bank.fieldNumber}:</p>
                                    <p style={{ ...s.pFieldValue, paddingBottom: '4px' }}>
                                      <strong>{bankAccount.account_number}</strong>
                                    </p>
                                  </td>
                                </tr>
                              </tbody>
                            </table>
                          </>
                        )}
                        <p style={s.pSpacer}>
                          <br />
                        </p>
                        <table
                          width="100%"
                          border={0}
                          cellPadding={0}
                          cellSpacing={0}
                          role="presentation"
                          style={s.cardFull}
                        >
                          <tbody>
                            <tr>
                              <td>
                                <p style={s.p}>
                                  <strong>Punya pertanyaan?</strong>
                                </p>
                                <p style={s.p}>Temukan jawaban Anda dengan cepat di Help Center.</p>
                              </td>
                            </tr>
                          </tbody>
                        </table>
                        <p style={s.pSpacer}>
                          <br />
                        </p>
                        <table
                          align="center"
                          width="100%"
                          border={0}
                          cellPadding={0}
                          cellSpacing={0}
                          role="presentation"
                        >
                          <tbody style={{ width: '100%' }}>
                            <tr style={{ width: '100%' }}>
                              <td style={s.contactTd}>
                                <p style={s.p}>
                                  <strong>{t.contact.quickResponse}</strong>
                                </p>
                                <p style={s.p}>
                                  <a
                                    href={adminWa}
                                    style={{ color: '#10a37f', textDecoration: 'none' }}
                                  >
                                    {t.contact.quickResponseAction}
                                  </a>
                                </p>
                              </td>

                              <td style={{ width: '12px' }} />

                              <td style={s.contactTd}>
                                <p style={s.p}>
                                  <strong>{t.contact.urgent}</strong>
                                </p>
                                <p style={s.p}>{adminTel}</p>
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </td>
                    </tr>
                    <tr style={{ width: '100%' }}>
                      <td>
                        <table
                          align="center"
                          width="100%"
                          border={0}
                          cellPadding={0}
                          cellSpacing={0}
                          role="presentation"
                          style={s.footerWrap}
                        >
                          <tbody>
                            <tr>
                              <td align="left" valign="middle">
                                <a
                                  href={texts.social.logo.url}
                                  rel="noopener noreferrer"
                                  target="_blank"
                                >
                                  <img
                                    alt={texts.brand.name}
                                    height={24}
                                    width={68}
                                    src={texts.social.logo.icon}
                                    style={s.socialImg}
                                  />
                                </a>
                              </td>
                              <td align="right" valign="middle">
                                <table
                                  align="right"
                                  border={0}
                                  cellPadding={0}
                                  cellSpacing={0}
                                  role="presentation"
                                >
                                  <tbody>
                                    <tr>
                                      <td align="center" style={s.socialTd}>
                                        <a
                                          href={texts.social.instagram.url}
                                          rel="noopener noreferrer"
                                          target="_blank"
                                        >
                                          <img
                                            alt="Instagram"
                                            height={24}
                                            width={24}
                                            src={texts.social.instagram.icon}
                                            style={s.socialImg}
                                          />
                                        </a>
                                      </td>

                                      <td align="center" style={s.socialTd}>
                                        <a
                                          href={texts.social.tiktok.url}
                                          rel="noopener noreferrer"
                                          target="_blank"
                                        >
                                          <img
                                            alt="TikTok"
                                            height={24}
                                            width={24}
                                            src={texts.social.tiktok.icon}
                                            style={s.socialImg}
                                          />
                                        </a>
                                      </td>

                                      <td align="center" style={s.socialTd}>
                                        <a
                                          href={texts.social.facebook.url}
                                          rel="noopener noreferrer"
                                          target="_blank"
                                        >
                                          <img
                                            alt="Facebook"
                                            height={24}
                                            width={24}
                                            src={texts.social.facebook.icon}
                                            style={s.socialImg}
                                          />
                                        </a>
                                      </td>

                                      {texts.social.website && (
                                        <td align="center" style={s.socialTd}>
                                          <a
                                            href={texts.social.website.url}
                                            rel="noopener noreferrer"
                                            target="_blank"
                                          >
                                            <img
                                              alt="Website"
                                              height={24}
                                              width={24}
                                              src={texts.social.website.icon}
                                              style={s.socialImg}
                                            />
                                          </a>
                                        </td>
                                      )}
                                    </tr>
                                  </tbody>
                                </table>
                              </td>
                            </tr>

                            <tr>
                              <td colSpan={2} align="left">
                                <p style={s.footerText}>
                                  {t.footer.note}
                                  <br />
                                  <br />
                                  &copy; {new Date().getFullYear()}{' '}
                                  <a
                                    href={texts.contacts.website}
                                    style={s.footerLink}
                                    rel="noopener noreferrer nofollow"
                                    target="_blank"
                                  >
                                    {texts.brand.name}
                                  </a>
                                </p>
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>
          </tbody>
        </table>
      </body>
    </html>
  );
};

export default BillingInvoiceEmail;
