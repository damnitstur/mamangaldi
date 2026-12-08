import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';

export default function GoogleCallbackPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Processing Google login...');

  useEffect(() => {
    const handleCallback = async () => {
      const token = searchParams.get('token');
      const error = searchParams.get('error');

      // Check for errors from backend redirection
      if (error) {
        setStatus('error');
        setMessage(decodeURIComponent(error));
        setTimeout(() => navigate('/login'), 4000);
        return;
      }

      if (token) {
        // Login Successful!
        // Construct user object from params if available, or fetch /me later
        const userData = {
          id: Number(searchParams.get('user_id')),
          name: searchParams.get('name'),
          email: searchParams.get('email'),
          avatar: searchParams.get('avatar'),
          // Roles will be fetched by AuthProvider on next load or we can fetch /me here
        };

        // Save auth data
        localStorage.setItem('auth_token', token);
        
        // Immediate redirect to dashboard
        window.location.href = '/admin';
      } else {
        // No token and no error? Something is wrong.
        setStatus('error');
        setMessage('Gagal memproses login Google. Tidak ada token diterima.');
        setTimeout(() => navigate('/login'), 3000);
      }
    };

    handleCallback();
  }, [searchParams, navigate, setUser]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="flex flex-col items-center justify-center space-y-4">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-300 border-t-blue-600" />
        <p className="text-sm text-gray-500 animate-pulse">Authenticating...</p>
      </div>
    </div>
  );
}
