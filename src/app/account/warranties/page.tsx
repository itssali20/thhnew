import { redirect } from "next/navigation";

/** Warranties now live as a tab on the account dashboard. */
export default function WarrantiesRedirect() {
  redirect("/account?tab=warranties");
}
