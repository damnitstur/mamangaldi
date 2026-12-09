import Link from "next/link";
import { LogoSingle } from "@/components/Logo";

export default function VillaNotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#F9FAFB] px-6 text-center">
      <LogoSingle height={36} />
      <h1 className="mt-5 text-xl font-bold text-foreground">
        Villa tidak ditemukan
      </h1>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">
        Properti yang Anda cari mungkin sudah tidak tersedia atau alamat tautannya
        kurang tepat.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex h-10 items-center justify-center rounded-full bg-foreground px-6 text-xs font-semibold text-background transition-opacity hover:opacity-85"
      >
        Kembali ke Beranda
      </Link>
    </main>
  );
}
