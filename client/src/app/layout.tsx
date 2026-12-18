import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "./globals.css";
import { AuthProvider } from "@/lib/auth-context";

export const metadata: Metadata = {
  title: {
    default: "EcoCollect - Smart Waste Collection & Recycling Platform",
    template: "%s · EcoCollect",
  },
  description:
    "EcoCollect makes waste collection effortless: request a pickup, track it live, pay securely and see exactly how your waste is recycled. Serving households and businesses in Bangladesh.",
  keywords: ["waste collection", "recycling", "waste management", "EcoCollect", "Bangladesh", "pickup"],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className="h-full scroll-smooth antialiased">
      <body className="flex min-h-full flex-col bg-cream font-sans text-ink">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
