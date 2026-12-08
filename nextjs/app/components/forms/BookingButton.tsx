'use client';

import { Button } from '@/components/ui/button';
import { MessageCircle, Calendar } from 'lucide-react';

interface BookingButtonProps {
  onClick: () => void;
  variant?: 'default' | 'outline' | 'ghost' | 'destructive';
  size?: 'default' | 'sm' | 'lg';
  className?: string;
  children?: React.ReactNode;
  icon?: boolean;
  badge?: number;
}

export function BookingButton({
  onClick,
  variant = 'default',
  size = 'default',
  className,
  children,
  icon = true,
  badge,
  ...props
}: BookingButtonProps) {
  return (
    <Button
      onClick={onClick}
      variant={variant}
      size={size}
      className={className}
      {...props}
    >
      {icon && <MessageCircle className="h-4 w-4 mr-2" aria-hidden="true" />}
      {children || 'Chat'}
      {badge !== undefined && badge > 0 && (
        <span className="ml-1.5 inline-flex items-center justify-center h-4 min-w-4 px-1 text-[10px] font-bold bg-white text-primary rounded-full shadow-xs">
          {badge}
        </span>
      )}
    </Button>
  );
}

export function BookingCalendarButton({
  onClick,
  variant = 'outline',
  size = 'default',
  className = '',
  children,
  ...props
}: BookingButtonProps) {
  return (
    <Button
      onClick={onClick}
      variant={variant}
      size={size}
      className={`${className}`}
      {...props}
    >
      <Calendar className="h-4 w-4 mr-2" aria-hidden="true" />
      {children || 'Cek Ketersediaan'}
    </Button>
  );
}
