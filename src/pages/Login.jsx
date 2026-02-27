import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import toast, { Toaster } from 'react-hot-toast';
import { Moon, Sun } from 'lucide-react';
import crownExcelLogo from '../assets/crown_excel_logo.png';
import landscapeLogo from '../assets/original color landscape.png';

export const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotLoading, setForgotLoading] = useState(false);
  const { login, forgotPassword } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const logoSrc = theme === 'light' ? landscapeLogo : crownExcelLogo;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const result = await login(email, password);
      setLoading(false);
      if (result.success) {
        navigate('/');
      }
    } catch {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    if (!email?.trim()) return;
    setForgotLoading(true);
    const result = await forgotPassword(email.trim());
    setForgotLoading(false);
    if (result.success) {
      setShowForgotPassword(false);
    } else if (result.error) {
      toast.error(result.error);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left side - Image */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-gray-900">
        <img
          src="https://images.unsplash.com/photo-1497366216548-37526070297c?w=1200"
          alt=""
          className="absolute inset-0 w-full h-full object-cover opacity-90"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-primary-900/60 via-primary-800/40 to-gray-900/70" />
        <div className="relative z-10 flex flex-col justify-between p-12 text-white">
          <div>
            <img src={logoSrc} alt="Crown Excel" className="h-24 object-contain object-left" />
            <p className="mt-3 text-primary-200 text-sm">Content Management System</p>
          </div>
          <div>
            <p className="text-primary-100 text-sm max-w-md">
              Manage your products, catalogue, carousel, and branding from one place.
            </p>
          </div>
        </div>
      </div>

      {/* Right side - Form */}
      <div className="w-full lg:w-1/2 flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-16 bg-white dark:bg-gray-900 relative">
        <button
          type="button"
          onClick={toggleTheme}
          className="absolute top-4 right-4 p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <Sun className="w-5 h-5 text-gray-600 dark:text-gray-300" /> : <Moon className="w-5 h-5 text-gray-600 dark:text-gray-300" />}
        </button>
        <div className="mx-auto w-full max-w-md">
          {/* Mobile logo */}
          <div className="lg:hidden flex flex-col items-center mb-8">
            <img src={logoSrc} alt="Crown Excel" className="h-20 object-contain" />
            <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">Sign in to your account</p>
          </div>

          {showForgotPassword ? (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Forgot password?</h2>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Enter your email and we&apos;ll send you a link to reset your password.
                </p>
              </div>
              <form onSubmit={handleForgotPassword} className="space-y-4">
                <Input
                  type="email"
                  label="Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="admin@crown-excel.com"
                />
                <Button type="submit" className="w-full" loading={forgotLoading}>
                  Send reset link
                </Button>
              </form>
              <button
                type="button"
                onClick={() => setShowForgotPassword(false)}
                className="w-full text-center text-sm text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300"
              >
                ← Back to sign in
              </button>
            </div>
          ) : (
            <>
              <div className="hidden lg:block">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Sign in</h2>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Sign in to your account</p>
              </div>
              <form onSubmit={handleSubmit} className="mt-8 space-y-5">
                <Input
                  type="email"
                  label="Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="admin@crown-excel.com"
                />
                <div>
                  <Input
                    type="password"
                    label="Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    placeholder="••••••••"
                  />
                  <div className="mt-2 text-right">
                    <button
                      type="button"
                      onClick={() => setShowForgotPassword(true)}
                      className="text-sm text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300"
                    >
                      Forgot password?
                    </button>
                  </div>
                </div>
                <Button type="submit" className="w-full" loading={loading}>
                  Sign In
                </Button>
              </form>
            </>
          )}
        </div>
      </div>
      <Toaster />
    </div>
  );
};
