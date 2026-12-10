import type { Metadata } from "next";
import "./globals.css";
import { DM_Sans } from "next/font/google";
import { ReactScan } from "@/components/react-scan";
import { cn } from "@/lib/utils";

const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: "Mamang Aldi",
  description: "Mamang Aldi — Villa & Penginapan Puncak",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  manifest: "/site.webmanifest",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html suppressHydrationWarning className={cn("font-sans", dmSans.variable)}>
      <body>
        {process.env.NODE_ENV === "development" && <ReactScan />}
        {children}
      </body>
    </html>
  );
}
