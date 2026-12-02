import { redirect } from "next/navigation";

/** Stable, QR-code-friendly URL for packaging, the actual registration form lives at /warranty. */
export default function RegisterProductRedirect() {
  redirect("/warranty");
}
