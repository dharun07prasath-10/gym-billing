import React, { createContext, useContext, useState, useEffect } from 'react';
import { api, getApiUrl } from '../services/api';

const BrandingContext = createContext(null);

export const BrandingProvider = ({ children }) => {
  const [branding, setBranding] = useState({
    brand_name: 'BATTLE FITNESS',
    brand_tagline: 'AI-Powered Gym Management & Billing',
    location: 'Kilvelur, Tamil Nadu, India',
    logo: {
      url: '',
      size: 48,
      light_variant_url: '',
      dark_variant_url: '',
      has_custom_logo: false
    },
    website_background: {
      url: '',
      position: 'center center',
      overlay_opacity: 0.75,
      is_active: false
    },
    billing_background: {
      url: '',
      position: 'center center',
      overlay_opacity: 0.85,
      is_active: false
    }
  });

  const [loading, setLoading] = useState(true);

  const fetchBranding = async () => {
    try {
      const data = await api.get('/api/settings/branding');
      setBranding(data);
    } catch (err) {
      console.warn('Could not load server branding settings, using defaults.', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBranding();
  }, []);

  const refreshBranding = () => {
    return fetchBranding();
  };

  const getFullAssetUrl = (relativeUrl) => {
    if (!relativeUrl) return '';
    if (relativeUrl.startsWith('http://') || relativeUrl.startsWith('https://') || relativeUrl.startsWith('data:')) {
      return relativeUrl;
    }
    return getApiUrl(relativeUrl);
  };

  return (
    <BrandingContext.Provider value={{ branding, loading, refreshBranding, getFullAssetUrl }}>
      {children}
    </BrandingContext.Provider>
  );
};

export const useBranding = () => useContext(BrandingContext);

