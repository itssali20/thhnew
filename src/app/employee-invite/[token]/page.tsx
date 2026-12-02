import type { Metadata } from "next";
import { db } from "@/lib/db";
import AuthLayout from "@/components/auth/AuthLayout";
import AcceptInviteForm from "@/components/admin/AcceptInviteForm";

export const metadata: Metadata = { title: "Set Your Password, THH Living Admin" };

interface Props {
  params: Promise<{ token: string }>;
}

export default async function EmployeeInvitePage({ params }: Props) {
  const { token } = await params;

  const invite = await db.employeeInvite.findUnique({
    where: { token },
    include: { employee: { include: { user: { select: { name: true } } } } },
  });

  const invalid = !invite || !!invite.acceptedAt || invite.expiresAt < new Date();

  return (
    <AuthLayout
      eyebrow="Admin Access"
      title={invalid ? "Link No Longer Valid" : "Set Your Password"}
      intro={
        invalid
          ? "This invitation link has expired or was already used. Ask a Super Admin to send you a new one."
          : `Welcome${invite ? `, ${invite.employee.user.name || ""}` : ""}. Choose a password to activate your THH Living admin account.`
      }
      footer={<span className="text-warm-dim">THH Living Admin Panel</span>}
    >
      {!invalid && <AcceptInviteForm token={token} />}
    </AuthLayout>
  );
}
