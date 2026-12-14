import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { BattleLogo } from '../components/BattleLogo';
import { Lock, User, AlertCircle, ArrowRight, ShieldCheck } from 'lucide-react';

export const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(username.trim(), password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Invalid username or password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex flex-col justify-center items-center p-4 relative overflow-hidden">
      {/* Background glow effects */}
      <div className="absolute top-1/4 -left-20 w-80 h-80 bg-red-600/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-1/4 -right-20 w-80 h-80 bg-red-900/15 rounded-full blur-[140px] pointer-events-none"></div>

      <div className="w-full max-w-md z-10">
        {/* Brand Logo Header (Location #2) */}
        <div className="flex flex-col items-center text-center mb-8">
          <BattleLogo variant="default" sizeOverride={52} showTagline={true} className="justify-center mb-3" />
          <h1 className="text-xl font-black tracking-tight text-white mt-1">Gym Portal Login</h1>
          <p className="text-xs text-gray-400 mt-1">Authorized Owner, System Admin & Coach Access</p>
        </div>

        {/* Login Card */}
        <div className="bg-[#121212]/90 backdrop-blur-xl border border-[#262626] rounded-2xl p-6 sm:p-8 shadow-2xl shadow-black/80">
          {error && (
            <div className="mb-5 p-3 rounded-xl bg-red-950/50 border border-red-600/40 text-red-300 text-xs flex items-center gap-2">
              <AlertCircle size={16} className="shrink-0 text-red-400" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1.5 uppercase tracking-wider">
                Username
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-500">
                  <User size={18} />
                </div>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. battle.owner or battle.creator"
                  className="w-full bg-[#181818] border border-[#2e2e2e] rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500 transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1.5 uppercase tracking-wider">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-500">
                  <Lock size={18} />
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full bg-[#181818] border border-[#2e2e2e] rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500 transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full mt-2 py-3.5 px-4 rounded-xl bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white font-bold text-sm tracking-wide transition shadow-lg shadow-red-900/40 flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <span>{submitting ? 'Authenticating...' : 'Sign In to Portal'}</span>
              <ArrowRight size={18} />
            </button>
          </form>

          {/* Security Notice */}
          <div className="mt-6 pt-5 border-t border-[#222222] flex items-center justify-center gap-2 text-gray-400 text-[11px]">
            <ShieldCheck size={14} className="text-red-500" />
            <span>Secure 256-bit encrypted administrative session</span>
          </div>
        </div>

        {/* Footer info */}
        <p className="text-center text-[11px] text-gray-500 mt-6">
          BATTLE FITNESS • Kilvelur, Tamil Nadu, India • BATTLE AI GYM AGENT
        </p>
      </div>
    </div>
  );
};

