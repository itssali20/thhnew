import type { Metadata } from "next";
import { auth } from "@/auth";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import DesignWizard from "@/components/design/DesignWizard";

export const metadata: Metadata = {
  title: "Start My Design, THH Living",
  description: "Create a professional outdoor lighting design in minutes.",
};

// Photo relighting (gpt-image-1) can take 15 to 40s, allow the action room to run.
export const maxDuration = 60;

export default async function NewDesignPage() {
  const session = await auth();

  return (
    <>
      <Header />
      <main className="bg-night text-warm-white min-h-screen pt-27.5 lg:pt-30">
        <DesignWizard
          isLoggedIn={!!session?.user}
          defaultName={session?.user?.name ?? ""}
          defaultEmail={session?.user?.email ?? ""}
        />
      </main>
      <Footer />
    </>
  );
}
