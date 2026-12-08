import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth, isEditorTaskDone } from '../context/AuthContext';
import { SidebarProvider } from '@/components/ui/sidebar';
import { SidebarInset } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/app-sidebar';
import { DevModeBanner } from '@/components/DevModeBanner';

export default function ProtectedRoute() {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-muted border-t-primary" />
          <p className="text-sm text-muted-foreground animate-pulse">Memuat...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // User logged in but has no roles assigned — send to forbidden page with logout option
  const hasRoles = Array.isArray(user?.roles) && user.roles.length > 0;
  if (!hasRoles) {
    return <Navigate to="/403" replace />;
  }

  // Jika user memiliki role editor dan belum menyelesaikan tugas pengisian katalog,
  // kunci semua halaman admin dan arahkan langsung ke kuesioner tugas.
  // Server-truth: selesai = tidak ada task aktif + sudah pernah menyelesaikan task.
  const isEditor = user?.role === 'editor' || (Array.isArray(user?.roles) && user.roles.includes('editor'));
  const isTaskDone = isEditorTaskDone(user);

  if (isEditor && !isTaskDone) {
    return <Navigate to="/editor/survey-task" replace />;
  }

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="min-w-0">
        <Outlet />
      </SidebarInset>
      <DevModeBanner />
    </SidebarProvider>
  );
}
