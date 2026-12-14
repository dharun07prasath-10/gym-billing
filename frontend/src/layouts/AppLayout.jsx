import React, { useState } from 'react';
import { Outlet, Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useBranding } from '../contexts/BrandingContext';
import { Navbar } from '../components/Navbar';
import { Lock, AlertCircle } from 'lucide-react';

export const AppLayout = () => {
  const { user, loading, changePassword } = useAuth();
  const { branding, getFullAssetUrl } = useBranding();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState('');
  const [pwLoading, setPwLoading] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-red-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPwError('');
    setPwSuccess('');

    if (newPassword.length < 6) {
      setPwError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('New passwords do not match.');
      return;
    }

    try {
      setPwLoading(true);
      await changePassword(currentPassword, newPassword);
      setPwSuccess('Password updated successfully!');
      setTimeout(() => {
        setPwSuccess('');
      }, 1500);
    } catch (err) {
      setPwError(err.message || 'Failed to update password.');
    } finally {
      setPwLoading(false);
    }
  };

  const bgConfig = branding?.website_background;
  const hasBg = bgConfig?.is_active && bgConfig?.url;
  const bgUrl = hasBg ? getFullAssetUrl(bgConfig.url) : null;
  const overlayOpacity = bgConfig?.overlay_opacity ?? 0.75;
  const bgPosition = bgConfig?.position || 'center center';

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col relative selection:bg-red-600 selection:text-white">
      {/* Dynamic Website Background Image with Opacity & Position */}
      {hasBg && (
        <div
          className="fixed inset-0 pointer-events-none z-0"
          style={{
            backgroundImage: `url("${bgUrl}")`,
            backgroundPosition: bgPosition,
            backgroundSize: 'cover',
            backgroundRepeat: 'no-repeat',
            opacity: 1 - overlayOpacity
          }}
        />
      )}

      {/* App Header & Navigation */}
      <Navbar />

      {/* Main Content Area */}
      <main className="flex-1 relative z-10 px-4 lg:px-8 py-6 max-w-7xl mx-auto w-full">
        <Outlet />
      </main>

      {/* First-time mandatory password change modal */}
      {user?.must_change_password && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#121212] border border-red-600/40 rounded-2xl max-w-md w-full p-6 shadow-2xl shadow-red-950/50">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 bg-red-600/20 text-red-500 rounded-xl border border-red-600/30">
                <Lock size={24} />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Password Change Required</h3>
                <p className="text-xs text-gray-400">Please set a secure permanent password to continue.</p>
              </div>
            </div>

            {pwError && (
              <div className="p-3 mb-4 rounded-xl bg-red-950/40 border border-red-600/40 text-red-300 text-xs flex items-center gap-2">
                <AlertCircle size={16} />
                <span>{pwError}</span>
              </div>
            )}

            {pwSuccess && (
              <div className="p-3 mb-4 rounded-xl bg-green-950/40 border border-green-600/40 text-green-300 text-xs">
                {pwSuccess}
              </div>
            )}

            <form onSubmit={handlePasswordChange} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Current / Temporary Password</label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  className="w-full bg-[#1c1c1c] border border-[#333333] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-red-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">New Permanent Password</label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full bg-[#1c1c1c] border border-[#333333] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-red-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Confirm New Password</label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  className="w-full bg-[#1c1c1c] border border-[#333333] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-red-500"
                />
              </div>

              <button
                type="submit"
                disabled={pwLoading}
                className="w-full py-3 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold transition flex items-center justify-center gap-2 shadow-lg shadow-red-900/30 disabled:opacity-50"
              >
                {pwLoading ? 'Updating Password...' : 'Save & Continue'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

