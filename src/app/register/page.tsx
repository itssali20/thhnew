import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import AuthLayout from "@/components/auth/AuthLayout";
import RegisterForm from "@/components/auth/RegisterForm";

export const metadata: Metadata = { title: "Create Account, THH Living" };

export default async function RegisterPage() {
  const session = await auth();
  if (session?.user) redirect("/account");

  return (
    <AuthLayout
      eyebrow="Join the House"
      title="Create Account"
      intro="Save pieces, track orders, and receive concierge support."
      wide
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="text-warm-white hover:text-gold-soft transition-colors border-b border-gold-soft/40">
            Sign in
          </Link>
        </>
      }
    >
      <RegisterForm />
    </AuthLayout>
  );
}
