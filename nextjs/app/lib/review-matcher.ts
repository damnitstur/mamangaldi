import reviewsId from '@/app/data/reviews.json';
import reviewsEn from '@/app/data/reviews-en.json';

interface Review {
  title: string;
  url: string;
  stars: number;
  name: string;
  reviewUrl: string;
  text: string | null;
}

/**
 * Match reviews from JSON data to a villa based on villa name
 * Returns aggregate rating data for structured data
 */
export function getVillaReviews(villaName: string, locale: string = 'id'): {
  reviews: Review[];
  aggregateRating: {
    ratingValue: number;
    ratingCount: number;
    reviewCount: number;
    bestRating: number;
    worstRating: number;
  } | null;
} {
  const reviews = locale === 'id' ? reviewsId : reviewsEn;
  
  // Normalize villa name for matching
  const normalizeVillaName = (name: string): string => {
    return name
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .replace(/villa\s*/gi, '')
      .trim();
  };
  
  const normalizedVillaName = normalizeVillaName(villaName);
  
  // Find reviews that match the villa name
  const matchedReviews = reviews.filter((review: Review) => {
    const reviewTitle = normalizeVillaName(review.title);
    
    // Try exact match first
    if (reviewTitle === normalizedVillaName) {
      return true;
    }
    
    // Try partial match (e.g., "abah 1" matches "Villa Abah 1" or "villa abah18")
    if (reviewTitle.includes(normalizedVillaName) || normalizedVillaName.includes(reviewTitle)) {
      return true;
    }
    
    // Try word-by-word match for compound names
    const villaWords = normalizedVillaName.split(' ');
    const reviewWords = reviewTitle.split(' ');
    
    // If villa name has multiple words, check if all are in review title
    if (villaWords.length > 1) {
      const allWordsMatch = villaWords.every(word => 
        reviewWords.some(reviewWord => 
          reviewWord.includes(word) || word.includes(reviewWord)
        )
      );
      if (allWordsMatch) {
        return true;
      }
    }
    
    return false;
  });
  
  // Calculate aggregate rating
  if (matchedReviews.length === 0) {
    return {
      reviews: [],
      aggregateRating: null
    };
  }
  
  const totalRating = matchedReviews.reduce((sum: number, review: Review) => sum + review.stars, 0);
  const averageRating = totalRating / matchedReviews.length;
  
  return {
    reviews: matchedReviews,
    aggregateRating: {
      ratingValue: Math.round(averageRating * 10) / 10, // Round to 1 decimal
      ratingCount: matchedReviews.length,
      reviewCount: matchedReviews.length,
      bestRating: 5,
      worstRating: 1
    }
  };
}

/**
 * Get reviews for Villa detail page structured data
 */
export function formatReviewsForSchema(reviews: Review[]) {
  return reviews.slice(0, 5).map(review => ({
    '@type': 'Review',
    author: {
      '@type': 'Person',
      name: review.name
    },
    reviewRating: {
      '@type': 'Rating',
      ratingValue: review.stars.toString(),
      bestRating: '5',
      worstRating: '1'
    },
    reviewBody: review.text || '',
    url: review.reviewUrl
  }));
}
