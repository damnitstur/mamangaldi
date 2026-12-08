import React from 'react';

// ============================================================
// DESIGN TOKENS — Pre-computed, no CSS variables
// ============================================================

const RATIO = 1.2;

export const calendarTokens = {
    // Size Base
    sizeMini: 0.75, // rem (base unit)

    // Computed Font Sizes
    hargaSize: 0.75 * 1.08, // 0.81rem
    tglSize: 0.75, // 0.75rem
    fontLg: 0.75 * (RATIO * RATIO), // ~1.08rem (pow(ratio, 2))
    fontMd: 0.75 * RATIO, // ~0.9rem

    // Spacing
    paddingCalSize: 1, // rem
    gapDefault: 0.75, // rem

    // Colors
    bgWhite: 'rgb(255 255 255)',
    textGray400: 'rgb(156 163 175)',
    gray: '#666666',

    // Semantic Colors
    primaryContent: '#222222',
    secondaryContent: '#666666',
    errorContent: '#FB2C36',
    bgFriday: '#EFF6FF',
    bgSaturday: '#FDF4FF',
    bgBooked: '#FEF2F2',

    // Design System
    borderRadius: 0.375, // rem
    headerHeight: 24, // %
    headerOverlayOpacity: 0.6,
    galleryOverlayOpacity: 0.5,
    linkHoverOpacity: 1,
    linkDefaultOpacity: 0.8,
    transitionCubic: 'opacity 0.2s ease',
} as const;

// Helper untuk convert rem to em/px jika diperlukan
export const remToPx = (rem: number): number => rem * 16;

// ============================================================
// BASE STYLES — Static, state-agnostic
// ============================================================

