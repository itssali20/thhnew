"use client";

import { usePathname } from "next/navigation";
import ChatAssistant from "@/components/design/ChatAssistant";

/**
 * Renders the Design Concierge chat globally across the storefront. Hidden on
 * the admin back-office, where a customer-facing sales assistant isn't relevant.
 */
export default function GlobalChatAssistant() {
  const pathname = usePathname();
  if (pathname?.startsWith("/admin")) return null;
  return <ChatAssistant />;
}
