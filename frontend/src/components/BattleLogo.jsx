import React from 'react';
import { useBranding } from '../contexts/BrandingContext';

export const BattleLogo = ({
  variant = 'default', // 'default', 'invoice', 'thermal', 'compact', 'sidebar'
  sizeOverride = null,
  showTagline = false,
  className = ''
}) => {
  const { branding, getFullAssetUrl } = useBranding();
  const customUrl = branding?.logo?.url;
  const configuredSize = sizeOverride || branding?.logo?.size || 44;

  const isPrintVariant = variant === 'invoice' || variant === 'thermal';
  const logoSrc = customUrl ? getFullAssetUrl(customUrl) : null;

  if (logoSrc) {
    return (
      <div className={`flex items-center gap-3 ${className}`}>
        <img
          src={logoSrc}
          alt="BATTLE FITNESS Official Logo"
          style={{ height: `${configuredSize}px`, width: 'auto', maxHeight: '70px' }}
          className="object-contain"
        />
        {showTagline && (
          <div className="flex flex-col">
            <span className={`font-black tracking-wider ${isPrintVariant ? 'text-black' : 'text-white'}`}>
              BATTLE FITNESS
            </span>
            <span className={`text-[10px] tracking-widest uppercase font-semibold ${isPrintVariant ? 'text-gray-600' : 'text-red-500'}`}>
              Kilvelur, Tamil Nadu
            </span>
          </div>
        )}
      </div>
    );
  }

  // Placeholder when no custom logo is uploaded yet
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      {/* Gym Shield Badge */}
      <div
        className={`flex items-center justify-center rounded-lg font-black tracking-tighter ${
          isPrintVariant
            ? 'bg-black text-white border border-black'
            : 'bg-gradient-to-br from-red-600 to-red-900 text-white shadow-md shadow-red-900/40 border border-red-500/30'
        }`}
        style={{
          width: `${Math.max(32, configuredSize * 0.85)}px`,
          height: `${Math.max(32, configuredSize * 0.85)}px`,
          fontSize: `${Math.max(14, configuredSize * 0.42)}px`
        }}
      >
        BF
      </div>

      <div className="flex flex-col leading-none">
        <div className="flex items-center gap-1">
          <span
            className={`font-black tracking-tight ${
              isPrintVariant ? 'text-black font-serif' : 'text-white'
            }`}
            style={{ fontSize: `${Math.max(16, configuredSize * 0.46)}px` }}
          >
            BATTLE
          </span>
          <span
            className={`font-black tracking-tight ${
              isPrintVariant ? 'text-gray-800' : 'text-red-600'
            }`}
            style={{ fontSize: `${Math.max(16, configuredSize * 0.46)}px` }}
          >
            FITNESS
          </span>
        </div>
        {(showTagline || variant === 'sidebar' || variant === 'default') && (
          <span
            className={`text-[9px] tracking-widest font-semibold uppercase mt-0.5 ${
              isPrintVariant ? 'text-gray-600' : 'text-gray-400'
            }`}
          >
            Kilvelur, Tamil Nadu
          </span>
        )}
      </div>
    </div>
  );
};

