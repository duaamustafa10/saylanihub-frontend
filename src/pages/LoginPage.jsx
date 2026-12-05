import { Eye, EyeOff } from 'lucide-react';
import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import BrandLogo from '../assets/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useGsapReveal } from '../hooks/useGsapReveal';

export default function LoginPage() {
  const { login, adminBootstrap } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const containerRef = useGsapReveal('.gsap-auth', []);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [keepSignedIn, setKeepSignedIn] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const fromPath = location.state?.from?.pathname || '/';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login({ email, password });
      navigate(fromPath, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to sign in. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center px-4 py-12">
      <div ref={containerRef} className="w-full max-w-[390px]">
        <div className="gsap-auth flex justify-center mb-10">
          <BrandLogo variant="light" size="lg" />
        </div>

        <form onSubmit={handleSubmit} className="gsap-auth space-y-5">
          {error && (
            <div className="p-3 rounded-lg bg-[#FEE2E2] text-[#DC2626] text-xs font-medium">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="login-email" className="block text-[13px] font-medium text-[#191919] mb-1.5">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@saylanihub.edu"
              className="w-full h-11 px-3.5 rounded-lg border border-[#D0D5DD] text-sm text-[#191919] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#299D91] focus:ring-2 focus:ring-[#299D91]/15 transition-all"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="login-password" className="text-[13px] font-medium text-[#191919]">
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-xs font-medium text-[#299D91] hover:text-[#22847A]"
              >
                Forgot Password?
              </Link>
            </div>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full h-11 pl-3.5 pr-10 rounded-lg border border-[#D0D5DD] text-sm text-[#191919] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#299D91] focus:ring-2 focus:ring-[#299D91]/15 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#878787] hover:text-[#191919] cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <label className="flex items-center gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={keepSignedIn}
              onChange={(e) => setKeepSignedIn(e.target.checked)}
              className="w-4 h-4 rounded border-[#D0D5DD] accent-[#299D91] cursor-pointer"
            />
            <span className="text-[13px] text-[#525256]">Keep me signed in</span>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 rounded-lg bg-[#299D91] hover:bg-[#22847A] text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Signing in...' : 'Login'}
          </button>
        </form>

        <div className="gsap-auth mt-7 text-center space-y-3">
          <p className="text-sm text-[#525256]">
            New to campus portal?{' '}
            <Link to="/signup" className="font-semibold text-[#299D91] hover:text-[#22847A]">
              Create an account
            </Link>
          </p>

          {(adminBootstrap.canClaimInitialAdmin || adminBootstrap.requiresPasscode) && (
            <p className="text-xs text-[#878787] pt-2 border-t border-[#F3F3F3]">
              Setting up campus administration?{' '}
              <Link to="/admin-setup" className="font-medium text-[#191919] hover:text-[#299D91] underline">
                Initialize Admin Account
              </Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
