import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { AlertCircle, CheckCircle2, ArrowLeft } from 'lucide-react';

import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

export default function SignupPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  const [googleData, setGoogleData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [passwordMatch, setPasswordMatch] = useState(true);

  // Check for Google Data in URL
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const googleDataParam = params.get('google_data');

    if (googleDataParam) {
      try {
        const decoded = JSON.parse(atob(googleDataParam));
        setGoogleData(decoded);
        setFormData(prev => ({
          ...prev,
          name: decoded.name || '',
          email: decoded.email || '',
        }));
      } catch (e) {
        console.error("Failed to parse google data", e);
        setError("Failed to load Google account data. Please try again.");
      }
    }
  }, [location.search]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));

    if (name === 'confirmPassword' || name === 'password') {
      const pwd = name === 'password' ? value : formData.password;
      const confirm = name === 'confirmPassword' ? value : formData.confirmPassword;
      setPasswordMatch(pwd === confirm || !confirm);

      if (name !== 'confirmPassword' && formData.confirmPassword) {
        setPasswordMatch(value === formData.confirmPassword);
      }
    }
  };

  const handleGoogleSignup = async () => {
    setLoading(true);
    setError('');

    try {
      const API_URL = import.meta.env.VITE_API_URL || '/api';
      // Request redirect URL from backend
      const response = await fetch(`${API_URL}/auth/google/redirect`);
      const data = await response.json();

      if (data.success && data.auth_url) {
        window.location.href = data.auth_url;
      } else {
        setError('Failed to initiate Google Sign Up');
        setLoading(false);
      }
    } catch (err) {
      setError('Connection failed. Please try again.');
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordMatch) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const API_URL = import.meta.env.VITE_API_URL || '/api';

      const payload: any = {
        name: formData.name,
        email: formData.email,
        password: formData.password,
        password_confirmation: formData.confirmPassword,
      };

      // Add Google Data if available
      if (googleData) {
        payload.google_id = googleData.google_id;
        payload.avatar_url = googleData.avatar;
      }

      const response = await fetch(`${API_URL}/auth/admin/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess('Registration successful! Please wait for approval from super admin.');
        // Reset form but keep success message
        setFormData({
          name: '',
          email: '',
          password: '',
          confirmPassword: '',
        });
        setGoogleData(null); // Clear google mode

        // Auto redirect to login after 3 seconds
        setTimeout(() => navigate('/login'), 3000);
      } else {
        setError(data.message || 'Failed to register');
        if (data.errors) {
          const firstError = Object.values(data.errors)[0];
          if (Array.isArray(firstError)) {
            setError(firstError[0] as string);
          }
        }
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-muted/40 p-4">
      <Card className={cn("w-full max-w-md shadow-lg", googleData ? "border-primary/50" : "")}>
        <CardHeader className="space-y-1 text-center">
          <div className="flex justify-start w-full mb-2">
            <Button variant="ghost" size="icon" onClick={() => navigate('/login')} className="h-8 w-8 -ml-2">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </div>
          <CardTitle className="text-2xl font-bold">
            {googleData ? 'Complete Registration' : 'Create an account'}
          </CardTitle>
          <CardDescription>
            {googleData
              ? `Welcome, ${googleData.name}! Please set a password to continue.`
              : 'Enter your email below to create your account'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6">
            {/* Google Signup Button (Only if NOT in Google Mode) */}
            {!googleData && (
              <>
                <Button variant="outline" type="button" onClick={handleGoogleSignup} disabled={loading} className="w-full">
                  <svg className="mr-2 h-4 w-4" aria-hidden="true" focusable="false" data-prefix="fab" data-icon="google" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 488 512">
                    <path fill="currentColor" d="M488 261.8C488 403.3 391.1 504 248 504 110.8 504 0 393.2 0 256S110.8 8 248 8c66.8 0 123 24.5 166.3 64.9l-67.5 64.9C258.5 52.6 94.3 116.6 94.3 256c0 86.5 69.1 156.6 153.7 156.6 98.2 0 135-70.4 140.8-106.9H248v-85.3h236.1c2.3 12.7 3.9 24.9 3.9 41.4z"></path>
                  </svg>
                  Sign up with Google
                </Button>
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-background px-2 text-muted-foreground">
                      Or continue with
                    </span>
                  </div>
                </div>
              </>
            )}

            {/* Messages */}
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            {success && (
              <div className="bg-green-500/15 text-green-600 text-sm p-3 rounded-md flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4" />
                <span>{success}</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit}>
              <div className="grid gap-4">

                {/* Avatar Preview for Google Mode */}
                {googleData?.avatar && (
                  <div className="flex justify-center mb-2">
                    <img
                      src={googleData.avatar}
                      alt={googleData.name}
                      className="w-16 h-16 rounded-full border-2 border-primary/20"
                    />
                  </div>
                )}

                <div className="grid gap-2">
                  <Label htmlFor="name">Full Name</Label>
                  <Input
                    id="name"
                    name="name"
                    type="text"
                    placeholder="John Doe"
                    value={formData.name}
                    onChange={handleChange}
                    disabled={loading || !!googleData} // Disable if from Google
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="m@example.com"
                    value={formData.email}
                    onChange={handleChange}
                    disabled={loading || !!googleData} // Disable if from Google
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    placeholder="Minimal 8 characters"
                    value={formData.password}
                    onChange={handleChange}
                    disabled={loading}
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="confirmPassword">Confirm Password</Label>
                  <Input
                    id="confirmPassword"
                    name="confirmPassword"
                    type="password"
                    placeholder="Re-enter password"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    disabled={loading}
                    className={!passwordMatch && formData.confirmPassword ? "border-destructive focus-visible:ring-destructive" : ""}
                    required
                  />
                  {!passwordMatch && formData.confirmPassword && (
                    <p className="text-destructive text-xs">Passwords do not match</p>
                  )}
                </div>

                <Button type="submit" className="w-full mt-4" disabled={loading}>
                  {loading ? (
                    <>
                      <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"></span>
                      {googleData ? 'Completing Registration...' : 'Create account'}
                    </>
                  ) : (
                    googleData ? 'Complete Registration' : 'Create account'
                  )}
                </Button>
              </div>
            </form>
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-2">
          {!googleData && (
            <div className="text-center text-sm text-muted-foreground w-full">
              Already have an account?{" "}
              <Link to="/login" className="underline underline-offset-4 hover:text-primary">
                Sign in
              </Link>
            </div>
          )}
          <div className="text-center text-xs text-muted-foreground mt-2">
            By clicking continue, you agree to our <a href="#" className="underline hover:text-primary">Terms of Service</a>{" "}
            and <a href="#" className="underline hover:text-primary">Privacy Policy</a>.
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}
