import whatsappIcon from "../assets/images/whatsapp.svg";

export default function WhatsAppButton() {
  return (
    <a
      href="https://wa.me/919818601809"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Tokio Travel Bureau on WhatsApp (opens in a new tab)"
      className="fixed right-[calc(1rem+env(safe-area-inset-right))] bottom-[calc(1rem+env(safe-area-inset-bottom))] z-40 inline-flex size-12 items-center justify-center rounded-full border border-travel-navy/15 bg-white shadow-travel-card transition-shadow hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-travel-navy motion-reduce:transition-none sm:size-14 print:hidden"
    >
      <span aria-hidden="true" className="size-7 travel-icon-mask sm:size-8" style={{ maskImage: `url("${whatsappIcon}")` }} />
    </a>
  );
}
