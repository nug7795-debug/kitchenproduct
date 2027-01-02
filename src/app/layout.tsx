import type { Metadata } from "next";
import "./globals.css";
import { LayoutWrapper } from "../components/layout/LayoutWrapper";
import { MetaPixel } from "../components/analytics/MetaPixel";
import { cn } from "../lib/utils";

export const metadata: Metadata = {
  metadataBase: new URL("https://smart-bazaar-deals.dhamaka1.workers.dev"),
  title: "Flipkart - Sale is Now Live",
  description: "Big Discounts & Fast Delivery",
  manifest: "/manifest.json",
  icons: {
    icon: "/fk_logo.jpg",
    shortcut: "/fk_logo.jpg",
    apple: "/fk_logo.jpg",
  },
  openGraph: {
    title: "Flipkart - Sale is Now Live",
    description: "Big Discounts & Fast Delivery",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Flipkart - Sale is Now Live",
    description: "Big Discounts & Fast Delivery",
  }
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/fk_logo.jpg" type="image/jpeg" />
        <link rel="shortcut icon" href="/fk_logo.jpg" type="image/jpeg" />
        <link rel="apple-touch-icon" href="/fk_logo.jpg" />
        {/* Preload critical above-the-fold header & hero banner images for instant rendering */}
        <link rel="preload" href="/banners/home_top_header_party.png?v=2" as="image" />
        <link rel="preload" href="/banners/maha_home_sale_banner.webp" as="image" />
        <link rel="preload" href="/wow_ref_badge.png" as="image" />
        <link rel="preload" href="/fa_62673a.png" as="image" />
        {/* Suppress and permanently remove Netlify badge/HUD iframe */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                localStorage.setItem("nl-hud:public:v1", "hidden:9999999999999");
                localStorage.setItem("nl-hud:owner-private:v1", "hidden:9999999999999");
              } catch(e) {}
              if (typeof window !== 'undefined') {
                var killBadge = function() {
                  var frames = document.querySelectorAll('#nl-badge-frame:not(.hud-blocker), #nl-hud-frame:not(.hud-blocker), iframe[title*="Powered by Netlify"], iframe[title*="Netlify"], iframe[src*="netlify"], script[src*="/.netlify/scripts/hud"]');
                  for (var i = 0; i < frames.length; i++) {
                    frames[i].remove();
                  }
                };
                if (window.MutationObserver) {
                  new MutationObserver(killBadge).observe(document.documentElement, { childList: true, subtree: true });
                }
                document.addEventListener('DOMContentLoaded', killBadge);
                window.addEventListener('load', killBadge);
              }
            `
          }}
        />
      </head>
      <body className={cn("min-h-screen flex flex-col antialiased")}>
        <MetaPixel />
        {/* Blocker elements: Netlify HUD script checks for these exact IDs and aborts immediately without rendering the badge */}
        <div id="nl-badge-frame" className="hud-blocker" style={{ display: 'none', visibility: 'hidden', width: 0, height: 0, position: 'absolute', top: -9999, left: -9999, pointerEvents: 'none' }} />
        <div id="nl-hud-frame" className="hud-blocker" style={{ display: 'none', visibility: 'hidden', width: 0, height: 0, position: 'absolute', top: -9999, left: -9999, pointerEvents: 'none' }} />
        <LayoutWrapper>
          {children}
        </LayoutWrapper>
      </body>
    </html>
  );
}
