import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import api from '../utils/api';
import { apiEndpoints } from '../config/api';
import toast from 'react-hot-toast';
import { useTheme } from '../context/ThemeContext';
import crownExcelLogo from '../assets/crown_excel_logo.png';
import landscapeLogo from '../assets/original color landscape.png';

export const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { theme } = useTheme();
  const token = searchParams.get('token') || '';

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const logoSrc = theme === 'light' ? landscapeLogo : crownExcelLogo;

  useEffect(() => {
    if (!token) {
      toast.error('Invalid or missing reset link');
      navigate('/login');
    }
  }, [token, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    if (password !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    setLoading(true);
    try {
      await api.post(apiEndpoints.auth.resetPassword, { token, password });
      toast.success('Password has been reset successfully');
      setSuccess(true);
      setTimeout(() => navigate('/login'), 2000);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Invalid or expired reset link');
    } finally {
      setLoading(false);
    }
  };

  if (!token) return null;

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 bg-white dark:bg-gray-900">
        <div className="text-center max-w-md">
          <img src={logoSrc} alt="Crown Excel" className="h-16 mx-auto mb-6" />
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Password reset</h2>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            Your password has been reset successfully. Redirecting to login…
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-gray-900">
        <img
          src="https://images.unsplash.com/photo-1497366216548-37526070297c?w=1200"
          alt=""
          className="absolute inset-0 w-full h-full object-cover opacity-90"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-primary-900/60 via-primary-800/40 to-gray-900/70" />
        <div className="relative z-10 flex flex-col justify-between p-12 text-white">
          <img src={logoSrc} alt="Crown Excel" className="h-24 object-contain object-left" />
          <p className="text-primary-100 text-sm max-w-md">
            Enter your new password below.
          </p>
        </div>
      </div>

      <div className="w-full lg:w-1/2 flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-16 bg-white dark:bg-gray-900">
        <div className="mx-auto w-full max-w-md">
          <div className="lg:hidden flex justify-center mb-8">
            <img src={logoSrc} alt="Crown Excel" className="h-20 object-contain" />
          </div>

          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Set new password</h2>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Enter your new password below.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <Input
              type="password"
              label="New password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              placeholder="••••••••"
            />
            <Input
              type="password"
              label="Confirm password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              minLength={6}
              placeholder="••••••••"
            />
            <Button type="submit" className="w-full" loading={loading}>
              Reset password
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-gray-500 dark:text-gray-400">
            <Link to="/login" className="text-primary-600 dark:text-primary-400 hover:underline">
              ← Back to sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};
