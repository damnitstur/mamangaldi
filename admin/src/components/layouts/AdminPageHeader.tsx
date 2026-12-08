import React, { ReactNode } from 'react';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from '@/components/ui/breadcrumb';
import { Separator } from '@/components/ui/separator';
import { SidebarTrigger } from '@/components/ui/sidebar';

interface AdminPageHeaderProps {
  breadcrumbTitle: string;
  rightContent?: ReactNode;
  className?: string;
}

/**
 * Reusable Admin Page Header Component
 *
 * Usage:
 * ```tsx
 * <AdminPageHeader
 *   breadcrumbTitle="Dashboard"
 *   rightContent={<Button>Export</Button>}
 * />
 * ```
 */
export function AdminPageHeader({
  breadcrumbTitle,
  rightContent,
  className,
}: AdminPageHeaderProps) {
  return (
    <header
      className={`flex h-16 shrink-0 items-center justify-between border-b border-border gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12 bg-background px-4 ${className || ''}`}
    >
      <div className="flex items-center gap-2">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 h-4" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbPage>{breadcrumbTitle}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div>
      {rightContent && <div className="flex items-center gap-3">{rightContent}</div>}
    </header>
  );
}
