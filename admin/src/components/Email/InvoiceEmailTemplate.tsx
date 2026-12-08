import React from 'react';
import emailTexts from '../../constants/invoiceEmailTexts.json';

/* ─── Helpers ─────────────────────────────────────────────────────────────── */

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);

const formatDate = (dateString: string | null): string => {
  if (!dateString) return '-';
  try {
    return new Date(dateString).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return dateString;
  }
};

/* ─── Props ───────────────────────────────────────────────────────────────── */

export interface InvoiceEmailTemplateProps {
  invoice: any;
  customMessage?: string;
  midtransEnabled?: boolean;
}

/* ─── Stripo-compatible Email CSS ─────────────────────────────────────────── */

const EMAIL_CSS = `
.rollover:hover .rollover-first{max-height:0px!important;display:none!important}
.rollover:hover .rollover-second{max-height:none!important;display:block!important}
.rollover span{font-size:0px}
u+.body img~div div{display:none}
#outlook a{padding:0}
span.MsoHyperlink,span.MsoHyperlinkFollowed{color:inherit;mso-style-priority:99}
a.es-button{mso-style-priority:100!important;text-decoration:none!important}
a[x-apple-data-detectors],#MessageViewBody a{color:inherit!important;text-decoration:none!important;font-size:inherit!important;font-family:inherit!important;font-weight:inherit!important;line-height:inherit!important}
.es-desk-hidden{display:none;float:left;overflow:hidden;width:0;max-height:0;line-height:0;mso-hide:all}
body{width:100%;height:100%;font-family:arial,'helvetica neue',helvetica,sans-serif;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%}
table{mso-table-lspace:0pt;mso-table-rspace:0pt;border-spacing:0px}
table td,body,.es-wrapper{padding:0;Margin:0}
.es-content,.es-header,.es-footer{width:100%;table-layout:fixed!important}
img{display:block;font-size:14px;border:0;outline:none;text-decoration:none;margin:0}
p,hr{Margin:0}
h1,h2,h3,h4,h5,h6{Margin:0;font-family:arial,'helvetica neue',helvetica,sans-serif;mso-line-height-rule:exactly;letter-spacing:0}
p,a{mso-line-height-rule:exactly}
.es-left{float:left}
.es-right{float:right}
.es-menu td{border:0}
.es-menu div{vertical-align:middle;display:block}
.es-menu td a img{display:inline!important;vertical-align:middle}
sub,sup{display:inline-block;font-size:75%!important;line-height:1!important}
sub{vertical-align:bottom;mso-text-raise:-30%}
sup{mso-text-raise:30%;vertical-align:top}
strong{font-weight:700!important}
s{text-decoration:line-through}
ul,ol{font-family:arial,'helvetica neue',helvetica,sans-serif;padding:0px 0px 0px 40px;margin-top:15px;margin-bottom:15px}
ul li,ol li{color:#333333}
li{margin:0px 0px 15px;font-size:14px}
li p{mso-margin-bottom-alt:15px}
a{text-decoration:underline}
.es-module-link{text-decoration:none}
.es-menu td a{font-family:arial,'helvetica neue',helvetica,sans-serif;text-decoration:none;display:block}
.es-wrapper{width:100%;height:100%}
.es-wrapper-color{background-color:transparent}
.es-content-body p,.es-footer-body p,.es-header-body p,.es-infoblock p{font-family:arial,'helvetica neue',helvetica,sans-serif;line-height:150%;letter-spacing:0}
.es-header{background-color:transparent}
.es-header-body{background-color:#ffffff}
.es-header-body p{color:#333333;font-size:14px}
.es-header-body a{color:#1376c8;font-size:14px}
.es-footer{background-color:transparent}
.es-footer-body{background-color:#ffffff}
.es-footer-body p{color:#333333;font-size:14px}
.es-footer-body a{color:#1376c8;font-size:14px}
.es-content-body{background-color:#ffffff}
.es-content-body p{color:#333333;font-size:14px}
.es-content-body a{color:#1376c8;font-size:14px}
.es-infoblock p{font-size:12px;color:#cccccc}
.es-infoblock a{font-size:12px;color:#cccccc}
h1{font-size:40px;font-style:normal;font-weight:normal;line-height:120%;color:#333333}
h2{font-size:32px;font-style:normal;font-weight:normal;line-height:120%;color:#333333}
h3{font-size:28px;font-style:normal;font-weight:normal;line-height:120%;color:#333333}
h4{font-size:24px;font-style:normal;font-weight:normal;line-height:120%;color:#333333}
h5{font-size:20px;font-style:normal;font-weight:normal;line-height:120%;color:#333333}
h6{font-size:16px;font-style:normal;font-weight:normal;line-height:120%;color:#333333}
a.es-button,button.es-button,label.es-button{padding:10px 20px;display:inline-block;background:#0C2C27;border-radius:6px;font-size:14px;font-family:arial,'helvetica neue',helvetica,sans-serif;font-weight:bold;font-style:normal;line-height:120%;color:#ffffff;text-decoration:none!important;width:auto;text-align:center;letter-spacing:0;mso-padding-alt:0;mso-border-alt:10px solid #0C2C27}
.es-button-border{border-style:solid;border-color:#0C2C27;background:#0C2C27;border-width:0px 0px 2px 0px;display:inline-block;border-radius:6px;width:auto}
.es-fw,.es-fw .es-button{display:block}
.es-il,.es-il .es-button{display:inline-block}
.esd-block-image{font-size:0}
@media only screen and (max-width:600px){
  *[class="gmail-fix"]{display:none!important}
  p,a{line-height:150%!important}
  h1,h1 a,h2,h2 a,h3,h3 a,h4,h4 a,h5,h5 a,h6,h6 a{line-height:120%!important}
  h1{font-size:30px!important;text-align:left}
  h2{font-size:26px!important;text-align:left}
  h3{font-size:22px!important;text-align:left}
  h4{font-size:20px!important;text-align:left}
  h5{font-size:18px!important;text-align:left}
  h6{font-size:16px!important;text-align:left}
  .es-content table,.es-header table,.es-footer table,.es-content,.es-footer,.es-header{width:100%!important;max-width:600px!important}
  .adapt-img{width:100%!important;height:auto!important}
  .es-adapt-td{display:block!important;width:100%!important}
  .es-mobile-hidden,.es-hidden{display:none!important}
  .es-desk-hidden{width:auto!important;overflow:visible!important;float:none!important;max-height:inherit!important;line-height:inherit!important}
  tr.es-desk-hidden{display:table-row!important}
  table.es-desk-hidden{display:table!important}
  td.es-desk-hidden{display:table-cell!important}
  .es-m-p20b{padding-bottom:20px!important}
  .es-left,.es-right,.es-adaptive table{width:100%!important;border-collapse:separate!important}
  a.es-button,button.es-button,label.es-button,.es-button-border{display:inline-block!important}
  .es-m-fw,.es-m-fw.es-fw,.es-m-fw .es-button{display:block!important}
  .h-auto{height:auto!important}
}
`;

