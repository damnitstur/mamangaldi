import { useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { VillaImage, GalleryCategory, LightboxImage } from '../types/villa';

const useGallery = (galleryImages: VillaImage[] = [], villaName: string = 'Villa') => {
  // Use villa.gallery namespace for villa detail page gallery
  const t = useTranslations('villa.gallery');

  const images = useMemo(
    () =>
      galleryImages.map((img) => ({
        ...img,
        title: img.title || villaName,
      })),
    [galleryImages, villaName]
  );

  const { categories, categorizedImages, categoryLabels } = useMemo(() => {
    const categoryMap: Record<string, VillaImage[]> = {};
    images.forEach((image) => {
      const category = image.category || 'other';
      if (!categoryMap[category]) {
        categoryMap[category] = [];
      }
      categoryMap[category].push(image);
    });

    const categoryLabels: Record<string, string> = {
      pool: t('categories.pool'),
      bedroom: t('categories.bedroom'),
      living: t('categories.living'),
      kitchen: t('categories.kitchen'),
      bathroom: t('categories.bathroom'),
      outdoor: t('categories.outdoor'),
      other: t('categories.other'),
    };

    const categories: GalleryCategory[] = Object.entries(categoryMap).map(([id, images]) => ({
      id,
      name: categoryLabels[id] || id,
      count: images.length,
    }));

    const categorizedImages: Array<{ category: string; images: VillaImage[]; count: number }> =
      Object.entries(categoryMap).map(([category, images]) => ({
        category,
        images,
        count: images.length,
      }));

    return { categories, categorizedImages, categoryLabels };
  }, [images, t]);

  const featuredImages = useMemo(() => {
    const featured = images.filter((img) => img.featured);
    if (featured.length >= 5) {
      return featured;
    }
    const nonFeatured = images.filter((img) => !img.featured);
    const combined = [...featured, ...nonFeatured];
    return combined.slice(0, 5);
  }, [images]);

  const getImagesByCategory = (categoryId: string) => {
    if (categoryId === 'all') return images;
    return images.filter((image) => image.category === categoryId);
  };

  const prepareImagesForLightbox = (imgs: VillaImage[]): LightboxImage[] => {
    return imgs.map((img) => {
      const categoryLabel =
        categoryLabels[img.category || 'other'] || img.category || 'Other';
      return {
        src: img.url,
        alt: img.title || 'Villa Image',
        title: img.title,
        description: categoryLabel, // Lightbox uses description for caption usually, or we map it to caption
        caption: categoryLabel, // Explicitly set caption as requested
      };
    });
  };

  const lightboxImages = useMemo(
    () => prepareImagesForLightbox(images),
    [images, categoryLabels]
  );

  return {
    images,
    categories,
    featuredImages,
    lightboxImages,
    getImagesByCategory,
    prepareImagesForLightbox,
    categorizedImages,
    categoryLabels,
  };
};

export default useGallery;
