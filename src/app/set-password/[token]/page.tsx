import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import AuthLayout from "@/components/auth/AuthLayout";
import SetCustomerPasswordForm from "@/components/auth/SetCustomerPasswordForm";

export const metadata: Metadata = { title: "Set Your Password, THH Living" };

interface Props {
  params: Promise<{ token: string }>;
}

export default async function SetPasswordPage({ params }: Props) {
  const { token } = await params;

  const invite = await db.customerAccountInvite.findUnique({
    where: { token },
    include: { user: { select: { name: true } } },
  });

  const invalid = !invite || !!invite.acceptedAt || invite.expiresAt < new Date();

  return (
    <AuthLayout
      eyebrow="My Account"
      title={invalid ? "Link No Longer Valid" : "Set Your Password"}
      intro={
        invalid
          ? "This link has expired or was already used. Contact support to have a new one sent, or sign in if you've already set a password."
          : `Welcome${invite?.user.name ? `, ${invite.user.name}` : ""}. Choose a password to finish setting up your THH Living account.`
      }
      footer={
        <span className="text-warm-dim">
          Already have a password?{" "}
          <Link href="/login" className="text-gold-soft hover:text-warm-white transition-colors">
            Sign in
          </Link>
        </span>
      }
    >
      {!invalid && <SetCustomerPasswordForm token={token} />}
    </AuthLayout>
  );
}
