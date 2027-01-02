import React, { useState, useEffect } from 'react';
import { api, getApiUrl } from '../services/api';
import { useBranding } from '../contexts/BrandingContext';
import { BattleLogo } from '../components/BattleLogo';
import {
  Upload,
  Image as ImageIcon,
  Trash2,
  Sliders,
  CheckCircle,
  AlertCircle,
  Eye,
  RefreshCw,
  Palette
} from 'lucide-react';

export const Settings = () => {
  const { branding, refreshBranding, getFullAssetUrl } = useBranding();
  const [logoFile, setLogoFile] = useState(null);
  const [logoSize, setLogoSize] = useState(branding?.logo?.size || 48);
  const [logoUrlInput, setLogoUrlInput] = useState(branding?.logo?.url || '');
  const [logoLoading, setLogoLoading] = useState(false);

  // Notification Number Settings
  const [notificationNumber, setNotificationNumber] = useState('');
  const [providerConfigured, setProviderConfigured] = useState(false);
  const [notifLoading, setNotifLoading] = useState(false);

  useEffect(() => {
    api.get('/api/settings/notification-number')
      .then((res) => {
        setNotificationNumber(res.notification_number || '');
        setProviderConfigured(Boolean(res.provider_configured));
      })
      .catch(() => {});
  }, []);

  // Website background
  const [webBgFile, setWebBgFile] = useState(null);
  const [webBgUrlInput, setWebBgUrlInput] = useState(branding?.website_background?.url || '');
  const [webPosition, setWebPosition] = useState(branding?.website_background?.position || 'center center');
  const [webOpacity, setWebOpacity] = useState(branding?.website_background?.overlay_opacity ?? 0.75);
  const [webLoading, setWebLoading] = useState(false);

  // Billing background
  const [billBgFile, setBillBgFile] = useState(null);
  const [billBgUrlInput, setBillBgUrlInput] = useState(branding?.billing_background?.url || '');
  const [billLoading, setBillLoading] = useState(false);

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleUploadLogo = async (e) => {
    e.preventDefault();
    setLogoLoading(true);
    setMessage('');
    setError('');
    try {
      if (logoFile) {
        const formData = new FormData();
        formData.append('file', logoFile);
        formData.append('size', logoSize);
        await api.post('/api/settings/branding/logo/upload', formData);
      } else if (logoUrlInput) {
        await api.post('/api/settings/branding/logo', {
          logo_url: logoUrlInput,
          size: parseInt(logoSize)
        });
      }
      await refreshBranding();
      setMessage('Official BATTLE FITNESS logo updated! All 18 application locations refreshed automatically.');
      setLogoFile(null);
    } catch (err) {
      setError(err.message || 'Failed to update logo.');
    } finally {
      setLogoLoading(false);
    }
  };

  const handleRemoveLogo = async () => {
    if (!window.confirm('Remove official logo and revert to BATTLE FITNESS text placeholder?')) return;
    try {
      await api.delete('/api/settings/branding/logo');
      await refreshBranding();
      setMessage('Logo removed. Reverted to clean BATTLE FITNESS gym badge placeholder.');
    } catch (err) {
      setError(err.message || 'Failed to remove logo.');
    }
  };

  const handleSaveWebBackground = async (e) => {
    e.preventDefault();
    setWebLoading(true);
    setMessage('');
    setError('');
    try {
      if (webBgFile) {
        const formData = new FormData();
        formData.append('target_screen', 'website');
        formData.append('file', webBgFile);
        formData.append('position', webPosition);
        formData.append('overlay_opacity', webOpacity);
        await api.post('/api/settings/branding/background/upload', formData);
      } else if (webBgUrlInput) {
        await api.post('/api/settings/branding/background', {
          target_screen: 'website',
          image_url: webBgUrlInput,
          position: webPosition,
          overlay_opacity: parseFloat(webOpacity)
        });
      }
      await refreshBranding();
      setMessage('Main website background image updated.');
      setWebBgFile(null);
    } catch (err) {
      setError(err.message || 'Failed to save website background.');
    } finally {
      setWebLoading(false);
    }
  };

  const handleRemoveWebBg = async () => {
    try {
      await api.delete('/api/settings/branding/background/website');
      await refreshBranding();
      setMessage('Website background image removed.');
    } catch (err) {
      setError(err.message || 'Failed to remove background.');
    }
  };

  const handleSaveBillBackground = async (e) => {
    e.preventDefault();
    setBillLoading(true);
    setMessage('');
    setError('');
    try {
      if (billBgFile) {
        const formData = new FormData();
        formData.append('target_screen', 'billing');
        formData.append('file', billBgFile);
        formData.append('position', 'center center');
        formData.append('overlay_opacity', 0.85);
        await api.post('/api/settings/branding/background/upload', formData);
      } else if (billBgUrlInput) {
        await api.post('/api/settings/branding/background', {
          target_screen: 'billing',
          image_url: billBgUrlInput,
          position: 'center center',
          overlay_opacity: 0.85
        });
      }
      await refreshBranding();
      setMessage('Billing background image updated.');
      setBillBgFile(null);
    } catch (err) {
      setError(err.message || 'Failed to save billing background.');
    } finally {
      setBillLoading(false);
    }
  };

  const handleRemoveBillBg = async () => {
    try {
      await api.delete('/api/settings/branding/background/billing');
      await refreshBranding();
      setMessage('Billing background image removed.');
    } catch (err) {
      setError(err.message || 'Failed to remove billing background.');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header with Official Logo (Location #17) */}
      <div className="flex items-center gap-3 pb-4 border-b border-[#222222]">
        <BattleLogo variant="default" sizeOverride={42} showTagline={false} />
        <span className="text-gray-600 text-2xl hidden sm:inline">|</span>
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-white">Central Brand & Visual Settings</h1>
          <p className="text-xs text-gray-400">Manage Official BATTLE FITNESS Logo & Independent Backgrounds</p>
        </div>
      </div>

      {message && (
        <div className="p-4 rounded-xl bg-green-950/40 border border-green-600/40 text-green-300 text-xs sm:text-sm flex items-center gap-2">
          <CheckCircle size={18} />
          <span>{message}</span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-red-950/40 border border-red-600/40 text-red-300 text-xs sm:text-sm flex items-center gap-2">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* SECTION 1: CENTRALIZED LOGO MANAGEMENT */}
      <div className="bg-[#121212] border border-[#222222] rounded-2xl p-6 shadow-xl">
        <div className="flex items-start justify-between pb-4 border-b border-[#262626] mb-5">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Palette size={18} className="text-red-500" />
              <span>Official BATTLE FITNESS Logo — Apply Everywhere</span>
            </h2>
            <p className="text-xs text-gray-400 mt-1">
              One centralized setting. When you upload or replace your official logo, all 18 application locations (Navigation, Login, Dashboard, Invoices, Printouts, Receipts, WhatsApp) update automatically.
            </p>
          </div>
          {branding?.logo?.has_custom_logo && (
            <button
              onClick={handleRemoveLogo}
              className="p-2 rounded-xl bg-red-600/10 hover:bg-red-600/20 text-red-400 border border-red-600/20 text-xs flex items-center gap-1.5 transition"
              title="Remove Custom Logo"
            >
              <Trash2 size={14} />
              <span>Remove</span>
            </button>
          )}
        </div>

        {/* Live Logo Preview Box */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
          <div className="p-5 rounded-xl bg-[#0a0a0a] border border-[#262626] flex flex-col items-center justify-center text-center">
            <span className="text-[10px] uppercase font-bold text-gray-500 mb-3">Dark UI Display Preview</span>
            <BattleLogo variant="default" sizeOverride={logoSize} showTagline={true} />
          </div>

          <div className="p-5 rounded-xl bg-white border border-gray-300 flex flex-col items-center justify-center text-center">
            <span className="text-[10px] uppercase font-bold text-gray-500 mb-3">Printed Invoice / Receipt Preview</span>
            <BattleLogo variant="invoice" sizeOverride={logoSize} showTagline={true} />
          </div>
        </div>

        {/* Upload Form */}
        <form onSubmit={handleUploadLogo} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">
                Upload Logo File (PNG, SVG, JPG, WEBP)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setLogoFile(e.target.files[0])}
                className="w-full text-xs text-gray-400 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-red-600 file:text-white hover:file:bg-red-700 bg-[#1a1a1a] p-2 rounded-xl border border-[#2e2e2e]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">
                Or Logo Image URL / Drive Link
              </label>
              <input
                type="url"
                value={logoUrlInput}
                onChange={(e) => setLogoUrlInput(e.target.value)}
                placeholder="https://.../logo.png"
                className="w-full bg-[#1c1c1c] border border-[#333333] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              Logo Height Size: <span className="text-red-400 font-bold">{logoSize}px</span>
            </label>
            <input
              type="range"
              min="28"
              max="72"
              value={logoSize}
              onChange={(e) => setLogoSize(parseInt(e.target.value))}
              className="w-full accent-red-600"
            />
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={logoLoading}
              className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-lg shadow-red-900/30 disabled:opacity-50"
            >
              {logoLoading ? 'Saving Logo...' : 'Apply Logo Everywhere'}
            </button>
          </div>
        </form>
      </div>

      {/* SECTION 2: WEBSITE BACKGROUND IMAGE */}
      <div className="bg-[#121212] border border-[#222222] rounded-2xl p-6 shadow-xl">
        <div className="flex items-start justify-between pb-4 border-b border-[#262626] mb-5">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <ImageIcon size={18} className="text-red-500" />
              <span>Main Website Background Image</span>
            </h2>
            <p className="text-xs text-gray-400 mt-1">
              Upload custom gym backdrop with position adjustment and opacity control.
            </p>
          </div>
          {branding?.website_background?.is_active && (
            <button
              onClick={handleRemoveWebBg}
              className="p-2 rounded-xl bg-red-600/10 hover:bg-red-600/20 text-red-400 border border-red-600/20 text-xs flex items-center gap-1.5 transition"
            >
              <Trash2 size={14} />
              <span>Remove</span>
            </button>
          )}
        </div>

        <form onSubmit={handleSaveWebBackground} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">Upload File</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setWebBgFile(e.target.files[0])}
                className="w-full text-xs text-gray-400 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-red-600 file:text-white hover:file:bg-red-700 bg-[#1a1a1a] p-2 rounded-xl border border-[#2e2e2e]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">Image URL / Drive Link</label>
              <input
                type="url"
                value={webBgUrlInput}
                onChange={(e) => setWebBgUrlInput(e.target.value)}
                placeholder="https://.../gym-bg.jpg"
                className="w-full bg-[#1c1c1c] border border-[#333333] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">Position</label>
              <select
                value={webPosition}
                onChange={(e) => setWebPosition(e.target.value)}
                className="w-full bg-[#1c1c1c] border border-[#333333] rounded-xl px-3 py-2 text-xs text-white"
              >
                <option value="center center">Center Center</option>
                <option value="top center">Top Center</option>
                <option value="bottom center">Bottom Center</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">
                Overlay Opacity: <span className="text-red-400 font-bold">{Math.round(webOpacity * 100)}%</span>
              </label>
              <input
                type="range"
                min="0.3"
                max="0.95"
                step="0.05"
                value={webOpacity}
                onChange={(e) => setWebOpacity(parseFloat(e.target.value))}
                className="w-full accent-red-600"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={webLoading}
              className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-lg shadow-red-900/30 disabled:opacity-50"
            >
              {webLoading ? 'Saving...' : 'Save Website Background'}
            </button>
          </div>
        </form>
      </div>

      {/* SECTION 3: BILLING BACKGROUND IMAGE */}
      <div className="bg-[#121212] border border-[#222222] rounded-2xl p-6 shadow-xl">
        <div className="flex items-start justify-between pb-4 border-b border-[#262626] mb-5">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Sliders size={18} className="text-red-500" />
              <span>Billing Background Image (Independent Setting)</span>
            </h2>
            <p className="text-xs text-gray-400 mt-1">
              Separate background for digital billing and invoice interface. Printed invoices will always remain clean white and professional.
            </p>
          </div>
          {branding?.billing_background?.is_active && (
            <button
              onClick={handleRemoveBillBg}
              className="p-2 rounded-xl bg-red-600/10 hover:bg-red-600/20 text-red-400 border border-red-600/20 text-xs flex items-center gap-1.5 transition"
            >
              <Trash2 size={14} />
              <span>Remove</span>
            </button>
          )}
        </div>

        <form onSubmit={handleSaveBillBackground} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">Upload Billing Backdrop</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setBillBgFile(e.target.files[0])}
                className="w-full text-xs text-gray-400 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-red-600 file:text-white hover:file:bg-red-700 bg-[#1a1a1a] p-2 rounded-xl border border-[#2e2e2e]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">Image URL / Drive Link</label>
              <input
                type="url"
                value={billBgUrlInput}
                onChange={(e) => setBillBgUrlInput(e.target.value)}
                placeholder="https://.../billing-bg.jpg"
                className="w-full bg-[#1c1c1c] border border-[#333333] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={billLoading}
              className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-lg shadow-red-900/30 disabled:opacity-50"
            >
              {billLoading ? 'Saving...' : 'Save Billing Background'}
            </button>
          </div>
        </form>
      </div>

      {/* Notification Number Settings */}
      <div className="bg-[#121212] border border-[#222222] rounded-2xl p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#262626]">
          <div>
            <h2 className="text-base font-bold text-white">Notification Number Settings</h2>
            <p className="text-xs text-gray-400">Configure sender/contact number for 2-day membership expiry reminders</p>
          </div>
          <span className={`px-2.5 py-1 rounded text-[11px] font-bold ${providerConfigured ? 'bg-green-950 text-green-400 border border-green-800' : 'bg-yellow-950 text-yellow-400 border border-yellow-800'}`}>
            {providerConfigured ? 'WhatsApp Cloud API Configured' : 'API Credentials Not Configured'}
          </span>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              setNotifLoading(true);
              setError('');
              setSuccess('');
              await api.put('/api/settings/notification-number', { notification_number: notificationNumber });
              setSuccess('Notification number saved!');
            } catch (err) {
              setError(err.message || 'Failed to save notification number');
            } finally {
              setNotifLoading(false);
            }
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">Notification Sender / Contact Number</label>
            <input
              type="text"
              required
              value={notificationNumber}
              onChange={(e) => setNotificationNumber(e.target.value)}
              placeholder="+91 9876543210"
              className="w-full bg-[#1c1c1c] border border-[#333333] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={notifLoading}
              className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-lg shadow-red-900/30 disabled:opacity-50"
            >
              {notifLoading ? 'Saving...' : 'Save Notification Number'}
            </button>
          </div>
        </form>
      </div>

      {/* About Section */}
      <div className="bg-[#121212] border border-[#222222] rounded-2xl p-6 shadow-xl space-y-3">
        <h2 className="text-base font-bold text-white pb-3 border-b border-[#262626]">About</h2>
        <div className="space-y-2 text-xs">
          <p className="text-base font-black text-white">
            BATTLE <span className="text-red-600">FITNESS</span>
          </p>
          <p className="text-gray-400">AI-Powered Gym Management System</p>
          <div className="pt-2 space-y-1 text-gray-300">
            <p><span className="font-bold text-white">Created by:</span> Dharunprasath S</p>
            <p><span className="font-bold text-white">Owned by:</span> Manimaran</p>
            <p><span className="font-bold text-white">Brand:</span> SD Provides</p>
          </div>
        </div>
      </div>
    </div>
  );
};

