import type { MetadataRoute } from "next";

// Web app manifest — makes Aurora installable to a phone/desktop home screen
// and run standalone (no browser chrome). Served at /manifest.webmanifest.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Aurora — Personal Finance",
    short_name: "Aurora",
    description:
      "Track, monitor and forecast your money. A holographic command deck for personal finance.",
    lang: "en-NZ",
    dir: "ltr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    display_override: ["standalone", "minimal-ui"],
    background_color: "#06060d",
    theme_color: "#06060d",
    categories: ["finance", "productivity"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Transactions", short_name: "Transactions", url: "/transactions" },
      { name: "Spending", short_name: "Spending", url: "/spending" },
      { name: "Accounts", short_name: "Accounts", url: "/accounts" },
    ],
  };
}
