import { getTranslations } from "next-intl/server";
import { Star, ExternalLink } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { HomeReviewsSummary } from "@/lib/villas-source";

export interface HomeReviewsProps {
  summary: HomeReviewsSummary;
}

export async function HomeReviews({ summary }: HomeReviewsProps) {
  if (summary.items.length === 0) return null;

  const [t, tCommon] = await Promise.all([
    getTranslations("homeReviews"),
    getTranslations("common"),
  ]);

  return (
    <section className="bg-[#F3F4F6] py-14 sm:py-20">
      <div className="mx-auto w-full max-w-[1140px] px-5 sm:px-10">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              {t("eyebrow")}
            </p>
            <h2 className="mt-2 text-2xl font-medium tracking-tight text-foreground sm:text-3xl">
              {t("title")}
            </h2>
          </div>

          <div className="inline-flex w-fit items-center gap-3 rounded-full border border-border bg-white px-4 py-2">
            <span className="inline-flex items-center gap-1 text-sm font-bold text-foreground">
              <Star className="size-4 fill-amber-400 text-amber-400" />
              {summary.averageRating.toFixed(1)}
            </span>
            <span className="h-3.5 w-px bg-border" aria-hidden="true" />
            <span className="text-xs text-muted-foreground">
              {t("summaryText", {
                reviews: summary.totalReviews,
                count: summary.villaCount,
              })}
            </span>
          </div>
        </div>

        {/* Review Cards */}
        <div className="mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:grid md:grid-cols-3 md:overflow-visible md:pb-0">
          {summary.items.slice(0, 6).map((rev) => (
            <article
              key={rev.id}
              className="flex w-[290px] shrink-0 snap-start flex-col justify-between rounded-xl bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] md:w-auto"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="inline-flex items-center gap-0.5 text-amber-400"
                    aria-label={tCommon("ratingOutOf", { rating: rev.rating })}
                  >
                    {Array.from({ length: 5 }, (_, i) => (
                      <Star
                        key={i}
                        className={`size-3.5 ${
                          i < rev.rating
                            ? "fill-amber-400 text-amber-400"
                            : "text-muted-foreground/30"
                        }`}
                      />
                    ))}
                  </span>

                  {rev.villaSlug ? (
                    <Link
                      href={`/villa/${rev.villaSlug}`}
                      className="rounded-full bg-[#F3F4F6] px-2.5 py-0.5 text-[11px] font-medium text-foreground/80 transition-colors hover:bg-foreground hover:text-background"
                    >
                      {rev.villaName}
                    </Link>
                  ) : (
                    <span className="rounded-full bg-[#F3F4F6] px-2.5 py-0.5 text-[11px] font-medium text-foreground/80">
                      {rev.villaName}
                    </span>
                  )}
                </div>

                <p className="mt-3.5 line-clamp-4 text-[13px] leading-relaxed text-foreground/85">
                  &ldquo;{rev.text}&rdquo;
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-border/70 pt-3">
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-foreground">
                    {rev.authorName}
                  </p>
                  {rev.dateLabel && (
                    <p className="text-[11px] text-muted-foreground">
                      {rev.dateLabel}
                    </p>
                  )}
                </div>

                {rev.reviewUrl && (
                  <a
                    href={rev.reviewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={t("viewOnMapsAria", { author: rev.authorName })}
                    className="shrink-0 text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <ExternalLink className="size-3.5" />
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
