import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import BrandLogo from '../assets/BrandLogo';
import { useGsapReveal } from '../hooks/useGsapReveal';
import { authApi } from '../services/api';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const containerRef = useGsapReveal('.gsap-auth', []);

  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [previewCode, setPreviewCode] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleRequestCode = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setSubmitting(true);
    try {
      const { data } = await authApi.forgotPassword({ email });
      setMessage(data.message);
      if (data.previewResetCode) {
        setPreviewCode(data.previewResetCode);
      }
      setStep(2);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to initiate password reset.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { data } = await authApi.resetPassword({ email, code, newPassword });
      setMessage(data.message);
      setTimeout(() => navigate('/login'), 1200);
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid or expired reset code.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center px-4 py-12">
      <div ref={containerRef} className="w-full max-w-[390px]">
        <div className="gsap-auth flex justify-center mb-8">
          <BrandLogo variant="light" size="lg" />
        </div>

        <div className="gsap-auth text-center mb-7">
          <h1 className="text-[22px] font-bold text-[#191919]">Forgot Password?</h1>
          <p className="text-sm text-[#878787] mt-1.5">
            {step === 1
              ? 'Enter your email address to get the password reset code.'
              : 'Enter the reset code and choose a new password.'}
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-[#FEE2E2] text-[#DC2626] text-xs font-medium">
            {error}
          </div>
        )}

        {message && (
          <div className="mb-4 p-3 rounded-lg bg-[#E8F5F3] text-[#191919] text-xs font-medium">
            <p>{message}</p>
            {previewCode && (
              <p className="mt-1 font-mono font-semibold text-[#299D91]">
                Preview Reset Code: {previewCode}
              </p>
            )}
          </div>
        )}

        {step === 1 ? (
          <form onSubmit={handleRequestCode} className="gsap-auth space-y-5">
            <div>
              <label htmlFor="reset-email" className="block text-[13px] font-medium text-[#191919] mb-1.5">
                Email Address
              </label>
              <input
                id="reset-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="hello@saylanihub.edu"
                className="w-full h-11 px-3.5 rounded-lg border border-[#D0D5DD] text-sm text-[#191919] focus:outline-none focus:border-[#299D91]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 rounded-lg bg-[#299D91] hover:bg-[#22847A] text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Sending code...' : 'Password Reset'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleReset} className="gsap-auth space-y-4">
            <div>
              <label htmlFor="reset-code" className="block text-[13px] font-medium text-[#191919] mb-1.5">
                Verification Code
              </label>
              <input
                id="reset-code"
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="6-character code"
                className="w-full h-11 px-3.5 rounded-lg border border-[#D0D5DD] text-sm font-mono uppercase text-[#191919] focus:outline-none focus:border-[#299D91]"
              />
            </div>

            <div>
              <label htmlFor="reset-new-pw" className="block text-[13px] font-medium text-[#191919] mb-1.5">
                New Password
              </label>
              <input
                id="reset-new-pw"
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full h-11 px-3.5 rounded-lg border border-[#D0D5DD] text-sm text-[#191919] focus:outline-none focus:border-[#299D91]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 rounded-lg bg-[#299D91] hover:bg-[#22847A] text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        )}

        <div className="mt-6 text-center">
          <Link to="/login" className="text-sm font-medium text-[#878787] hover:text-[#191919]">
            Back to login
          </Link>
        </div>
      </div>
    </div>
  );
}
