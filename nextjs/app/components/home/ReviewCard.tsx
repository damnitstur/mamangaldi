'use client';

import { Star } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

interface ReviewCardProps {
  review: {
    title: string;
    url: string;
    stars: number;
    name: string;
    reviewUrl: string;
    text: string | null;
  };
}

export default function ReviewCard({ review }: ReviewCardProps) {
  return (
    <Card className="flex-shrink-0 w-[280px] h-[180px] hover:shadow-lg transition-shadow duration-300">
      <CardContent className="px-4 flex flex-col h-full">
        <div className="flex items-start justify-between mb-2">
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-sm line-clamp-1">
              {review.name}
            </h3>
          </div>
          <div className="flex gap-0.5 ms-2 flex-shrink-0">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star
                key={i}
                className={`w-3 h-3 ${i < review.stars
                  ? 'fill-yellow-400 text-yellow-400'
                  : 'fill-gray-300 text-gray-300'
                  }`}
              />
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-hidden mb-3">
          <p className="text-xs text-muted-foreground line-clamp-3">
            {review.text ? (
              <>
                &ldquo;{review.text.length > 120 ? review.text.substring(0, 120) + '...' : review.text}&rdquo;
              </>
            ) : (
              <span className="italic text-gray-400">No review text available</span>
            )}
          </p>
        </div>

        <div className="mt-auto pt-2 border-t">
          <p className="font-medium text-xs truncate">
            {review.title}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
