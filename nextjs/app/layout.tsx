import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Mamang Aldi',
  description: 'Mamang Aldi — Villa & Penginapan Puncak',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
