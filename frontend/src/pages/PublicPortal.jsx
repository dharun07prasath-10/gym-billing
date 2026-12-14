import React from 'react';
import { Link } from 'react-router-dom';
import { BattleLogo } from '../components/BattleLogo';
import {
  Dumbbell,
  Shield,
  Zap,
  ArrowRight,
  CheckCircle,
  MapPin,
  Calendar,
  Users,
  Award
} from 'lucide-react';

export const PublicPortal = () => {
  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col justify-between selection:bg-red-600 selection:text-white">
      {/* Public Header (Location #1) */}
      <header className="px-6 lg:px-12 py-5 flex items-center justify-between border-b border-[#222222] bg-[#0d0d0d]/80 backdrop-blur-md sticky top-0 z-40">
        <BattleLogo variant="default" sizeOverride={44} showTagline={true} />
        <div className="flex items-center gap-3">
          <Link
            to="/login"
            className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs sm:text-sm shadow-lg shadow-red-900/40 transition flex items-center gap-2"
          >
            <span>Staff / Admin Login</span>
            <ArrowRight size={16} />
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="px-6 lg:px-12 py-16 sm:py-24 max-w-6xl mx-auto text-center flex flex-col items-center">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-red-950/80 border border-red-800/80 text-red-400 text-xs font-bold uppercase tracking-wider mb-6">
          <MapPin size={14} />
          <span>Kilvelur, Tamil Nadu • Premier Strength Center</span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-white max-w-4xl leading-tight">
          TRANSFORM YOUR BODY. <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-500 via-red-600 to-red-400">
            UNLEASH THE WARRIOR.
          </span>
        </h1>

        <p className="text-gray-400 text-sm sm:text-base max-w-2xl mt-5 leading-relaxed">
          Welcome to <strong className="text-white">BATTLE FITNESS</strong> in Kilvelur, Tamil Nadu. Complete AI-powered gym membership management, state-of-the-art strength equipment, certified personal coaches, and instant billing automation.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4 mt-8">
          <Link
            to="/login"
            className="px-8 py-3.5 rounded-xl bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white font-bold text-sm shadow-xl shadow-red-950/60 transition flex items-center gap-2"
          >
            <span>Access Gym Portal</span>
            <ArrowRight size={18} />
          </Link>
        </div>

        {/* Feature Highlights Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mt-16 w-full text-left">
          <div className="p-6 rounded-2xl bg-[#121212] border border-[#222222] hover:border-red-600/40 transition">
            <div className="w-12 h-12 rounded-xl bg-red-600/20 text-red-500 flex items-center justify-center mb-4 border border-red-500/30">
              <Dumbbell size={24} />
            </div>
            <h3 className="text-base font-bold text-white mb-1">State-of-the-Art Equipment</h3>
            <p className="text-xs text-gray-400 leading-relaxed">
              Heavy-duty imported strength rigs, Olympic barbells, calibrated plates, and advanced cardio systems.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-[#121212] border border-[#222222] hover:border-red-600/40 transition">
            <div className="w-12 h-12 rounded-xl bg-red-600/20 text-red-500 flex items-center justify-center mb-4 border border-red-500/30">
              <Users size={24} />
            </div>
            <h3 className="text-base font-bold text-white mb-1">Certified Coaches</h3>
            <p className="text-xs text-gray-400 leading-relaxed">
              Dynamic certified training staff offering customized bodybuilding, strength, and fat-loss guidance.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-[#121212] border border-[#222222] hover:border-red-600/40 transition">
            <div className="w-12 h-12 rounded-xl bg-red-600/20 text-red-500 flex items-center justify-center mb-4 border border-red-500/30">
              <Zap size={24} />
            </div>
            <h3 className="text-base font-bold text-white mb-1">BATTLE AI Automation</h3>
            <p className="text-xs text-gray-400 leading-relaxed">
              Instant automated billing, WhatsApp digital receipts, OCR invoice extraction, and 24/7 AI assistance.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="px-6 lg:px-12 py-6 border-t border-[#222222] bg-[#0c0c0c] text-center text-xs text-gray-500 flex flex-col sm:flex-row items-center justify-between gap-3">
        <p>© 2026 BATTLE FITNESS • Kilvelur, Tamil Nadu, India. All rights reserved.</p>
        <div className="flex items-center gap-4 text-gray-400">
          <span>Gym Owner: ManiMaran</span>
          <span>•</span>
          <span>System Admin: Dharunprasath</span>
        </div>
      </footer>
    </div>
  );
};

