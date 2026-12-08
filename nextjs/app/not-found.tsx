'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Home, ArrowLeft, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function NotFound() {
  const t = useTranslations('notFound');
  

  return (
    <div className="min-h-screen bg-background flex flex-col justify-center py-12 px-4">
      <div className="mx-auto w-full max-w-md">
        <Card>
          <CardContent className="pt-6 text-center">
            <div className="mb-6">
              <div className="mx-auto h-24 w-24 rounded-full bg-muted flex items-center justify-center mb-4">
                <span className="text-4xl font-bold text-muted-foreground">404</span>
              </div>
            </div>

            <CardTitle className="text-2xl mb-2">{t('title')}</CardTitle>
            <CardDescription className="mb-8">
              {t('description')}
            </CardDescription>

            <div className="space-y-3">
              <Button asChild className="w-full">
                <Link href="/">
                  <Home className="h-4 w-4 mr-2" />
                  {t('backToHome')}
                </Link>
              </Button>

              <Button
                variant="outline"
                onClick={() => window.history.back()}
                className="w-full"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                {t('goBack')}
              </Button>
            </div>

            <div className="mt-8 pt-6 border-t">
              <p className="text-sm text-muted-foreground">
                {t('lookingFor')}{' '}
                <Link href="/villas" className="text-primary hover:underline inline-flex items-center">
                  <Search className="h-3 w-3 mr-1" />
                  {t('villaSearch')}
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

