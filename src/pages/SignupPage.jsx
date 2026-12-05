import { Eye, EyeOff } from 'lucide-react';
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import BrandLogo from '../assets/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useGsapReveal } from '../hooks/useGsapReveal';

export default function SignupPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const containerRef = useGsapReveal('.gsap-auth', []);

  const [form, setForm] = useState({
    name: '',
    email: '',
    role: 'student',
    department: 'Web & Mobile App Development',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await register(form);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center px-4 py-12">
      <div ref={containerRef} className="w-full max-w-[400px]">
        <div className="gsap-auth flex justify-center mb-6">
          <BrandLogo variant="light" size="lg" />
        </div>

        <h1 className="gsap-auth text-[22px] font-bold text-[#191919] text-center mb-7">
          Create an account
        </h1>

        <form onSubmit={handleSubmit} className="gsap-auth space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-[#FEE2E2] text-[#DC2626] text-xs font-medium">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="signup-name" className="block text-[13px] font-medium text-[#191919] mb-1.5">
              Name
            </label>
            <input
              id="signup-name"
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Ayesha Khan"
              className="w-full h-11 px-3.5 rounded-lg border border-[#D0D5DD] text-sm text-[#191919] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#299D91] focus:ring-2 focus:ring-[#299D91]/15"
            />
          </div>

          <div>
            <label htmlFor="signup-email" className="block text-[13px] font-medium text-[#191919] mb-1.5">
              Email Address
            </label>
            <input
              id="signup-email"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="hello@saylanihub.edu"
              className="w-full h-11 px-3.5 rounded-lg border border-[#D0D5DD] text-sm text-[#191919] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#299D91] focus:ring-2 focus:ring-[#299D91]/15"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="signup-role" className="block text-[13px] font-medium text-[#191919] mb-1.5">
                Campus Role
              </label>
              <select
                id="signup-role"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full h-11 px-3 rounded-lg border border-[#D0D5DD] text-sm text-[#191919] bg-white focus:outline-none focus:border-[#299D91]"
              >
                <option value="student">Student</option>
                <option value="staff">Campus Staff</option>
              </select>
            </div>
            <div>
              <label htmlFor="signup-dept" className="block text-[13px] font-medium text-[#191919] mb-1.5">
                Program / Dept
              </label>
              <input
                id="signup-dept"
                type="text"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                placeholder="WMA Batch 15"
                className="w-full h-11 px-3 rounded-lg border border-[#D0D5DD] text-sm text-[#191919] focus:outline-none focus:border-[#299D91]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="signup-password" className="block text-[13px] font-medium text-[#191919] mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                id="signup-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Minimum 6 characters"
                className="w-full h-11 pl-3.5 pr-10 rounded-lg border border-[#D0D5DD] text-sm text-[#191919] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#299D91] focus:ring-2 focus:ring-[#299D91]/15"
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

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 rounded-lg bg-[#299D91] hover:bg-[#22847A] text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer mt-2"
          >
            {submitting ? 'Creating account...' : 'Sign up'}
          </button>
        </form>

        <p className="gsap-auth mt-7 text-center text-sm text-[#525256]">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-[#299D91] hover:text-[#22847A]">
            Sign in here
          </Link>
        </p>
      </div>
    </div>
  );
}
