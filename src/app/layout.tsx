import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Space_Grotesk, Inter } from "next/font/google";
import "./globals.css";
import { siteConfig } from "@/config/site.config";
import { ThemeProvider } from "@/components/ui/ThemeProvider";
import { AuthProvider } from "@/components/ui/AuthProvider";
import { Header } from "@/components/header/Header";
import { Footer } from "@/components/footer/Footer";
import { MobileBottomNav } from "@/components/mobile-navigation/MobileBottomNav";
import { FloatingBubbles } from "@/components/three-d/FloatingBubbles";
import { NexoraAssistant } from "@/components/assistant/NexoraAssistant";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: "NEXORA AI — Create. Automate. Grow.",
    template: "%s | NEXORA AI",
  },
  description: siteConfig.description,
  keywords: [
    "Nexora AI",
    "AI productivity platform",
    "free browser tools",
    "PDF tools",
    "image compressor",
    "SEO tools",
    "freelancer invoice generator",
    "Emerson University Multan",
  ],
  manifest: "/manifest.json",
  icons: {
    icon: "/favicon.ico",
    apple: "/icons/apple-touch-icon.png",
  },
  openGraph: {
    title: "NEXORA AI — Everything You Need. One Powerful Platform.",
    description: siteConfig.description,
    siteName: "NEXORA AI",
    type: "website",
    images: [{ url: "/branding/nexora-logo.jpg", width: 1024, height: 1024, alt: "NEXORA AI" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "NEXORA AI — Create. Automate. Grow.",
    description: siteConfig.description,
    images: ["/branding/nexora-logo.jpg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#7C3AED",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "NEXORA AI",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    description: siteConfig.description,
    creator: {
      "@type": "Organization",
      name: "NEXORA AI — Emerson University Multan Project Team",
    },
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
  };

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${plusJakarta.variable} ${spaceGrotesk.variable} ${inter.variable}`}
    >
      <body className="font-sans antialiased bg-white dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 min-h-screen flex flex-col">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <AuthProvider>
          <ThemeProvider>
            <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
              <FloatingBubbles variant="hero" />
            </div>
            <Header />
            <main className="relative z-10 flex-1 w-full pb-16 md:pb-0">{children}</main>
            <Footer />
            <MobileBottomNav />
            <NexoraAssistant />
          </ThemeProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
