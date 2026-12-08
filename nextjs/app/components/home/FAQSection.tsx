'use client';

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { HelpCircle, MessageCircle } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Card, CardContent, CardDescription, CardFooter, CardTitle, CardHeader } from '@/components/ui/card';
import { Button } from "@/components/ui/button"
// FAQ Structured Data is rendered in page.tsx (server component) for better SEO

interface FAQSectionProps {
  faq?: any;
  aboutUs?: any; // For contact info
}

export default function FAQSection({ faq, aboutUs }: FAQSectionProps) {
  const pathname = usePathname();
  const segments = pathname?.split('/') || [];
  const locale = ['id', 'en', 'ar'].includes(segments[1]) ? segments[1] : 'id';
  const t = useTranslations('faq');
  const tHomepage = useTranslations('homepage');
  const content = faq || tHomepage.raw('faq');
  const contactInfo = aboutUs?.contact || tHomepage.raw('aboutUs.contact');

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXTAUTH_URL || '';
  const currentUrl = `${baseUrl}${pathname || ''}#faq-section`;

  return (
    <section id="faq-section" className="py-16 bg-background">
      <div className="container mx-auto px-4">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="text-center mb-12">
            <div className="flex items-center justify-center gap-2 mb-4">
              <HelpCircle className="w-8 h-8 text-foreground" />
              <h2 className="text-3xl lg:text-4xl font-bold text-foreground">
                {content.headline}
              </h2>
            </div>
            <p className="text-muted-foreground text-lg">
              {t('description')}
            </p>
            <Badge variant="secondary" className="leading-none mx-1 border-none text-xs">
              {content.items.length} {t('popularQuestions')}
            </Badge>
          </div>

          {/* FAQ Accordion */}
          <div className="space-y-6 pb-4">
            <Accordion type="single" collapsible>
              {content.items.map((faq: any, index: number) => (
                <AccordionItem key={faq.id || index} value={`item-${faq.id || index}`}>
                  <AccordionTrigger className="text-left font-semibold text-sm">
                    {faq.question}
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground">
                    {typeof faq.answer === 'string' ? (
                      <p>{faq.answer}</p>
                    ) : Array.isArray(faq.answer) ? (
                      faq.answer.map((paragraph: string, idx: number) => (
                        <p key={idx} className={idx > 0 ? 'mt-2' : ''}>{paragraph}</p>
                      ))
                    ) : (
                      <p>{String(faq.answer)}</p>
                    )}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>

          {/* Contact for More Questions */}
          <div className="mt-12 text-center">
            <Card className="bg-card">
              <CardHeader>
                <CardTitle>
                  {t('stillHaveQuestions')}
                </CardTitle>
                <CardDescription>
                  {t('customerService')}
                </CardDescription>
              </CardHeader>
              <CardFooter className='flex justify-center gap-4'>

                {contactInfo?.socialMedia?.find((s: any) => s.platform === 'whatsapp') && (
                  <Button
                    variant='outline'
                    asChild
                  >
                    <a
                      href={contactInfo.socialMedia.find((s: any) => s.platform === 'whatsapp').url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <MessageCircle className="w-4 h-4" />
                      {t('chatWhatsApp')}
                    </a>
                  </Button>
                )}

                {contactInfo?.office?.email && (
                  <Button
                    variant='outline'
                    asChild
                  >
                    <a
                      href={`mailto:${contactInfo.office.email}`}
                    >
                      {t('sendEmail')}
                    </a>
                  </Button>
                )}
              </CardFooter>
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
}