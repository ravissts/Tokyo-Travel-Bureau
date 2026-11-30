import { MessageCircle } from "lucide-react";

const number = import.meta.env.VITE_WHATSAPP_NUMBER?.trim().replace(/^\+/, "");
const chatUrl = /^[1-9]\d{6,14}$/.test(number ?? "")
  ? `https://wa.me/${number}`
  : "https://web.whatsapp.com/";

export default function WhatsAppWidget() {
  return (
    <a
      href={chatUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Open WhatsApp in a new tab"
      className="fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-50 inline-flex size-12 items-center justify-center rounded-full bg-[#128345] text-white shadow-lg transition-colors hover:bg-[#0e6d39] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#073F52] sm:right-6 sm:size-14"
    >
      <MessageCircle size={25} aria-hidden="true" />
    </a>
  );
}
