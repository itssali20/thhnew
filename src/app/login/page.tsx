import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import AuthLayout from "@/components/auth/AuthLayout";
import LoginForm from "@/components/auth/LoginForm";

export const metadata: Metadata = { title: "Sign In, THH Living" };

export default async function LoginPage() {
  const session = await auth();
  if (session?.user) redirect("/account");

  return (
    <AuthLayout
      eyebrow="Welcome Back"
      title="Sign In"
      intro="Access your orders, saved pieces, and concierge history."
      footer={
        <>
          New to THH Living?{" "}
          <Link href="/register" className="text-warm-white hover:text-gold-soft transition-colors border-b border-gold-soft/40">
            Create an account
          </Link>
        </>
      }
    >
      <LoginForm />
    </AuthLayout>
  );
}
