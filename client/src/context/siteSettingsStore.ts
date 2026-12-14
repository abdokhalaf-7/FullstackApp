import { createContext } from 'react';

export interface PublicContactSettings {
  brandName: string;
  contactPhone: string;
  whatsappNumber: string;
  whatsappUrl: string | null;
  isWhatsappConfigured: boolean;
  contactEmail: string;
  whatsappDefaultMessage: string;
  socialLinks: {
    github?: string;
    youtube?: string;
    linkedin?: string;
  };
}

export interface SiteSettingsContextValue {
  settings: PublicContactSettings;
  isLoading: boolean;
  refreshSettings: () => Promise<void>;
}

export const DEFAULT_SITE_SETTINGS: PublicContactSettings = {
  brandName: 'TELVA',
  contactPhone: '',
  whatsappNumber: '',
  whatsappUrl: null,
  isWhatsappConfigured: false,
  contactEmail: '',
  whatsappDefaultMessage: '',
  socialLinks: {},
};

export const SiteSettingsContext =
  createContext<SiteSettingsContextValue | null>(null);
