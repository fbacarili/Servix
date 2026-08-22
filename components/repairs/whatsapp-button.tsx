import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

export function WhatsAppButton({ phone, message, label }: { phone: string; message: string; label: string }) {
  return (
    <Button asChild variant="outline">
      <a href={buildWhatsAppUrl(phone, message)} target="_blank" rel="noopener noreferrer">
        <MessageCircle className="size-4" />
        {label}
      </a>
    </Button>
  );
}