/* ─── MSO helper: inject raw HTML comment strings safely ──────────────────── */
const Mso = ({ html }: { html: string }) => (
  <span dangerouslySetInnerHTML={{ __html: html }} />
);

/* ─── Main Component ──────────────────────────────────────────────────────── */

export const InvoiceEmailTemplate: React.FC<InvoiceEmailTemplateProps> = ({
  invoice,
  customMessage,
  midtransEnabled = false,
}) => {
  const paymentLink  = invoice.payment_link || null;
  const totalPrice   = parseFloat(invoice.total_price  || '0');
  const paidAmount   = parseFloat(invoice.paid_amount  || '0');
  const dueAmount    = parseFloat(invoice.due_amount   || '0');
  const needsPayment = dueAmount > 0;

  const guestName = invoice.guest_name || invoice.customer_name || 'Pelanggan';
  const villaName = invoice.villa_name || 'Villa';
  const invoiceNo = invoice.invoice_no || '-';
  const subjectLine = `Reservasi Anda di ${villaName} — Invoice ${invoiceNo}`;

  const wa = emailTexts.contacts.whatsapp;
  const emailContact = emailTexts.contacts.email;

  /* ── Complete <head> as raw HTML (supports MSO conditional comments) ────── */
  const headHtml = `
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta http-equiv="X-UA-Compatible" content="IE=edge">
<meta name="format-detection" content="telephone=no">
<title>${subjectLine.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</title>
<!--[if (mso 16)]><style type="text/css">a{text-decoration:none}</style><![endif]-->
<!--[if gte mso 9]><style>sup{font-size:100%!important}</style><![endif]-->
<!--[if gte mso 9]><noscript><xml><o:OfficeDocumentSettings><o:AllowPNG></o:AllowPNG><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><![endif]-->
<!--[if mso]><xml><w:WordDocument xmlns:w="urn:schemas-microsoft-com:office:word"><w:DontUseAdvancedTypographyReadingMail/></w:WordDocument></xml><![endif]-->
<style type="text/css">${EMAIL_CSS}</style>
`;

  return (
    <html dir="ltr">
      {/* Raw head with MSO conditional comments */}
      <head dangerouslySetInnerHTML={{ __html: headHtml }} />

      <body className="body">
        {/* ── Preheader ──────────────────────────────────────────────────── */}
        <div style={{ display: 'none', maxHeight: '0', overflow: 'hidden', opacity: 0, fontSize: '1px', color: '#ffffff' }}>
          {needsPayment
            ? `Tagihan ${formatCurrency(dueAmount)} menunggu pembayaran — ${villaName}`
            : `Pembayaran lunas — terima kasih telah memilih ${villaName}`}
          &nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;
          &nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;
        </div>

        {/* ── Main wrapper ───────────────────────────────────────────────── */}
        <div dir="ltr" className="es-wrapper-color">
          <Mso html={`<!--[if gte mso 9]><v:background xmlns:v="urn:schemas-microsoft-com:vml" fill="t"><v:fill type="tile" color="transparent"></v:fill></v:background><![endif]-->`} />

          <table width="100%" cellSpacing="0" cellPadding="0" className="es-wrapper">
            <tbody>
              <tr>
                <td valign="top" className="esd-email-paddings">

                  {/* ── Content area ─────────────────────────────────────── */}
                  <table cellSpacing="0" cellPadding="0" align="center" className="es-content">
                    <tbody>
                      <tr>
                        <td align="center" className="esd-stripe">
                          <table align="center" width="600" cellSpacing="0" cellPadding="0"
                            className="es-content-body" style={{ backgroundColor: 'transparent' }}>
                            <tbody>

                              {/* ── Logo ──────────────────────────────────── */}
                              <tr>
                                <td align="left" className="esd-structure"
                                  style={{ padding: '20px 20px 12px 20px' }}>
                                  <table cellPadding="0" width="100%" cellSpacing="0">
                                    <tbody>
                                      <tr>
                                        <td width="560" valign="top" align="left" className="esd-container-frame">
                                          <table cellSpacing="0" cellPadding="0" width="100%">
                                            <tbody>
                                              <tr>
                                                <td align="left" className="esd-block-image">
                                                  <a target="_blank" href="https://kuyvillapuncak.com" style={{ textDecoration: 'none' }}>
                                                    <img alt="Kuy Village" width="120"
                                                      src="https://kuyvillapuncak.com/logo.png"
                                                      style={{ display: 'block', border: '0', height: 'auto' }} />
                                                  </a>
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

                              {/* ── Greeting ──────────────────────────────── */}
                              <tr>
                                <td align="left" className="esd-structure"
                                  style={{ padding: '20px 20px 0 20px' }}>
                                  <table cellPadding="0" cellSpacing="0" width="100%">
                                    <tbody>
                                      <tr>
                                        <td align="left" width="560" className="esd-container-frame">
                                          <table cellPadding="0" cellSpacing="0" width="100%">
                                            <tbody>
                                              <tr>
                                                <td align="left" className="esd-block-text">
                                                  <h5 style={{ margin: '0', fontSize: '20px' }}>
                                                    Halo, {guestName}
                                                  </h5>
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

                              {/* ── Intro text ────────────────────────────── */}
                              <tr>
                                <td align="left" className="esd-structure"
                                  style={{ padding: '12px 20px 20px 20px' }}>
                                  <table width="100%" cellPadding="0" cellSpacing="0">
                                    <tbody>
                                      <tr>
                                        <td align="left" width="560" className="esd-container-frame">
                                          <table cellPadding="0" cellSpacing="0" width="100%">
                                            <tbody>
                                              <tr>
                                                <td align="left" className="esd-block-text">
                                                  <p style={{ margin: '0' }}>
                                                    {customMessage || 'Terima kasih atas reservasi Anda di Kuy Village. Berikut adalah detail invoice untuk pemesanan Anda:'}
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

                              {/* ── Booking Details — grey card (top) ─────── */}
                              <tr>
                                <td align="left" style={{ backgroundColor: '#efefef', borderRadius: '24px 24px 0 0', padding: '20px 20px 6px 20px' }}>
                                  {/* Row: Invoice No */}
                                  <Mso html={`<!--[if mso]><table width="560" cellpadding="0" cellspacing="0"><tr><td width="270" valign="top"><![endif]-->`} />
                                  <table align="left" cellPadding="0" cellSpacing="0" className="es-left es-m-p20b">
                                    <tbody><tr><td align="left" width="270" className="esd-container-frame">
                                      <table width="100%" cellPadding="0" cellSpacing="0">
                                        <tbody><tr><td align="left" className="esd-block-text"><p style={{ margin: '0', color: '#666' }}>Invoice No</p></td></tr></tbody>
                                      </table>
                                    </td></tr></tbody>
                                  </table>
                                  <Mso html={`<!--[if mso]></td><td width="20"></td><td width="270" valign="top"><![endif]-->`} />
                                  <table align="right" cellPadding="0" cellSpacing="0" className="es-right">
                                    <tbody><tr><td width="270" align="left" className="esd-container-frame">
                                      <table cellSpacing="0" width="100%" cellPadding="0">
                                        <tbody><tr><td align="left" className="esd-block-text"><p style={{ margin: '0', fontWeight: 'bold' }}>{invoiceNo}</p></td></tr></tbody>
                                      </table>
                                    </td></tr></tbody>
                                  </table>
                                  <Mso html={`<!--[if mso]></td></tr></table><![endif]-->`} />
                                </td>
                              </tr>
                              <tr>
                                <td align="left" style={{ backgroundColor: '#efefef', padding: '6px 20px' }}>
                                  {/* Row: Villa */}
                                  <Mso html={`<!--[if mso]><table width="560" cellpadding="0" cellspacing="0"><tr><td width="270" valign="top"><![endif]-->`} />
                                  <table align="left" cellPadding="0" cellSpacing="0" className="es-left es-m-p20b">
                                    <tbody><tr><td align="left" width="270" className="esd-container-frame">
                                      <table width="100%" cellPadding="0" cellSpacing="0">
                                        <tbody><tr><td align="left" className="esd-block-text"><p style={{ margin: '0', color: '#666' }}>Villa</p></td></tr></tbody>
                                      </table>
                                    </td></tr></tbody>
                                  </table>
                                  <Mso html={`<!--[if mso]></td><td width="20"></td><td width="270" valign="top"><![endif]-->`} />
                                  <table align="right" cellPadding="0" cellSpacing="0" className="es-right">
                                    <tbody><tr><td width="270" align="left" className="esd-container-frame">
                                      <table cellSpacing="0" width="100%" cellPadding="0">
                                        <tbody><tr><td align="left" className="esd-block-text"><p style={{ margin: '0', fontWeight: 'bold' }}>{villaName}</p></td></tr></tbody>
                                      </table>
                                    </td></tr></tbody>
                                  </table>
                                  <Mso html={`<!--[if mso]></td></tr></table><![endif]-->`} />
                                </td>
                              </tr>
                              <tr>
                                <td align="left" style={{ backgroundColor: '#efefef', padding: '6px 20px' }}>
                                  {/* Row: Check-in */}
                                  <Mso html={`<!--[if mso]><table width="560" cellpadding="0" cellspacing="0"><tr><td width="270" valign="top"><![endif]-->`} />
                                  <table align="left" cellPadding="0" cellSpacing="0" className="es-left es-m-p20b">
                                    <tbody><tr><td align="left" width="270" className="esd-container-frame">
                                      <table width="100%" cellPadding="0" cellSpacing="0">
                                        <tbody><tr><td align="left" className="esd-block-text"><p style={{ margin: '0', color: '#666' }}>Check-in</p></td></tr></tbody>
                                      </table>
                                    </td></tr></tbody>
                                  </table>
                                  <Mso html={`<!--[if mso]></td><td width="20"></td><td width="270" valign="top"><![endif]-->`} />
                                  <table align="right" cellPadding="0" cellSpacing="0" className="es-right">
                                    <tbody><tr><td width="270" align="left" className="esd-container-frame">
                                      <table cellSpacing="0" width="100%" cellPadding="0">
                                        <tbody><tr><td align="left" className="esd-block-text"><p style={{ margin: '0', fontWeight: 'bold' }}>{formatDate(invoice.checkin_date)}</p></td></tr></tbody>
                                      </table>
                                    </td></tr></tbody>
                                  </table>
                                  <Mso html={`<!--[if mso]></td></tr></table><![endif]-->`} />
                                </td>
                              </tr>
                              <tr>
                                <td align="left" style={{ backgroundColor: '#efefef', padding: '6px 20px 20px 20px' }}>
                                  {/* Row: Check-out */}
                                  <Mso html={`<!--[if mso]><table width="560" cellpadding="0" cellspacing="0"><tr><td width="270" valign="top"><![endif]-->`} />
                                  <table align="left" cellPadding="0" cellSpacing="0" className="es-left es-m-p20b">
                                    <tbody><tr><td align="left" width="270" className="esd-container-frame">
                                      <table width="100%" cellPadding="0" cellSpacing="0">
                                        <tbody><tr><td align="left" className="esd-block-text"><p style={{ margin: '0', color: '#666' }}>Check-out</p></td></tr></tbody>
                                      </table>
                                    </td></tr></tbody>
                                  </table>
                                  <Mso html={`<!--[if mso]></td><td width="20"></td><td width="270" valign="top"><![endif]-->`} />
                                  <table align="right" cellPadding="0" cellSpacing="0" className="es-right">
                                    <tbody><tr><td width="270" align="left" className="esd-container-frame">
                                      <table cellSpacing="0" width="100%" cellPadding="0">
                                        <tbody><tr><td align="left" className="esd-block-text"><p style={{ margin: '0', fontWeight: 'bold' }}>{formatDate(invoice.checkout_date)}</p></td></tr></tbody>
                                      </table>
                                    </td></tr></tbody>
                                  </table>
                                  <Mso html={`<!--[if mso]></td></tr></table><![endif]-->`} />
                                </td>
                              </tr>

                              {/* ── Payment Breakdown — grey card (middle) ─── */}
                              <tr>
                                <td align="left" style={{ backgroundColor: '#efefef', padding: '0 20px 20px 20px' }}>
                                  <table width="100%" cellPadding="0" cellSpacing="0" style={{ borderTop: '1px solid #d9d9d9', paddingTop: '12px' }}>
                                    <tbody>
                                      <tr>
                                        <td style={{ padding: '6px 0', color: '#666', fontSize: '14px' }}>
                                          Total Reservasi
                                        </td>
                                        <td align="right" style={{ padding: '6px 0', fontWeight: 'bold', fontSize: '14px', color: '#333' }}>
                                          {formatCurrency(totalPrice)}
                                        </td>
                                      </tr>
                                      {paidAmount > 0 && (
                                        <tr>
                                          <td style={{ padding: '6px 0', color: '#666', fontSize: '14px' }}>
                                            Sudah Dibayar
                                          </td>
                                          <td align="right" style={{ padding: '6px 0', fontWeight: 'bold', fontSize: '14px', color: '#10a37f' }}>
                                            {formatCurrency(paidAmount)}
                                          </td>
                                        </tr>
                                      )}
                                      <tr>
                                        <td style={{ padding: '10px 0 6px', borderTop: '1px solid #d9d9d9', fontWeight: 'bold', fontSize: '14px', color: '#0C2C27' }}>
                                          {needsPayment ? 'Sisa Pembayaran' : 'Status'}
                                        </td>
                                        <td align="right" style={{ padding: '10px 0 6px', borderTop: '1px solid #d9d9d9', fontWeight: 'bold', fontSize: '16px', color: needsPayment ? '#0C2C27' : '#10a37f' }}>
                                          {needsPayment ? formatCurrency(dueAmount) : '✓ Lunas'}
                                        </td>
                                      </tr>
                                    </tbody>
                                  </table>
                                </td>
                              </tr>

                              {/* ── Payment CTA button ─────────────────────── */}
                              {needsPayment && paymentLink && (
                                <tr>
                                  <td align="center" style={{ backgroundColor: '#efefef', padding: '0 20px 20px 20px', borderRadius: '0 0 24px 24px' }}>
                                    <span className="es-button-border">
                                      <a href={paymentLink} target="_blank" className="es-button"
                                        style={{ display: 'inline-block', padding: '12px 28px', backgroundColor: '#0C2C27', color: '#ffffff', textDecoration: 'none', borderRadius: '6px', fontWeight: 'bold', fontSize: '14px', fontFamily: "arial, 'helvetica neue', helvetica, sans-serif" }}>
                                        Bayar Sekarang
                                      </a>
                                    </span>
                                  </td>
                                </tr>
                              )}
                              {!needsPayment && (
                                <tr>
                                  <td align="center" style={{ backgroundColor: '#efefef', padding: '0 20px 20px 20px', borderRadius: '0 0 24px 24px' }}>
                                    <p style={{ margin: '0', color: '#10a37f', fontWeight: 'bold', fontSize: '15px' }}>
                                      &#10003; Pembayaran telah diterima. Selamat menikmati liburan Anda!
                                    </p>
                                  </td>
                                </tr>
                              )}

                              {/* ── Spacer ────────────────────────────────── */}
                              <tr><td style={{ height: '20px' }}></td></tr>

                              {/* ── Villa Detail Card ─────────────────────── */}
                              {/* Shows: image (if available) + name + pax/bedrooms/bathrooms
                                  Data source today: invoice.villa_name + invoice.pax
                                  Future: invoice.villa_image_url, invoice.villa_bedrooms, invoice.villa_bathrooms
                                  (to be appended by backend when those fields are available) */}
                              <tr>
                                <td style={{ backgroundColor: '#efefef', borderRadius: '24px', padding: '0' }}>
                                  <table width="100%" cellPadding="0" cellSpacing="0"
                                    style={{ borderCollapse: 'collapse' }}>
                                    <tbody>
                                      <tr>
                                        <td style={{ padding: '20px' }}>
                                          <Mso html={`<!--[if mso]><table width="560" cellpadding="0" cellspacing="0"><tr><td width="150" valign="top"><![endif]-->`} />

                                          {/* Villa image column (150px) - only shown if URL available */}
                                          {invoice.villa_image_url && (
                                            <table cellSpacing="0" align="left" cellPadding="0" className="es-left es-m-p20b"
                                              style={{ marginRight: '20px' }}>
                                              <tbody><tr><td align="left" width="150" className="esd-container-frame">
                                                <table cellSpacing="0" width="100%" cellPadding="0">
                                                  <tbody><tr>
                                                    <td align="center" className="esd-block-image" style={{ fontSize: '0' }}>
                                                      <img alt={villaName} width="150"
                                                        src={invoice.villa_image_url}
                                                        style={{ display: 'block', border: '0', borderRadius: '12px', width: '150px', height: 'auto' }} />
                                                    </td>
                                                  </tr></tbody>
                                                </table>
                                              </td></tr></tbody>
                                            </table>
                                          )}

                                          <Mso html={invoice.villa_image_url
                                            ? `<!--[if mso]></td><td width="20"></td><td width="390" valign="top"><![endif]-->`
                                            : `<!--[if mso]></td><td width="560" valign="top"><![endif]-->`} />

                                          {/* Villa info column */}
                                          <table align="right" cellPadding="0" cellSpacing="0" className="es-right">
                                            <tbody><tr>
                                              <td align="left"
                                                width={invoice.villa_image_url ? 390 : 560}
                                                className="esd-container-frame">
                                                <table cellPadding="0" cellSpacing="0" width="100%">
                                                  <tbody>
                                                    <tr>
                                                      <td align="left" className="esd-block-text"
                                                        style={{ padding: '0 0 6px 0' }}>
                                                        <h3 style={{ margin: '0', fontSize: '22px', color: '#1f2937' }}>
                                                          {villaName}
                                                        </h3>
                                                      </td>
                                                    </tr>
                                                    {invoice.pax && (
                                                      <tr>
                                                        <td align="left" className="esd-block-text">
                                                          <p style={{ margin: '0 0 4px 0', color: '#555' }}>
                                                            Tamu : {invoice.pax} orang
                                                          </p>
                                                        </td>
                                                      </tr>
                                                    )}
                                                    {invoice.villa_bedrooms && (
                                                      <tr>
                                                        <td align="left" className="esd-block-text">
                                                          <p style={{ margin: '0 0 4px 0', color: '#555' }}>
                                                            Kamar Tidur : {invoice.villa_bedrooms} Kamar Tidur
                                                          </p>
                                                        </td>
                                                      </tr>
                                                    )}
                                                    {invoice.villa_bathrooms && (
                                                      <tr>
                                                        <td align="left" className="esd-block-text">
                                                          <p style={{ margin: '0 0 4px 0', color: '#555' }}>
                                                            Kamar Mandi : {invoice.villa_bathrooms} Kamar Mandi
                                                          </p>
                                                        </td>
                                                      </tr>
                                                    )}
                                                    {invoice.villa_capacity && !invoice.pax && (
                                                      <tr>
                                                        <td align="left" className="esd-block-text">
                                                          <p style={{ margin: '0 0 4px 0', color: '#555' }}>
                                                            Kapasitas : {invoice.villa_capacity} orang
                                                          </p>
                                                        </td>
                                                      </tr>
                                                    )}
                                                  </tbody>
                                                </table>
                                              </td>
                                            </tr></tbody>
                                          </table>

                                          <Mso html={`<!--[if mso]></td></tr></table><![endif]-->`} />
                                        </td>
                                      </tr>
                                    </tbody>
                                  </table>
                                </td>
                              </tr>

                              {/* ── Spacer ────────────────────────────────── */}
                              <tr><td style={{ height: '20px' }}></td></tr>

                              {/* ── Kebijakan Menginap ────────────────────── */}
                              <tr>
                                <td align="left" style={{ padding: '0 20px 20px 20px' }}>
                                  <table width="100%" cellPadding="0" cellSpacing="0">
                                    <tbody>
                                      <tr>
                                        <td align="left" width="560" className="esd-container-frame">
                                          <table cellPadding="0" cellSpacing="0" width="100%">
                                            <tbody>
                                              <tr>
                                                <td align="left" className="esd-block-text">
                                                  <h6 style={{ margin: '0 0 8px 0', fontSize: '16px', fontWeight: 'bold' }}>
                                                    Kebijakan Menginap
                                                  </h6>
                                                </td>
                                              </tr>
                                              <tr>
                                                <td align="left" className="esd-block-text">
                                                  <p style={{ margin: '0' }}>
                                                    Aturan dan kebijakan selama menginap di villa{' '}
                                                    <a target="_blank" href="https://kuyvillapuncak.com/id/booking-guide"
                                                      style={{ color: '#0C2C27' }}>
                                                      lihat di sini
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

                              {/* ── Butuh Bantuan? ────────────────────────── */}
                              <tr>
                                <td align="left" style={{ padding: '0 20px 12px 20px' }}>
                                  <table width="100%" cellPadding="0" cellSpacing="0">
                                    <tbody>
                                      <tr>
                                        <td align="left" className="esd-block-text">
                                          <h6 style={{ margin: '0 0 4px 0', fontSize: '16px', fontWeight: 'bold' }}>
                                            Butuh bantuan?
                                          </h6>
                                        </td>
                                      </tr>
                                      <tr>
                                        <td align="left" className="esd-block-text">
                                          <p style={{ margin: '0' }}>Silahkan hubungi kami melalui</p>
                                        </td>
                                      </tr>
                                    </tbody>
                                  </table>
                                </td>
                              </tr>

                              {/* ── Contact: WhatsApp + Email (two columns) ─ */}
                              <tr>
                                <td align="left" style={{ padding: '0 20px 20px 20px' }}>
                                  <Mso html={`<!--[if mso]><table width="560" cellpadding="0" cellspacing="0"><tr><td width="270" valign="top"><![endif]-->`} />
                                  <table cellPadding="0" cellSpacing="0" align="left" className="es-left es-m-p20b">
                                    <tbody><tr><td align="left" width="270" className="esd-container-frame">
                                      <table cellPadding="0" cellSpacing="0" width="100%">
                                        <tbody>
                                          <tr><td align="left" className="esd-block-text"><p style={{ margin: '0', color: '#666' }}>Untuk tanggapan cepat</p></td></tr>
                                          <tr><td align="left" className="esd-block-text">
                                            <p style={{ margin: '4px 0 0 0' }}>
                                              <a target="_blank"
                                                href={`${wa}?text=Halo%20Admin%2C%20saya%20ingin%20bertanya%20tentang%20invoice%20${invoiceNo}`}
                                                style={{ color: '#0C2C27', fontWeight: 'bold' }}>
                                                WhatsApp
                                              </a>
                                            </p>
                                          </td></tr>
                                        </tbody>
                                      </table>
                                    </td></tr></tbody>
                                  </table>
                                  <Mso html={`<!--[if mso]></td><td width="20"></td><td width="270" valign="top"><![endif]-->`} />
                                  <table cellPadding="0" cellSpacing="0" align="right" className="es-right">
                                    <tbody><tr><td align="left" width="270" className="esd-container-frame">
                                      <table cellPadding="0" cellSpacing="0" width="100%">
                                        <tbody>
                                          <tr><td align="left" className="esd-block-text"><p style={{ margin: '0', color: '#666' }}>Untuk hal lainnya</p></td></tr>
                                          <tr><td align="left" className="esd-block-text">
                                            <p style={{ margin: '4px 0 0 0' }}>
                                              <a href={`mailto:${emailContact}`}
                                                style={{ color: '#0C2C27', fontWeight: 'bold' }}>
                                                {emailContact}
                                              </a>
                                            </p>
                                          </td></tr>
                                        </tbody>
                                      </table>
                                    </td></tr></tbody>
                                  </table>
                                  <Mso html={`<!--[if mso]></td></tr></table><![endif]-->`} />
                                </td>
                              </tr>

                              {/* ── Footer ────────────────────────────────── */}
                              <tr>
                                <td align="left" style={{ backgroundColor: '#efefef', padding: '20px' }}>
                                  <table width="100%" cellPadding="0" cellSpacing="0">
                                    <tbody>
                                      <tr>
                                        <td align="center" className="esd-block-text">
                                          <p style={{ margin: '0', fontSize: '12px', color: '#999' }}>
                                            Email ini dikirim untuk {guestName}, karena Anda memiliki reservasi di kuyvillapuncak.com
                                          </p>
                                          <p style={{ margin: '8px 0 0 0', fontSize: '12px', color: '#999' }}>
                                            &copy; {new Date().getFullYear()} Kuy Village. All rights reserved.
                                          </p>
                                        </td>
                                      </tr>
                                    </tbody>
                                  </table>
                                </td>
                              </tr>

                            </tbody>
                          </table>
                          {/* end es-content-body */}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                  {/* end es-content */}

                </td>
              </tr>
            </tbody>
          </table>
          {/* end es-wrapper */}
        </div>
      </body>
    </html>
  );
};

export default InvoiceEmailTemplate;
