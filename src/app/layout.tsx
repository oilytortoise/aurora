import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { Pwa } from "@/components/pwa/pwa";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  applicationName: "Aurora",
  title: {
    default: "Aurora — Personal Finance",
    template: "%s · Aurora",
  },
  description:
    "Track, monitor and forecast your money. A holographic command deck for personal finance.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Aurora",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/icons/apple-icon-180.png", sizes: "180x180", type: "image/png" }],
  },
  formatDetection: { telephone: false },
  // Next emits the modern `mobile-web-app-capable`; add the legacy Apple form
  // too so older iOS reliably launches full-screen standalone.
  other: { "apple-mobile-web-app-capable": "yes" },
};

export const viewport: Viewport = {
  themeColor: "#06060d",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  // Draw under the notch/home-indicator; the shell pads with env(safe-area-*).
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`dark ${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full font-sans">
        <Providers>{children}</Providers>
        <Pwa />
      </body>
    </html>
  );
}
