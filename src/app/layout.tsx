import { getLang } from "@/lib/lang";
import { tr } from "@/lib/i18n";
import { LangProvider } from "@/components/lang";
import type { Metadata, Viewport } from "next";
import "./globals.css";
import Script from "next/script";
import { PwaRegister } from "@/components/pwa/pwa";
import { siteOrigin } from "@/lib/site-origin";

// Brand fonts load in the browser. Fetching them during the build (next/font) broke deployments.
const FONTS =
  "https://fonts.googleapis.com/css2?family=Fraunces:wght@600;700&family=IBM+Plex+Sans:wght@400;500;600;700&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=JetBrains+Mono&display=swap";

export const metadata: Metadata = {
  applicationName: "WebSide",
  appleWebApp: { capable: true, title: "WebSide", statusBarStyle: "black-translucent" },
  icons: {
    icon: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }, { url: "/icons/icon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  title: {
    default: "WebSide — Your web. Your side.",
    template: "%s · WebSide",
  },
  description:
    "WebSide builds your website with AI in minutes: pick a template, let the assistant write it in your words, edit it visually and publish. Arabic and English, menus, forms and orders included.",
  metadataBase: new URL(siteOrigin()),
  openGraph: {
    type: "website",
    siteName: "WebSide",
    title: "WebSide — Your web. Your side.",
    description: "Build and publish a real website with AI in minutes. Arabic and English.",
    images: [{ url: "/icons/icon-512.png", width: 512, height: 512, alt: "WebSide" }],
  },
  twitter: { card: "summary", title: "WebSide — Your web. Your side.", description: "Build and publish a real website with AI in minutes." },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#E4502D",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const lang = await getLang();
  return (
    <html lang={lang} dir={lang === "ar" ? "rtl" : "ltr"} className="h-full antialiased">
      <head>
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href={FONTS} />
      </head>
      <body className="min-h-full">
        <LangProvider lang={lang}>
        <a href="#main" className="ws-skip">
          {tr(lang, "Skip to content")}
        </a>
        <webside-logo mode="splash" once="" />
        {children}
        <Script src="/webside-logo.js" strategy="afterInteractive" />
        <PwaRegister />
        </LangProvider>
      </body>
    </html>
  );
}
