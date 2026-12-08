import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';

export default function GoogleLinkCallbackPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, setUser } = useAuth();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Linking Google account...');

  useEffect(() => {
    const handleCallback = async () => {
      const success = searchParams.get('success');
      const googleEmail = searchParams.get('google_email');
      const error = searchParams.get('error');

      // Check for errors
      if (success === 'false' || error) {
        setStatus('error');
        setMessage(error || 'Linking failed');
        setTimeout(() => navigate('/admin/settings'), 3000);
        return;
      }

      // Success
      if (success === 'true') {
        // Update user context with google_email
        if (user && googleEmail) {
          setUser({
            ...user,
            google_email: googleEmail,
          });
        }

        setStatus('success');
        setMessage('Google account linked successfully!');
        
        // Redirect to settings
        setTimeout(() => navigate('/admin/settings'), 1500);
      } else {
        setStatus('error');
        setMessage('Invalid callback response');
        setTimeout(() => navigate('/admin/settings'), 3000);
      }
    };

    handleCallback();
  }, [searchParams, navigate, user, setUser]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md text-center">
        {status === 'loading' && (
          <>
            <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              Linking Account...
            </h2>
            <p className="text-gray-600">{message}</p>
          </>
        )}

        {status === 'success' && (
          <>
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg
                className="w-8 h-8 text-green-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              Success!
            </h2>
            <p className="text-gray-600">{message}</p>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg
                className="w-8 h-8 text-red-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              Linking Failed
            </h2>
            <p className="text-gray-600 mb-4">{message}</p>
            <p className="text-sm text-gray-500">Redirecting to settings...</p>
          </>
        )}
      </div>
    </div>
  );
}
