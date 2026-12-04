interface WhatsAppShareLinkProps {
  message: string;
  label?: string;
  className?: string;
}

export function whatsAppShareUrl(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export function WhatsAppShareLink({
  message,
  label = "Compartilhar no WhatsApp",
  className = "btn-whatsapp",
}: WhatsAppShareLinkProps) {
  return (
    <a
      href={whatsAppShareUrl(message)}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
    >
      {label}
    </a>
  );
}
