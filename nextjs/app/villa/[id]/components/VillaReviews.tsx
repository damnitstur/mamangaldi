'use client';

import { Star } from 'lucide-react';

export interface VillaReviewItem {
  id?: string | number;
  author_name?: string;
  name?: string;
  author_photo_url?: string | null;
  reviewerPhotoUrl?: string | null;
  rating?: number | string;
  stars?: number | string;
  review_text?: string;
  text?: string;
  review_date?: string | null;
  publishAt?: string | null;
  review_url?: string | null;
  reviewUrl?: string | null;
}

interface VillaReviewsProps {
  reviews?: VillaReviewItem[] | null;
}

export const VillaReviews = ({ reviews }: VillaReviewsProps) => {
  const items = Array.isArray(reviews) ? reviews : [];

  return (
    <div className="space-y-4">
      <span className="text-xl font-heading">Ulasan Tamu</span>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">belum diisi</p>
      ) : (
        <div className="flex gap-3 overflow-x-auto scrollbar-hide snap-x snap-mandatory pb-1 -mx-1 px-1">
          {items.map((review, index) => {
            const author = review.author_name || review.name || 'Tamu';
            const rating = Number(review.rating ?? review.stars ?? 5);
            const text = review.review_text || review.text || '';
            const date = review.review_date || review.publishAt || '';
            const photo = review.author_photo_url || review.reviewerPhotoUrl || null;
            const url = review.review_url || review.reviewUrl || null;

            return (
              <div
                key={review.id ?? index}
                className="w-[240px] shrink-0 snap-start rounded-xl border border-border bg-card p-3.5 space-y-2.5"
              >
                <div className="flex items-center gap-2.5">
                  {photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={photo}
                      alt={author}
                      className="w-8 h-8 rounded-full object-cover shrink-0"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center shrink-0">
                      <span className="text-xs font-bold text-muted-foreground">
                        {author.charAt(0).toUpperCase()}
                      </span>
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold truncate">{author}</p>
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`w-3 h-3 ${i < Math.round(rating) ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/30'}`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
                {text && (
                  <p className="text-xs text-muted-foreground leading-relaxed line-clamp-4">
                    {text}
                  </p>
                )}
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  {date ? (
                    <span className="text-[10px] text-muted-foreground/70 truncate">{date}</span>
                  ) : (
                    <span />
                  )}
                  {url && (
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[10px] font-semibold text-primary hover:underline shrink-0"
                    >
                      Lihat
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default VillaReviews;
