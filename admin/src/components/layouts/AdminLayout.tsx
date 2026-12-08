import React, { ReactNode } from 'react';
import { AdminPageHeader } from './AdminPageHeader';

interface AdminLayoutProps {
  title: string;
  rightContent?: ReactNode;
  children: ReactNode;
  contentClassName?: string;
}

export function AdminLayout({
  title,
  rightContent,
  children,
  contentClassName = '',
}: AdminLayoutProps) {
  return (
    <>
      <AdminPageHeader breadcrumbTitle={title} rightContent={rightContent} />
      <div className={`flex flex-1 flex-col gap-4 p-4 md:p-6 pb-24 min-w-0 ${contentClassName}`}>
        {children}
      </div>
    </>
  );
}
