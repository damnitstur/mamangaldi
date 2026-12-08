export const COLORS = {
  primary: '#0C2C27',
  accent: '#10a37f',
  textDark: '#202124',
  textLight: '#737373',
  textMuted: '#9ca3af',
  border: '#e5e7eb',
  borderLight: '#f3f4f6',
  bgMuted: '#f9fafb',
  white: '#ffffff',
  badgeGreen: '#dcfce7',
  badgeGreenText: '#166534',
  badgeAmber: '#fef3c7',
  badgeAmberText: '#92400e',
  badgeBlue: '#dbeafe',
  badgeBlueText: '#1e40af',
} as const;

export const emailStyles = {
  body: {
    fontFamily: "'Segoe UI', Arial, sans-serif",
    backgroundColor: COLORS.white,
    color: COLORS.textDark,
    lineHeight: '1.6',
    margin: 0,
    padding: 0,
    WebkitTextSizeAdjust: '100%',
  } as React.CSSProperties,

  container: {
    maxWidth: '540px',
    margin: '0 auto',
    backgroundColor: COLORS.white,
  } as React.CSSProperties,

  emailBody: {
    padding: '32px 24px',
  } as React.CSSProperties,

  headerBadge: (bgColor: string, textColor: string) => ({
    display: 'inline-block',
    backgroundColor: bgColor,
    color: textColor,
    padding: '4px 12px',
    borderRadius: '4px',
    fontSize: '11px',
    fontWeight: 'bold' as const,
    letterSpacing: '0.5px',
    textTransform: 'uppercase' as const,
  }) as React.CSSProperties,

  headerTitle: {
    margin: '16px 0 0 0',
    fontSize: '22px',
    fontWeight: 'bold',
    color: COLORS.primary,
    letterSpacing: '-0.3px',
  } as React.CSSProperties,

  greeting: {
    marginBottom: '28px',
  } as React.CSSProperties,

  greetingName: {
    margin: '0 0 6px 0',
    fontSize: '16px',
    fontWeight: 'bold',
    color: COLORS.textDark,
  } as React.CSSProperties,

  greetingText: {
    margin: 0,
    fontSize: '14px',
    color: COLORS.textLight,
    lineHeight: '1.6',
  } as React.CSSProperties,

  section: {
    marginBottom: '28px',
  } as React.CSSProperties,

  sectionTitle: {
    fontSize: '12px',
    fontWeight: 'bold',
    color: COLORS.textMuted,
    textTransform: 'uppercase' as const,
    letterSpacing: '0.8px',
    margin: '0 0 12px 0',
  } as React.CSSProperties,

  infoRow: {
    padding: '8px 0',
    borderBottom: `1px solid ${COLORS.borderLight}`,
    fontSize: '14px',
  } as React.CSSProperties,

  infoRowLast: {
    borderBottom: 'none',
  } as React.CSSProperties,

  infoLabel: {
    color: COLORS.textLight,
    width: '130px',
    fontWeight: 'normal',
    verticalAlign: 'top' as const,
    paddingBottom: '8px',
    fontSize: '14px',
  } as React.CSSProperties,

  infoValue: {
    color: COLORS.textDark,
    fontWeight: 'bold',
    verticalAlign: 'top' as const,
    paddingBottom: '8px',
    fontSize: '14px',
  } as React.CSSProperties,

  pricingBox: {
    backgroundColor: COLORS.bgMuted,
    padding: '16px',
    borderRadius: '6px',
    margin: '0 0 8px 0',
    fontSize: '14px',
  } as React.CSSProperties,

  pricingRow: {
    padding: '6px 0',
    fontSize: '14px',
  } as React.CSSProperties,

  pricingLabel: {
    color: COLORS.textLight,
  } as React.CSSProperties,

  pricingValue: {
    color: COLORS.textDark,
    fontWeight: 'bold',
    textAlign: 'right' as const,
  } as React.CSSProperties,

  pricingHighlight: {
    fontSize: '18px',
    color: COLORS.primary,
    fontWeight: 'bold',
  } as React.CSSProperties,

  pricingAccent: {
    color: COLORS.accent,
    fontWeight: 'bold',
  } as React.CSSProperties,

  divider: {
    border: 'none',
    borderTop: `1px solid ${COLORS.borderLight}`,
    margin: '20px 0',
  } as React.CSSProperties,

  noteBlock: {
    backgroundColor: COLORS.bgMuted,
    padding: '14px 16px',
    borderRadius: '6px',
    fontSize: '13px',
    color: COLORS.textLight,
    lineHeight: '1.6',
    margin: '0 0 8px 0',
  } as React.CSSProperties,

  helpSection: {
    marginTop: '28px',
    paddingTop: '20px',
    borderTop: `1px solid ${COLORS.borderLight}`,
    textAlign: 'center' as const,
    fontSize: '13px',
  } as React.CSSProperties,

  helpTitle: {
    color: COLORS.textDark,
    fontWeight: 'bold',
    margin: '0 0 6px 0',
    fontSize: '13px',
  } as React.CSSProperties,

  helpText: {
    color: COLORS.textLight,
    margin: 0,
    lineHeight: '1.6',
  } as React.CSSProperties,

  link: {
    color: COLORS.accent,
    textDecoration: 'underline',
  } as React.CSSProperties,

  footer: {
    marginTop: '24px',
    paddingTop: '16px',
    borderTop: `1px solid ${COLORS.borderLight}`,
    textAlign: 'center' as const,
    fontSize: '11px',
    color: COLORS.textMuted,
  } as React.CSSProperties,
};

export const formatCurrency = (amount: number | string | null | undefined) => {
  if (!amount) return 'Rp 0';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Number(amount));
};

export const formatDate = (dateString: string | null | undefined) => {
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
