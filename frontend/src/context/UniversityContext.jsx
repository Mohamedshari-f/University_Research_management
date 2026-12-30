import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const UniversityContext = createContext(null);

const BACKEND_ORIGIN = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/api\/?$/, '');

export const getAssetUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  return `${BACKEND_ORIGIN}${path.startsWith('/') ? '' : '/'}${path}`;
};

export const UniversityProvider = ({ children }) => {
  const [university, setUniversity] = useState({
    universityName: 'University Research & Graduate Studies',
    shortName: 'URTMS',
    logo: '',
    favicon: '',
    motto: 'Advancing Knowledge Through Rigorous Inquiry',
    description: '',
    email: '',
    phone: '',
    website: '',
    address: '',
    country: '',
    city: '',
    primaryColor: '#4f46e5',
    secondaryColor: '#0f172a',
    accentColor: '#10b981',
  });

  const applyBranding = (data) => {
    if (!data) return;
    const root = document.documentElement;
    if (data.primaryColor) root.style.setProperty('--brand-primary', data.primaryColor);
    if (data.secondaryColor) root.style.setProperty('--brand-secondary', data.secondaryColor);
    if (data.accentColor) root.style.setProperty('--brand-accent', data.accentColor);

    if (data.shortName || data.universityName) {
      document.title = `${data.shortName || data.universityName} — University Research & Thesis Management System`;
    }

    if (data.favicon) {
      let link = document.querySelector("link[rel~='icon']");
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = `${getAssetUrl(data.favicon)}?v=${Date.now()}`;
    }
  };

  const refreshUniversity = useCallback(async () => {
    try {
      const { data } = await api.get('/university');
      if (data?.data) {
        setUniversity(data.data);
        applyBranding(data.data);
      }
    } catch {
      // keep defaults if offline
    }
  }, []);

  useEffect(() => {
    refreshUniversity();
  }, [refreshUniversity]);

  return (
    <UniversityContext.Provider value={{ university, refreshUniversity, getAssetUrl }}>
      {children}
    </UniversityContext.Provider>
  );
};

export const useUniversity = () => {
  const ctx = useContext(UniversityContext);
  if (!ctx) throw new Error('useUniversity must be used within UniversityProvider');
  return ctx;
};
