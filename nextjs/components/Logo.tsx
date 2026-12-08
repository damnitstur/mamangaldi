import * as React from 'react';

export type LogoVariant = 'default' | 'white' | 'dark' | 'monochrome';

export interface LogoProps extends React.SVGProps<SVGSVGElement> {
  height?: number;
  variant?: LogoVariant;
  subtitle?: string;
}

const PEAK_PRIMARY_D =
  'M9.80293 6.83356C9.81287 6.80244 10.6944 5.25241 11.7621 3.38856C12.8298 1.52472 13.727 0 13.7558 0C13.7845 0 16.8794 5.37687 20.633 11.9488C24.3862 18.5208 27.4632 23.9204 27.4705 23.9473C27.4784 23.9773 26.8279 23.9916 24.119 23.9705L21.124 18.8019L16.6368 18.7492L15.1111 16.1122L17.2972 16.099C19.3478 16.0868 19.4827 16.08 19.465 15.9935C19.4545 15.9429 18.1599 13.6819 16.5882 10.97C15.0159 8.25755 13.7129 6.03296 13.692 6.02611C13.6711 6.01925 13.1712 6.84674 12.582 7.86463C11.9922 8.88252 11.4923 9.72478 11.4709 9.73639C11.4494 9.74746 11.0609 9.11194 10.6081 8.32347C10.1553 7.53501 9.793 6.86468 9.80293 6.83356Z';

const PEAK_ACCENT_D =
  'M4.47649 16.0858C6.92768 11.8076 8.97104 8.25075 9.01705 8.18219C9.06306 8.11415 9.1164 8.07829 9.13627 8.10308C9.15561 8.12786 11.2131 11.6725 13.7077 15.9804C16.2028 20.2877 18.2524 23.854 18.2629 23.9046C18.2801 23.9911 18.1808 23.9969 15.2224 23.9943L12.2421 18.851C10.6029 16.0226 9.24973 13.7088 9.23561 13.7099C9.22149 13.711 8.92189 14.2041 8.57 14.8064C8.21811 15.4087 7.92949 15.9134 7.92792 15.9276C7.92636 15.9419 8.96163 17.7461 10.2291 19.9359C11.496 22.1257 12.5323 23.9357 12.5312 23.9573C12.5302 23.979 11.8416 23.9974 9.4709 24.0001L7.92845 21.3367C7.07984 19.8715 6.37397 18.6722 6.35985 18.6706C6.34574 18.6696 6.02783 19.1949 5.65399 19.8388C5.28014 20.4823 4.96694 21.0229 4.95857 21.0392C4.94969 21.0561 5.30889 21.7048 5.75594 22.4806C6.20299 23.2564 6.569 23.9151 6.569 23.9441C6.569 23.979 5.43595 23.9969 3.27495 23.9969C0.664285 23.9969 -0.0149163 23.9832 0.000246754 23.931C0.0107041 23.8946 2.0253 20.3647 4.47649 16.0858Z';

function getFillColors(variant: LogoVariant): { primary: string; accent: string; text: string } {
  switch (variant) {
    case 'white':
      return { primary: '#FFFFFF', accent: 'rgba(255,255,255,0.75)', text: '#FFFFFF' };
    case 'monochrome':
      return { primary: 'currentColor', accent: 'currentColor', text: 'currentColor' };
    case 'dark':
      return { primary: '#132210', accent: '#667544', text: '#132210' };
    case 'default':
    default:
      return { primary: '#132210', accent: '#667544', text: '#132210' };
  }
}

export function LogoSingle({
  className = '',
  height = 24,
  variant = 'default',
  ...props
}: LogoProps) {
  const { primary, accent } = getFillColors(variant);
  return (
    <svg
      viewBox="0 0 28 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      height={height}
      className={`w-auto transition-colors ${className}`.trim()}
      aria-hidden="true"
      {...props}
    >
      <path fillRule="evenodd" clipRule="evenodd" d={PEAK_PRIMARY_D} fill={primary} />
      <path d={PEAK_ACCENT_D} fill={accent} />
    </svg>
  );
}

export const LogoMark = LogoSingle;

export function Logo({
  className = '',
  height = 32,
  variant = 'default',
  subtitle = 'PUNCAK VILLA',
  ...props
}: LogoProps) {
  const { primary, accent, text } = getFillColors(variant);
  return (
    <svg
      viewBox="0 0 172 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      height={height}
      className={`w-auto transition-colors ${className}`.trim()}
      aria-label="Mamang Aldi"
      {...props}
    >
      <path fillRule="evenodd" clipRule="evenodd" d={PEAK_PRIMARY_D} fill={primary} />
      <path d={PEAK_ACCENT_D} fill={accent} />
      <text
        x="36"
        y="14"
        fill={text}
        fontSize="13"
        fontWeight="800"
        letterSpacing="0.06em"
        fontFamily="system-ui, -apple-system, sans-serif"
      >
        MAMANG ALDI
      </text>
      <text
        x="36.5"
        y="22"
        fill={accent}
        fontSize="6.8"
        fontWeight="600"
        letterSpacing="0.22em"
        fontFamily="system-ui, -apple-system, sans-serif"
      >
        {subtitle}
      </text>
    </svg>
  );
}
