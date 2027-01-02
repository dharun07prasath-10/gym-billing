import React, { useEffect, useState } from 'react';
import { BattleLogo } from './BattleLogo';

export const SplashScreen = ({ onFinish }) => {
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const fadeTimer = setTimeout(() => setFading(true), 2200);
    const doneTimer = setTimeout(() => onFinish(), 2600);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(doneTimer);
    };
  }, [onFinish]);

  return (
    <div
      className={`fixed inset-0 z-[100] bg-[#0a0a0a] flex flex-col items-center justify-center px-6 text-center transition-opacity duration-500 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="mb-6 animate-pulse">
        <BattleLogo size={84} />
      </div>
      <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white">
        BATTLE <span className="text-red-600">FITNESS</span>
      </h1>
      <p className="mt-3 text-xs sm:text-sm font-bold tracking-widest uppercase text-red-500">
        TRAIN HARD. STAY STRONG. MANAGE SMARTER.
      </p>
      <p className="mt-2 text-xs text-gray-400">
        AI-Powered Gym Management &amp; Member Portal
      </p>
    </div>
  );
};
