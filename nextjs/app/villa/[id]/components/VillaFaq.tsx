'use client';

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

export interface VillaFaqItem {
  id?: string | number;
  question: string;
  answer: string;
  sort_order?: number;
}

interface VillaFaqProps {
  faqs?: VillaFaqItem[] | null;
}

export const VillaFaq = ({ faqs }: VillaFaqProps) => {
  const items = Array.isArray(faqs) ? faqs.filter((f) => f?.question && f?.answer) : [];

  return (
    <div className="space-y-4">
      <span className="text-xl font-heading">FAQ</span>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">belum diisi</p>
      ) : (
        <Accordion type="single" collapsible className="w-full">
          {items.map((faq, index) => (
            <AccordionItem key={faq.id ?? index} value={`faq-${faq.id ?? index}`}>
              <AccordionTrigger className="text-left text-sm font-semibold">
                {faq.question}
              </AccordionTrigger>
              <AccordionContent className="text-sm text-muted-foreground whitespace-pre-line">
                {faq.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      )}
    </div>
  );
};

export default VillaFaq;
