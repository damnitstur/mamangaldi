import { useState, useCallback } from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { VillaImage } from '../types/villa';

interface GalleryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  images: VillaImage[];
  categorizedImages: Array<{
    category: string;
    images: VillaImage[];
    count: number;
  }>;
  categoryLabels: Record<string, string>;
  onImageClick: (index: number) => void;
}

export const GalleryDialog = ({
  open,
  onOpenChange,
  images,
  categorizedImages,
  categoryLabels,
  onImageClick,
}: GalleryDialogProps) => {
  const t = useTranslations('villa.gallery');
  const tCommon = useTranslations('common');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const displayImages =
    selectedCategory === 'all'
      ? images
      : categorizedImages.find((cat) => cat.category === selectedCategory)?.images || [];

  const handleImageClick = useCallback(
    (image: VillaImage) => {
      const index = images.findIndex((img) => img.id === image.id);
      if (index !== -1) {
        // Close dialog first
        onOpenChange(false);
        // Open lightbox with a slight delay to prevent state update conflicts
        setTimeout(() => {
          onImageClick(index);
        }, 50);
      }
    },
    [images, onImageClick, onOpenChange]
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>{t('title')}</DialogTitle>
        </DialogHeader>

        {/* Category Filter */}
        <div className="flex flex-wrap gap-2 mb-4">
          <Button
            variant={selectedCategory === 'all' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setSelectedCategory('all')}
          >
            {tCommon('all')} ({images.length})
          </Button>
          {categorizedImages.map((category) => (
            <Button
              key={category.category}
              variant={selectedCategory === category.category ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedCategory(category.category)}
            >
              {categoryLabels[category.category] || category.category} ({category.count})
            </Button>
          ))}
        </div>

        {/* Image Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 max-h-[70vh] overflow-y-auto">
          {displayImages.map((image) => (
            <div
              key={image.id}
              className="relative aspect-square rounded-lg overflow-hidden cursor-pointer group"
              onClick={() => handleImageClick(image)}
            >
              <Image
                src={image.url}
                alt={image.caption || 'Gallery image'}
                fill
                loading="lazy"
                className="object-cover group-hover:scale-105 transition-transform duration-300"
                sizes="(max-width: 768px) 50vw, 33vw"
                quality={75}
              />

              {image.featured && (
                <Badge className="absolute top-2 left-2 bg-primary text-primary-foreground">
                  Featured
                </Badge>
              )}

              {image.caption && (
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-3">
                  <p className="text-white text-sm line-clamp-2">{image.caption}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
};
