import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import BrandLogo from '../assets/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useGsapReveal } from '../hooks/useGsapReveal';

export default function AdminBootstrapPage() {
  const { adminBootstrap, claimInitialAdmin } = useAuth();
  const navigate = useNavigate();
  const containerRef = useGsapReveal('.gsap-auth', []);

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    passcode: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await claimInitialAdmin(form);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to initialize admin account.');
    } finally {
      setSubmitting(false);
    }
  };

  const canClaim = adminBootstrap.canClaimInitialAdmin || adminBootstrap.requiresPasscode;

  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center px-4 py-12">
      <div ref={containerRef} className="w-full max-w-[400px]">
        <div className="gsap-auth flex justify-center mb-6">
          <BrandLogo variant="light" size="lg" />
        </div>

        <div className="gsap-auth text-center mb-6">
          <h1 className="text-[22px] font-bold text-[#191919]">Campus Admin Setup</h1>
          <p className="text-sm text-[#878787] mt-1">
            Create the primary administrator account for SaylaniHub.
          </p>
        </div>

        {!canClaim ? (
          <div className="gsap-auth p-5 rounded-xl border border-[#ECEEEF] bg-[#F4F5F7] text-center space-y-3">
            <p className="text-sm font-medium text-[#191919]">
              An administrator account has already been initialized.
            </p>
            <Link
              to="/login"
              className="inline-block px-5 py-2.5 rounded-lg bg-[#299D91] text-white text-sm font-semibold"
            >
              Go to Login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="gsap-auth space-y-4">
            {error && (
              <div className="p-3 rounded-lg bg-[#FEE2E2] text-[#DC2626] text-xs font-medium">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="admin-name" className="block text-[13px] font-medium text-[#191919] mb-1.5">
                Administrator Name
              </label>
              <input
                id="admin-name"
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Campus Coordinator"
                className="w-full h-11 px-3.5 rounded-lg border border-[#D0D5DD] text-sm text-[#191919] focus:outline-none focus:border-[#299D91]"
              />
            </div>

            <div>
              <label htmlFor="admin-email" className="block text-[13px] font-medium text-[#191919] mb-1.5">
                Admin Email Address
              </label>
              <input
                id="admin-email"
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="admin@saylanihub.edu"
                className="w-full h-11 px-3.5 rounded-lg border border-[#D0D5DD] text-sm text-[#191919] focus:outline-none focus:border-[#299D91]"
              />
            </div>

            <div>
              <label htmlFor="admin-pw" className="block text-[13px] font-medium text-[#191919] mb-1.5">
                Password
              </label>
              <input
                id="admin-pw"
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Minimum 6 characters"
                className="w-full h-11 px-3.5 rounded-lg border border-[#D0D5DD] text-sm text-[#191919] focus:outline-none focus:border-[#299D91]"
              />
            </div>

            {adminBootstrap.requiresPasscode && (
              <div>
                <label htmlFor="admin-passcode" className="block text-[13px] font-medium text-[#191919] mb-1.5">
                  Admin Setup Passcode
                </label>
                <input
                  id="admin-passcode"
                  type="password"
                  required
                  value={form.passcode}
                  onChange={(e) => setForm({ ...form, passcode: e.target.value })}
                  placeholder="Enter configured ADMIN_BOOTSTRAP_PASSCODE"
                  className="w-full h-11 px-3.5 rounded-lg border border-[#D0D5DD] text-sm text-[#191919] focus:outline-none focus:border-[#299D91]"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 rounded-lg bg-[#299D91] hover:bg-[#22847A] text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Initializing...' : 'Claim Admin Account'}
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
