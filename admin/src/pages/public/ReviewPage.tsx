import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Textarea } from '@/components/ui/textarea';
import { Star, Loader2, Send, CheckCircle2, AlertCircle } from 'lucide-react';
import PublicLayout from '@/components/layouts/PublicLayout';
import { toast } from 'sonner';
import content from '@/content/public/pages.json';

const t = content.review;

export default function ReviewPage() {
  const [searchParams] = useSearchParams();
  const code = searchParams.get('code');
  
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!code) {
    return (
      <PublicLayout>
        <div className="py-20 flex justify-center">
          <Card className="w-full max-w-md text-center py-8">
            <CardContent className="space-y-4">
              <AlertCircle className="h-16 w-16 text-destructive mx-auto" />
              <h2 className="text-2xl font-bold text-destructive">{t.invalidCode.title}</h2>
              <p className="text-muted-foreground">{t.invalidCode.description}</p>
            </CardContent>
          </Card>
        </div>
      </PublicLayout>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rating === 0) {
      toast.error(t.ratingRequired);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/public/booking/review/${code}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'X-Public-Api-Key': 'pqoewqhequqhuejkas'
        },
        body: JSON.stringify({ rating, comment })
      });
      
      const data = await response.json();
      if (data.success) {
        setSubmitted(true);
      } else {
        setError(data.message || t.errors.submitFailed);
      }
    } catch {
      setError(t.errors.networkError);
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <PublicLayout>
        <div className="py-20 flex justify-center">
          <Card className="w-full max-w-md text-center py-8">
            <CardContent className="space-y-4">
              <CheckCircle2 className="h-16 w-16 text-green-500 mx-auto" />
              <h2 className="text-2xl font-bold">{t.success.title}</h2>
              <p className="text-muted-foreground">{t.success.description}</p>
              <Button variant="outline" onClick={() => window.location.href = '/'}>{t.success.backButton}</Button>
            </CardContent>
          </Card>
        </div>
      </PublicLayout>
    );
  }

  const ratingKey = String(rating) as keyof typeof t.ratingDescriptions;

  return (
    <PublicLayout>
      <div className="py-12 flex justify-center">
        <Card className="w-full max-w-lg">
          <CardHeader>
            <CardTitle>{t.heading}</CardTitle>
            <CardDescription>{t.description}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="flex flex-col items-center gap-2">
                <label className="text-sm font-medium">{t.ratingLabel}</label>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      className="focus:outline-none transition-transform hover:scale-110"
                      onMouseEnter={() => setHover(star)}
                      onMouseLeave={() => setHover(0)}
                      onClick={() => setRating(star)}
                    >
                      <Star
                        className={`h-10 w-10 ${
                          (hover || rating) >= star ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <p className="text-sm text-muted-foreground h-5">
                  {rating > 0 && t.ratingDescriptions[ratingKey]}
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">{t.commentLabel}</label>
                <Textarea
                  placeholder={t.commentPlaceholder}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="min-h-[120px]"
                />
              </div>

              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <><Send className="mr-2 h-4 w-4" /> {t.submitButton}</>}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </PublicLayout>
  );
}
