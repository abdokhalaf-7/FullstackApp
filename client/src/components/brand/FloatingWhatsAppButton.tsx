import { useLocation } from 'react-router-dom';
import { useSiteSettings } from '../../context/useSiteSettings';

export function FloatingWhatsAppButton() {
  const { settings } = useSiteSettings();
  const location = useLocation();

  // Hide gracefully if admin has not configured a WhatsApp number, or inside Admin CMS
  if (!settings.isWhatsappConfigured || !settings.whatsappUrl) {
    return null;
  }
  if (location.pathname.startsWith('/admin')) {
    return null;
  }

  return (
    <a
      href={settings.whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="تواصل معنا عبر واتساب"
      title={`تواصل عبر واتساب (${settings.whatsappNumber})`}
      className="fixed bottom-20 md:bottom-6 left-4 sm:left-6 z-40 inline-flex items-center gap-2 rounded-full border border-[#25D366]/50 bg-[#191B1F]/95 px-3.5 py-2.5 text-[13px] font-bold text-[#F5F4EE] shadow-[0_10px_30px_rgba(0,0,0,0.45)] backdrop-blur-md transition-transform duration-150 hover:scale-105 hover:border-[#25D366] focus-visible:outline-none"
    >
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#25D366] text-[#111317]">
        <svg
          viewBox="0 0 24 24"
          className="h-4 w-4 fill-current"
          aria-hidden="true"
        >
          <path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.47 0 .1 5.37.1 11.96c0 2.11.55 4.17 1.6 5.98L0 24l6.23-1.63a11.92 11.92 0 0 0 5.83 1.5h.01c6.59 0 11.96-5.37 11.96-11.96 0-3.19-1.24-6.19-3.51-8.43Zm-8.46 18.37h-.01a9.9 9.9 0 0 1-5.05-1.38l-.36-.21-3.7.97.99-3.6-.24-.37a9.9 9.9 0 0 1-1.52-5.3c0-5.47 4.45-9.92 9.93-9.92 2.65 0 5.14 1.03 7.01 2.91a9.86 9.86 0 0 1 2.9 7.01c0 5.48-4.46 9.93-9.95 9.93Zm5.44-7.43c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.08-.8.37-.27.3-1.05 1.02-1.05 2.5s1.07 2.9 1.22 3.1c.15.2 2.11 3.22 5.11 4.52.71.31 1.27.49 1.7.63.72.23 1.37.2 1.88.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.42-.07-.12-.27-.2-.57-.35Z" />
        </svg>
      </span>
      <span className="hidden sm:inline">واتساب TELVA</span>
    </a>
  );
}
