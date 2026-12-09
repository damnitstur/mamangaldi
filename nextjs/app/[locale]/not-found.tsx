import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { LogoSingle } from "@/components/Logo";

export default async function LocaleNotFound() {
  const t = await getTranslations("villaDetail.notFound");

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#F9FAFB] px-6 text-center">
      <LogoSingle height={36} />
      <h1 className="mt-5 text-xl font-bold text-foreground">{t("title")}</h1>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">
        {t("description")}
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex h-10 items-center justify-center rounded-full bg-foreground px-6 text-xs font-semibold text-background transition-opacity hover:opacity-85"
      >
        {t("backHome")}
      </Link>
    </main>
  );
}
