// Server component untuk FAQ structured data
// JSON-LD akan di-render di body (ini normal untuk Next.js App Router)
// Google masih bisa membaca JSON-LD dari body

interface FAQItem {
  id?: string | number;
  question: string;
  answer: string | string[];
}

interface FAQQuestion {
  '@type': 'Question';
  name: string;
  acceptedAnswer: {
    '@type': 'Answer';
    text: string;
  };
}

interface FAQPageStructuredData {
  '@context': 'https://schema.org';
  '@type': 'FAQPage';
  headline?: string;
  mainEntity: FAQQuestion[];
  creator?: {
    '@type': 'Person';
    name: string;
    jobTitle: string;
    affiliation: {
      '@type': 'Organization';
      name: string;
    };
  };
}

interface FAQStructuredDataServerProps {
  faqItems: FAQItem[];
  headline?: string;
  url?: string;
}

export default function FAQStructuredDataServer({ 
  faqItems, 
  headline,
  url 
}: FAQStructuredDataServerProps) {
  // Generate FAQPage structured data according to schema.org
  // Google requires at least 2 FAQ items, but we'll generate for all items
  const mainEntity: FAQQuestion[] = faqItems
    .filter((item) => item.question && item.answer) // Filter out empty items
    .map((item): FAQQuestion | null => {
      // Clean HTML tags from question and answer
      const cleanQuestion = typeof item.question === 'string' 
        ? item.question.replace(/<[^>]*>/g, '').trim()
        : String(item.question).replace(/<[^>]*>/g, '').trim();
      
      const cleanAnswer = typeof item.answer === 'string' 
        ? item.answer.replace(/<[^>]*>/g, '').trim()
        : Array.isArray(item.answer) 
          ? item.answer
              .map((a: string | unknown) => typeof a === 'string' ? a.replace(/<[^>]*>/g, '').trim() : String(a))
              .filter((a: string) => a.length > 0) // Remove empty strings
              .join(' ')
          : String(item.answer).replace(/<[^>]*>/g, '').trim();

      // Skip if question or answer is empty after cleaning
      if (!cleanQuestion || !cleanAnswer) {
        return null;
      }

      return {
        '@type': 'Question',
        name: cleanQuestion,
        acceptedAnswer: {
          '@type': 'Answer',
          text: cleanAnswer
        }
      };
    })
    .filter((item): item is FAQQuestion => item !== null); // Remove null items with type guard

  // Only add structured data if we have at least 2 valid FAQ items
  // Google requires at least 2 FAQ items for Rich Results
  if (mainEntity.length < 2) {
    return null;
  }

  const faqStructuredData: FAQPageStructuredData = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity,
    // Creator information
    creator: {
      '@type': 'Person',
      name: 'its tur',
      jobTitle: 'Customer Support at Mamang Aldi',
      affiliation: {
        '@type': 'Organization',
        name: 'Mamang Aldi'
      }
    }
  };

  // If headline is provided, add it to the structured data
  if (headline) {
    faqStructuredData.headline = headline;
  }

  return (
    <script
      id="faq-structured-data"
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(faqStructuredData),
      }}
    />
  );
}

