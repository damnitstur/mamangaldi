import React from 'react';

interface PublicLayoutProps {
  children: React.ReactNode;
}

/**
 * Public Layout - For non-authenticated pages like booking form
 * Provides a branded, centered layout with gradient background
 */
export default function PublicLayout({ children }: PublicLayoutProps) {
  return (
    <div className="min-h-screen py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {children}
      </div>
    </div>
  );
}
