import type { Metadata } from "next";
import { Playfair_Display, Manrope } from "next/font/google";
import "./globals.css";
import ThursdayBanner from "@/components/layout/ThursdayBanner";
import ThursdayPromoPopup from "@/components/layout/ThursdayPromoPopup";
import GlobalChatAssistant from "@/components/layout/GlobalChatAssistant";
import ReviewPromptGate from "@/components/reviews/ReviewPromptGate";
import CookieConsent from "@/components/layout/CookieConsent";
import { SITE_URL, SITE_NAME, SITE_TAGLINE, INSTAGRAM_URL } from "@/lib/site";

// Headings, a timeless, high-end editorial serif.
const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-serif-brand",
  display: "swap",
});

// Body, clean, modern, highly readable geometric sans.
const manrope = Manrope({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-sans-brand",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "THH Living, Luxury Outdoor Lighting, Landscape & Ceiling Fans",
    template: "%s | THH Living",
  },
  description:
    "THH Living, Outdoor Living. Refined. Architectural outdoor lighting, landscape systems, ceiling fans and smart controls, designed to enhance and built to last.",
  applicationName: SITE_NAME,
  keywords: [
    "outdoor lighting",
    "landscape lighting",
    "architectural lighting",
    "ceiling fans",
    "smart outdoor lighting",
    "luxury outdoor living",
    "THH Living",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    url: SITE_URL,
    title: "THH Living, Luxury Outdoor Lighting, Landscape & Ceiling Fans",
    description:
      "Outdoor Living. Refined. Architectural outdoor lighting, landscape systems, ceiling fans and smart controls.",
  },
  twitter: {
    card: "summary_large_image",
    title: "THH Living, Luxury Outdoor Lighting",
    description: "Outdoor Living. Refined. Architectural outdoor lighting, landscape systems and ceiling fans.",
  },
  robots: { index: true, follow: true },
};

const ORG_JSONLD = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: SITE_NAME,
  description: SITE_TAGLINE,
  url: SITE_URL,
  sameAs: [INSTAGRAM_URL],
  contactPoint: {
    "@type": "ContactPoint",
    email: "support@thhliving.com",
    contactType: "customer support",
    areaServed: "US",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${playfair.variable} ${manrope.variable}`}>
      <body className="min-h-full flex flex-col antialiased" suppressHydrationWarning>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(ORG_JSONLD) }}
        />
        <ThursdayBanner />
        {children}
        <GlobalChatAssistant />
        <ThursdayPromoPopup />
        <ReviewPromptGate />
        <CookieConsent />
      </body>
    </html>
  );
}
