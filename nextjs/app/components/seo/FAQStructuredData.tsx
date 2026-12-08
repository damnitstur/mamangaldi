'use client';

import { useEffect } from 'react';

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

interface FAQStructuredDataProps {
  faqItems: FAQItem[];
  headline?: string;
  url?: string;
}

export default function FAQStructuredData({ 
  faqItems, 
  headline,
  url 
}: FAQStructuredDataProps) {
  useEffect(() => {
    // Remove existing script if any
    const existingScript = document.getElementById('faq-structured-data');
    if (existingScript) {
      existingScript.remove();
    }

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

    // Only add structured data if we have at least 2 valid FAQ items
    // Google requires at least 2 FAQ items for Rich Results
    if (faqStructuredData.mainEntity.length < 2) {
      console.warn('FAQ Structured Data: Need at least 2 FAQ items for Google Rich Results');
      return;
    }

    // If headline is provided, add it to the structured data
    if (headline) {
      faqStructuredData.headline = headline;
    }

    // Create and append script tag
    const script = document.createElement('script');
    script.id = 'faq-structured-data';
    script.type = 'application/ld+json';
    script.text = JSON.stringify(faqStructuredData);
    document.head.appendChild(script);

    // Cleanup function
    return () => {
      const scriptToRemove = document.getElementById('faq-structured-data');
      if (scriptToRemove) {
        scriptToRemove.remove();
      }
    };
  }, [faqItems, headline, url]);

  return null;
}

