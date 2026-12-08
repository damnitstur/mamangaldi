import { useCallback } from 'react';
import Lightbox from 'yet-another-react-lightbox';
import 'yet-another-react-lightbox/styles.css';
import Zoom from 'yet-another-react-lightbox/plugins/zoom';
import Thumbnails from 'yet-another-react-lightbox/plugins/thumbnails';
import Fullscreen from 'yet-another-react-lightbox/plugins/fullscreen';
import Slideshow from 'yet-another-react-lightbox/plugins/slideshow';
import Counter from 'yet-another-react-lightbox/plugins/counter';
import Captions from 'yet-another-react-lightbox/plugins/captions';
import 'yet-another-react-lightbox/plugins/thumbnails.css';
import 'yet-another-react-lightbox/plugins/captions.css';
import 'yet-another-react-lightbox/plugins/counter.css';

interface VillaLightboxProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  images: Array<{
    src: string;
    alt: string;
    caption?: string;
  }>;
  currentIndex: number;
  onIndexChange: (index: number) => void;
}

export const VillaLightbox = ({
  open,
  onOpenChange,
  images,
  currentIndex,
  onIndexChange,
}: VillaLightboxProps) => {
  const handleClose = useCallback(() => {
    onOpenChange(false);
  }, [onOpenChange]);

  const handleIndexChange = useCallback(
    ({ index: newIndex }: { index: number }) => {
      onIndexChange(newIndex);
    },
    [onIndexChange]
  );

  if (!images.length) {
    return null;
  }

  return (
    <Lightbox
      open={open}
      close={handleClose}
      slides={images}
      index={currentIndex}
      on={{ view: handleIndexChange }}
      plugins={[Captions, Counter, Fullscreen, Slideshow, Thumbnails, Zoom]}
      carousel={{
        finite: true,
        preload: 2,
        padding: '16px',
        spacing: '16px',
      }}
      controller={{
        closeOnPullDown: true,
        closeOnBackdropClick: true,
        touchAction: 'pan-y',
      }}
      animation={{
        fade: 250,
        swipe: 500,
        navigation: 300,
      }}
      toolbar={{
        buttons: [
          <button
            key="close"
            type="button"
            aria-label="Close"
            onClick={handleClose}
            className="yarl__button"
          >
            ✕
          </button>,
        ],
      }}
      captions={{
        showToggle: true,
        descriptionTextAlign: 'center',
      }}
      counter={{
        container: { style: { top: 'unset', bottom: 0 } },
      }}
      thumbnails={{
        position: 'bottom',
        width: 120,
        height: 80,
        border: 1,
        borderRadius: 8,
        padding: 16,
        gap: 16,
        imageFit: 'cover',
        vignette: true,
      }}
      zoom={{
        maxZoomPixelRatio: 3,
        zoomInMultiplier: 2,
        doubleTapDelay: 300,
        doubleClickDelay: 300,
        doubleClickMaxStops: 2,
        keyboardMoveDistance: 50,
        wheelZoomDistanceFactor: 100,
        pinchZoomDistanceFactor: 100,
        scrollToZoom: true,
      }}
      slideshow={{
        autoplay: false,
        delay: 3000,
      }}
      fullscreen={{
        auto: false,
      }}
      styles={{
        container: { backgroundColor: 'rgba(0, 0, 0, 0.95)' },
      }}
    />
  );
};
