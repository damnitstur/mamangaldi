'use client';

import { useState, useEffect } from 'react';
import { X, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface AnnouncementBannerProps {
  message: string;
  dismissible?: boolean;
}

export default function AnnouncementBanner({ 
  message, 
  dismissible = true 
}: AnnouncementBannerProps) {
  const [mounted, setMounted] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const [isDismissed, setIsDismissed] = useState(false);

  useEffect(() => {
    setMounted(true);
    // Check if user has dismissed this banner before
    const dismissed = localStorage.getItem('announcement-dismissed');
    if (dismissed === 'true') {
      setIsDismissed(true);
      setIsVisible(false);
    }
  }, []);

  const handleDismiss = () => {
    setIsVisible(false);
    if (dismissible) {
      localStorage.setItem('announcement-dismissed', 'true');
      setIsDismissed(true);
    }
  };

  if (!mounted || isDismissed || !isVisible) {
    return null;
  }

  return (
    <div className="relative bg-gradient-to-r from-rose-500 via-rose-500 to-rose-500 text-white overflow-hidden">
      {/* Animated Background Pattern */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC40Ij48cGF0aCBkPSJNMzYgMzRjMC0yLjIxLTEuNzktNC00LTRzLTQgMS43OS00IDQgMS43OSA0IDQgNCA0LTEuNzkgNC00em0wLTEwYzAtMi4yMS0xLjc5LTQtNC00cy00IDEuNzktNCA0IDEuNzkgNCA0IDQgNC0xLjc5IDQtNHptLTEwIDBjMC0yLjIxLTEuNzktNC00LTRzLTQgMS43OS00IDQgMS43OSA0IDQgNCA0LTEuNzkgNC00eiIvPjwvZz48L2c+PC9zdmc+')] animate-slide-slow"></div>
      </div>

      <div className="relative container mx-auto px-4 py-2.5 flex items-center justify-center gap-3">
        {/* Icon */}
        <AlertCircle className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0 animate-pulse" />

        {/* Scrolling Text Container */}
        <div className="flex-1 overflow-hidden relative">
          <div className="inline-block animate-marquee whitespace-nowrap">
            <span className="text-xs sm:text-sm font-medium mx-4">{message}</span>
            <span className="text-xs sm:text-sm font-medium mx-4">{message}</span>
            <span className="text-xs sm:text-sm font-medium mx-4">{message}</span>
          </div>
        </div>

        {/* Dismiss Button */}
        {dismissible && (
          <Button
            variant="ghost"
            size="icon"
            onClick={handleDismiss}
            className="h-6 w-6 sm:h-7 sm:w-7 flex-shrink-0 hover:bg-white/20 text-white"
            aria-label="Close announcement"
          >
            <X className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </Button>
        )}
      </div>

      {/* Custom Animations */}
      <style jsx>{`
        @keyframes marquee {
          0% {
            transform: translateX(0);
          }
          100% {
            transform: translateX(-33.333%);
          }
        }

        .animate-marquee {
          animation: marquee 20s linear infinite;
        }

        @keyframes slide-slow {
          0% {
            transform: translateX(0);
          }
          100% {
            transform: translateX(60px);
          }
        }

        .animate-slide-slow {
          animation: slide-slow 10s linear infinite;
        }
      `}</style>
    </div>
  );
}

