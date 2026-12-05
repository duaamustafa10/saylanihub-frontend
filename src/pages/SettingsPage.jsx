import { Upload } from 'lucide-react';
import React, { useState } from 'react';
import UserAvatar from '../components/UserAvatar';
import { useAuth } from '../context/AuthContext';
import { useGsapReveal } from '../hooks/useGsapReveal';
import { authApi } from '../services/api';

export default function SettingsPage() {
  const { user, updateUser } = useAuth();
  const [tab, setTab] = useState('Account');
  const containerRef = useGsapReveal('.gsap-set', [tab]);

  const [profile, setProfile] = useState({
    name: user?.name || '',
    username: user?.username || '',
    phone: user?.phone || '',
    department: user?.department || '',
  });
  const [passwords, setPasswords] = useState({
    oldPassword: '',
    newPassword: '',
    retypePassword: '',
  });

  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setStatusMsg({ type: '', text: '' });
    setSaving(true);
    try {
      const { data } = await authApi.updateProfile(profile);
      updateUser(data.user);
      setStatusMsg({ type: 'success', text: 'Profile updated successfully.' });
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: err.response?.data?.message || 'Unable to update profile.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatusMsg({ type: '', text: '' });
    setUploadingAvatar(true);
    try {
      const fd = new FormData();
      fd.append('avatar', file);
      const { data } = await authApi.updateAvatar(fd);
      updateUser(data.user);
      setStatusMsg({ type: 'success', text: 'Profile picture updated.' });
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: err.response?.data?.message || 'Unable to upload avatar.',
      });
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handlePasswordSave = async (e) => {
    e.preventDefault();
    setStatusMsg({ type: '', text: '' });
    if (passwords.newPassword !== passwords.retypePassword) {
      setStatusMsg({ type: 'error', text: 'New password and retype password do not match.' });
      return;
    }
    setSaving(true);
    try {
      await authApi.updatePassword({
        oldPassword: passwords.oldPassword,
        newPassword: passwords.newPassword,
      });
      setPasswords({ oldPassword: '', newPassword: '', retypePassword: '' });
      setStatusMsg({ type: 'success', text: 'Password updated successfully.' });
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: err.response?.data?.message || 'Unable to update password.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div ref={containerRef} className="space-y-6">
      <div>
        <h2 className="text-[20px] font-bold text-[#191919]">Settings</h2>
        <p className="text-sm text-[#878787]">Manage your campus profile details and account security.</p>
      </div>

      {/* Matches Figma 111 & 112 Settings Layout */}
      <section className="gsap-set bg-white rounded-xl border border-[#ECEEEF] p-6 sm:p-8">
        <div className="flex items-center gap-8 border-b border-[#F3F3F3] mb-8">
          {['Account', 'Security'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setTab(t);
                setStatusMsg({ type: '', text: '' });
              }}
              className={`pb-3 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
                tab === t
                  ? 'border-[#299D91] text-[#299D91]'
                  : 'border-transparent text-[#878787] hover:text-[#191919]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {statusMsg.text && (
          <div
            className={`mb-6 p-3.5 rounded-lg text-xs font-medium ${
              statusMsg.type === 'error'
                ? 'bg-[#FEE2E2] text-[#DC2626]'
                : 'bg-[#E8F5F3] text-[#191919]'
            }`}
          >
            {statusMsg.text}
          </div>
        )}

        {tab === 'Account' ? (
          <form onSubmit={handleProfileSave} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 space-y-5">
              <div>
                <label className="block text-xs font-semibold text-[#191919] mb-1.5">
                  Full name
                </label>
                <input
                  type="text"
                  required
                  value={profile.name}
                  onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
                  className="w-full h-11 px-3.5 rounded-lg border border-[#ECEEEF] text-sm text-[#191919] focus:outline-none focus:border-[#299D91]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#191919] mb-1.5">
                  Email
                </label>
                <input
                  type="email"
                  disabled
                  value={user?.email || ''}
                  className="w-full h-11 px-3.5 rounded-lg border border-[#ECEEEF] bg-[#FAFAFB] text-sm text-[#878787]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#191919] mb-1.5">
                  Username
                </label>
                <input
                  type="text"
                  value={profile.username}
                  onChange={(e) => setProfile((p) => ({ ...p, username: e.target.value }))}
                  className="w-full h-11 px-3.5 rounded-lg border border-[#ECEEEF] text-sm text-[#191919] focus:outline-none focus:border-[#299D91]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#191919] mb-1.5">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    value={profile.phone}
                    onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
                    placeholder="+92 300 0000000"
                    className="w-full h-11 px-3.5 rounded-lg border border-[#ECEEEF] text-sm text-[#191919] focus:outline-none focus:border-[#299D91]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#191919] mb-1.5">
                    Program / Department
                  </label>
                  <input
                    type="text"
                    value={profile.department}
                    onChange={(e) => setProfile((p) => ({ ...p, department: e.target.value }))}
                    className="w-full h-11 px-3.5 rounded-lg border border-[#ECEEEF] text-sm text-[#191919] focus:outline-none focus:border-[#299D91]"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 h-10 rounded-lg bg-[#299D91] hover:bg-[#22847A] text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Updating...' : 'Update Profile'}
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col items-start lg:items-center justify-start pt-2">
              <p className="text-xs font-semibold text-[#191919] mb-3">Your Profile Picture</p>
              <label className="w-44 h-44 rounded-xl border border-dashed border-[#D0D5DD] hover:border-[#299D91] bg-[#FAFAFB] flex flex-col items-center justify-center gap-3 p-4 text-center cursor-pointer transition-colors">
                <UserAvatar user={user} size="xl" />
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#525256]">
                  <Upload className="w-3.5 h-3.5 text-[#299D91]" />
                  {uploadingAvatar ? 'Uploading...' : 'Upload your photo'}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={handleAvatarUpload}
                />
              </label>
            </div>
          </form>
        ) : (
          <form onSubmit={handlePasswordSave} className="max-w-md space-y-5">
            <div>
              <label className="block text-xs font-semibold text-[#191919] mb-1.5">
                Old Password
              </label>
              <input
                type="password"
                required
                value={passwords.oldPassword}
                onChange={(e) => setPasswords((p) => ({ ...p, oldPassword: e.target.value }))}
                placeholder="••••••••••••"
                className="w-full h-11 px-3.5 rounded-lg border border-[#ECEEEF] text-sm focus:outline-none focus:border-[#299D91]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#191919] mb-1.5">
                New Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={passwords.newPassword}
                onChange={(e) => setPasswords((p) => ({ ...p, newPassword: e.target.value }))}
                placeholder="Minimum 6 characters"
                className="w-full h-11 px-3.5 rounded-lg border border-[#ECEEEF] text-sm focus:outline-none focus:border-[#299D91]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#191919] mb-1.5">
                Retype Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={passwords.retypePassword}
                onChange={(e) => setPasswords((p) => ({ ...p, retypePassword: e.target.value }))}
                placeholder="Confirm new password"
                className="w-full h-11 px-3.5 rounded-lg border border-[#ECEEEF] text-sm focus:outline-none focus:border-[#299D91]"
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={saving}
                className="px-6 h-10 rounded-lg bg-[#299D91] hover:bg-[#22847A] text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
