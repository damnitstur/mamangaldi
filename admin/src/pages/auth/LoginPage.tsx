import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, isEditorTaskDone } from '@/context/AuthContext';
import { LoginForm } from '../../components/login-form';
import { Logo } from '@/components/Logo';

export default function LoginPage() {
  const { isAuthenticated, isLoading, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      const isEditor = user?.role === 'editor' || (Array.isArray(user?.roles) && user.roles.includes('editor'));
      const isTaskDone = isEditorTaskDone(user);

      if (isEditor && !isTaskDone) {
        navigate('/editor/survey-task', { replace: true });
      } else {
        navigate('/admin', { replace: true });
      }
    }
  }, [isAuthenticated, isLoading, user, navigate]);
  return (
    <div className="grid min-h-svh overflow-hidden lg:grid-cols-2 bg-background">
      <div className="relative hidden bg-zinc-950 text-white flex flex-col justify-between p-12 lg:flex border-r border-border/40">
        <div className="flex items-center gap-2.5">
          <Logo variant="white" height={36} />
        </div>

        <div className="space-y-4 max-w-md">
          <h1 className="text-3xl font-extrabold tracking-tight text-white leading-snug">
            Mamang Aldi
          </h1>
          <p className="text-zinc-400 text-sm leading-relaxed">
            Tempat untuk berhenti sejenak, berkumpul, dan menikmati Puncak dengan cara yg lebih santai
          </p>
        </div>

        <div className="text-xs text-zinc-500">
          © {new Date().getFullYear()} Mamang Aldi Management. All rights reserved.
        </div>
      </div>

      <div className="flex flex-col gap-4 p-6 overflow-y-auto md:p-10 justify-center items-center">
        <div className="w-full max-w-sm">
          <LoginForm />
        </div>
      </div>
    </div>
  );
}
