'use client';

import { useState, useEffect } from 'react';
import { Wifi, WifiOff, Loader2 } from 'lucide-react';
import { quickHealthCheck } from '@/app/lib/api-test';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export default function ApiStatus() {
  const [isHealthy, setIsHealthy] = useState<boolean | null>(null);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);
  const [isChecking, setIsChecking] = useState(false);

  const checkHealth = async () => {
    setIsChecking(true);
    try {
      const healthy = await quickHealthCheck();
      setIsHealthy(healthy);
      setLastChecked(new Date());
    } catch (error) {
      setIsHealthy(false);
      setLastChecked(new Date());
    } finally {
      setIsChecking(false);
    }
  };

  useEffect(() => {
    // Only run in development and if API_STATUS_ENABLED is true
    if (process.env.NODE_ENV !== 'development') return;
    
    // Initial check (delayed to avoid immediate API call)
    const initialDelay = setTimeout(() => {
      checkHealth();
    }, 2000);

    // Check every 15 minutes to reduce API calls
    const interval = setInterval(checkHealth, 15 * 60 * 1000);

    return () => {
      clearTimeout(initialDelay);
      clearInterval(interval);
    };
  }, []);

  // Only show in development and can be disabled via env var
  if (process.env.NODE_ENV !== 'development' || process.env.NEXT_PUBLIC_DISABLE_API_STATUS === 'true') {
    return null;
  }

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <Badge
        variant={
          isHealthy === null 
            ? 'secondary' 
            : isHealthy 
            ? 'default' 
            : 'destructive'
        }
        className={cn(
          "flex items-center space-x-2 px-3 py-2 shadow-lg",
          isChecking && "animate-pulse"
        )}
      >
        {isChecking ? (
          <Loader2 className="h-3 w-3 animate-spin" />
        ) : isHealthy === null ? (
          <div className="h-3 w-3 rounded-full bg-muted-foreground" />
        ) : isHealthy ? (
          <Wifi className="h-3 w-3" />
        ) : (
          <WifiOff className="h-3 w-3" />
        )}
        <span className="text-xs font-medium">
          API: {isChecking
            ? 'Checking...'
            : isHealthy === null
            ? 'Unknown'
            : isHealthy
            ? 'Connected'
            : 'Disconnected'}
        </span>
        {lastChecked && (
          <span className="text-xs opacity-75">
            {lastChecked.toLocaleTimeString()}
          </span>
        )}
      </Badge>
    </div>
  );
}