export const calendarStyles = {
    calendarVilla: {
        position: 'relative',
        height: '100%',
        width: '100%',
        aspectRatio: '9 / 16',
        paddingBlockEnd: 'calc(13% * 16 / 9)',
        display: 'flex',
        flexDirection: 'column',
        gap: 0,
        margin: 0,
        backgroundColor: calendarTokens.bgWhite,
    } as React.CSSProperties,

    calendarFullHeader: {
        width:'100%',
        height: '24%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'flex-start',
        gap: `${1}rem`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        position: 'relative',
    } as React.CSSProperties,

    calendarHeaderOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: `rgba(0, 0, 0, ${calendarTokens.headerOverlayOpacity})`,
        zIndex: 0,
        pointerEvents: 'none',
    } as React.CSSProperties,

    calendarFullHeaderContent: {
        display: 'flex',
        alignItems: 'flex-end',
        height: '100%',
        position: 'relative',
    } as React.CSSProperties,

    calendarFullHeaderContentDetails: {
        display: 'flex',
        alignItems: 'center',
        gap: `${0.75}rem`,
        flex: 1,
        position: 'relative',
        zIndex: 2,
        padding: '0px 1rem',
    } as React.CSSProperties,

    calendarFullListingThumbnail: {
        width: '3rem',
        height: '3rem',
        borderRadius: `${calendarTokens.borderRadius}rem`,
        objectFit: 'cover',
        flexShrink: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#f3f4f6',
        overflow: 'hidden',
    } as React.CSSProperties,

    calendarFullListingInfo: {
        flex: 1,
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'flex-start',
    } as React.CSSProperties,

    calendarFullListingName: {
        fontFamily: "'DM Sans', sans-serif",
        fontSize: `${calendarTokens.fontLg}rem`,
        fontWeight: 600,
        color: 'white',
        margin: 0,
        lineHeight: 'auto',
        wordBreak: 'break-word',
        overflowWrap: 'break-word',
        textTransform: 'uppercase',
    } as React.CSSProperties,

    calendarFullListingNameWrapper: {
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
    } as React.CSSProperties,

    calendarFullListingDetails: {
        display: 'flex',
        flexDirection: 'row',
        flexWrap: 'wrap',
        padding: 0,
        gap: '0px 0.313rem',
        width: '100%',
        height: '1rem',
        order: 1,
        alignSelf: 'stretch',
        flexGrow: 0,
    } as React.CSSProperties,

    calendarFullListingDetail: {
        display: 'flex',
        alignItems: 'center',
        gap: '0.125rem',
        fontFamily: "'DM Sans', sans-serif",
        fontSize: `${calendarTokens.sizeMini}rem`,
        color: '#eaeaea',
    } as React.CSSProperties,

    calendarFullListingIcon: {
        flexShrink: 0,
        color: '#eaeaea',
        width: `${calendarTokens.sizeMini * RATIO}rem`,
        height: `${calendarTokens.sizeMini * RATIO}rem`,
    } as React.CSSProperties,

    calendarFullHeaderDivider: {
        width: '100%',
        height: '0.625rem',
        backgroundColor: 'white',
        borderRadius: `${calendarTokens.fontLg}rem ${calendarTokens.fontLg}rem 0px 0px`,
        position: 'relative',
        zIndex: 2,
    } as React.CSSProperties,

    calendarFullWrapper: {
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'flex-start',
        margin: 0,
        padding: 0,
    } as React.CSSProperties,

    calendarGallerySection: {
        padding: '0.5rem 1rem 1rem 1rem',
    } as React.CSSProperties,

    calendarGalleryGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(4, 1fr)',
        gap: `${calendarTokens.gapDefault}rem`,
        maxWidth: '100%',
    } as React.CSSProperties,

    calendarGalleryItem: {
        position: 'relative',
        width: '100%',
        aspectRatio: '1 / 1',
        borderRadius: `${calendarTokens.borderRadius}rem`,
        overflow: 'hidden',
    } as React.CSSProperties,

    calendarGalleryOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: `rgba(0, 0, 0, ${calendarTokens.galleryOverlayOpacity})`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
    } as React.CSSProperties,

    calendarGalleryCount: {
        fontFamily: "'DM Sans', sans-serif",
        fontSize: '1.5rem',
        fontWeight: 600,
        color: 'white',
    } as React.CSSProperties,

    calendarFullMonth: {
        display: 'flex',
        justifyContent: 'flex-start',
        alignItems: 'center',
        padding: '0.5rem 1rem',
        fontFamily: "'DM Sans', sans-serif",
        fontWeight: 300,
        fontSize: `${calendarTokens.fontMd}rem`,
        lineHeight: 'auto',
        color: calendarTokens.primaryContent,
    } as React.CSSProperties,

    calendarFullGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
        gridTemplateRows: '0.5fr repeat(auto-fit, 1fr)',
        gap: '0.156rem 0px',
        flex: 1,
        padding: `0px ${calendarTokens.paddingCalSize}rem`,
    } as React.CSSProperties,

    calendarFullDayHeader: {
        fontSize: `${calendarTokens.fontMd}rem`,
        textAlign: 'center',
        color: calendarTokens.primaryContent,
        backgroundColor: calendarTokens.bgWhite,
        fontWeight: 400,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        lineHeight: `${calendarTokens.sizeMini * 2}rem`,
    } as React.CSSProperties,

    calendarFullDayOutside: {
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'flex-start',
        fontSize: `${calendarTokens.hargaSize}rem`,
        color: calendarTokens.textGray400,
        paddingInline: '0.3rem',
    } as React.CSSProperties,

    calendarFullDayCell: {
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        justifyContent: 'center',
        width: '100%',
        height: '100%',
        paddingInline: '0.3rem',
        overflow: 'hidden',
        containerType: 'inline-size',
    } as React.CSSProperties,

    calendarFullDayNumber: {
        fontSize: '30cqi',
        color: calendarTokens.primaryContent,
        fontWeight: 400,
        width: '100%',
    } as React.CSSProperties,

    calendarFullDayPrice: {
        fontSize: `${calendarTokens.hargaSize}rem`,
        lineHeight: `${calendarTokens.hargaSize * 1.8}rem`,
        color: calendarTokens.secondaryContent,
        fontWeight: 400,
        width: '100%',
        display: 'block',
        whiteSpace: 'nowrap',
    } as React.CSSProperties,

    // Variant for long Rupiah format (e.g. '1.500.000') — uses cqi to auto-scale
    calendarFullDayPriceRupiah: {
        fontSize: '23cqi',
        lineHeight: '1.6',
        color: calendarTokens.secondaryContent,
        fontWeight: 400,
        width: '100%',
        display: 'block',
        whiteSpace: 'nowrap',
    } as React.CSSProperties,

    calendarFooter: {
        display: 'flex',
        flexDirection: 'row',
        padding: '2.5rem 1rem 0rem 1rem',
        fontSize: `${calendarTokens.sizeMini}rem`,
        lineHeight: `${calendarTokens.fontMd}rem`,
        gap: '1rem',
        width: '100%',
        boxSizing: 'border-box',
        justifyContent: 'flex-start',
    } as React.CSSProperties,

    calendarFooterLeft: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        paddingLeft: '0.938rem',
        borderLeft: `0.188rem solid ${calendarTokens.primaryContent}`,
    } as React.CSSProperties,

    calendarFooterRight: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        paddingLeft: '0.938rem',
        borderLeft: `0.188rem solid ${calendarTokens.primaryContent}`,
    } as React.CSSProperties,

    calendarFooterLabel: {
        color: calendarTokens.secondaryContent,
    } as React.CSSProperties,

    calendarFooterError: {
        color: calendarTokens.errorContent,
    } as React.CSSProperties,

    calendarFooterLoading: {
        color: calendarTokens.secondaryContent,
        fontStyle: 'italic',
    } as React.CSSProperties,

    calendarCopyright: {
        fontSize: `${calendarTokens.sizeMini}rem`,
        color: '#6D7081',
        padding: '0.75rem 1rem',
        paddingTop: '0.5rem',
        marginTop: 'auto',
        display: 'flex',
        alignItems: 'center',
    } as React.CSSProperties,
} as const;

