import { getLang } from "@/lib/lang";
import { tr } from "@/lib/i18n";
import { LangProvider } from "@/components/lang";
import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans, IBM_Plex_Sans_Arabic, Fraunces, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import Script from "next/script";
import { PwaRegister } from "@/components/pwa/pwa";
import { Webby } from "@/components/webby/webby";
import { siteOrigin } from "@/lib/site-origin";

// Brand type: IBM Plex Sans Arabic for Arabic, IBM Plex Sans for Latin text,
// Fraunces (a warm, sturdy display serif) for English headlines.
const sans = IBM_Plex_Sans({
  variable: "--font-ws-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const arabic = IBM_Plex_Sans_Arabic({
  variable: "--font-ws-arabic",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const display = Fraunces({
  variable: "--font-ws-display",
  subsets: ["latin"],
  weight: ["600", "700"],
  display: "swap",
});

const mono = JetBrains_Mono({
  variable: "--font-ws-mono",
  subsets: ["latin"],
  display: "swap",
});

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
    <html lang={lang} dir={lang === "ar" ? "rtl" : "ltr"} className={`${sans.variable} ${arabic.variable} ${display.variable} ${mono.variable} h-full antialiased`}>
      <body className="min-h-full">
        <LangProvider lang={lang}>
        <a href="#main" className="ws-skip">
          {tr(lang, "Skip to content")}
        </a>
        <webside-logo mode="splash" once="" />
        {children}
        <Script src="/webside-logo.js" strategy="afterInteractive" />
        <PwaRegister />
        <Webby />
        </LangProvider>
      </body>
    </html>
  );
}