// ============================================================
// LOGIC-DRIVEN STATE FUNCTIONS — Scalable, condition-based
// ============================================================

/**
 * Get day header style based on day of week
 * @param dayIndex 0-6 (0=Sunday, 5=Friday, 6=Saturday)
 */
export const getDayHeaderStyle = (dayIndex: number): React.CSSProperties => {
    const baseStyle = calendarStyles.calendarFullDayHeader;

    if (dayIndex === 5) {
        // Friday
        return {
            ...baseStyle,
            backgroundColor: calendarTokens.bgFriday,
        };
    }

    if (dayIndex === 6) {
        // Saturday
        return {
            ...baseStyle,
            backgroundColor: calendarTokens.bgSaturday,
        };
    }

    return baseStyle;
};

/**
 * Get day cell style based on state
 * @param isBooked Is date already booked?
 * @param dayIndex 0-6 (day of week)
 */
export const getDayCellStyle = (
    isBooked: boolean,
    dayIndex: number
): React.CSSProperties => {
    const baseStyle = calendarStyles.calendarFullDayCell;

    if (isBooked) {
        return {
            ...baseStyle,
            backgroundColor: calendarTokens.bgBooked,
        };
    }

    if (dayIndex === 5) {
        return {
            ...baseStyle,
            backgroundColor: calendarTokens.bgFriday,
        };
    }

    if (dayIndex === 6) {
        return {
            ...baseStyle,
            backgroundColor: calendarTokens.bgSaturday,
        };
    }

    return baseStyle;
};

/**
 * Get day number style based on booked state
 */
export const getDayNumberStyle = (isBooked: boolean): React.CSSProperties => {
    if (isBooked) {
        return {
            ...calendarStyles.calendarFullDayNumber,
            textDecoration: 'line-through',
            color: calendarTokens.errorContent,
        };
    }

    return calendarStyles.calendarFullDayNumber;
};

/**
 * Get price style based on booked state
 */
export const getDayPriceStyle = (isBooked: boolean, hasDiscount?: boolean, format?: string): React.CSSProperties => {
    // Use cqi-based style for long Rupiah format, rem for short formats
    const baseStyle = format === '000.000'
        ? calendarStyles.calendarFullDayPriceRupiah
        : calendarStyles.calendarFullDayPrice;

    if (isBooked) {
        return {
            ...baseStyle,
            textDecoration: 'line-through',
            color: calendarTokens.errorContent,
        };
    }

    if (hasDiscount) {
        return {
            ...baseStyle,
            color: '#16a34a', // green-600
            fontWeight: 600,
        };
    }

    return baseStyle;
};

/**
 * Get link style based on hover state
 */
export const getLinkStyle = (isHovered: boolean): React.CSSProperties => ({
    flexShrink: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '1.25rem',
    height: '1.25rem',
    color: 'white',
    opacity: isHovered ? calendarTokens.linkHoverOpacity : calendarTokens.linkDefaultOpacity,
    transition: calendarTokens.transitionCubic,
});

// ============================================================
// HELPER UTILITIES
// ============================================================

/**
 * Merge multiple style objects safely
 */
export const mergeStyles = (...styles: (React.CSSProperties | null | undefined)[]): React.CSSProperties => {
    return styles.reduce<React.CSSProperties>((acc, style) => ({ ...acc, ...(style || {}) }), {});
};

/**
 * Create responsive font size with clamp
 * Useful for future responsive scaling
 */
export const clampFontSize = (min: number, preferred: number, max: number): string => {
    return `clamp(${min}rem, ${preferred}vw, ${max}rem)`;
};

