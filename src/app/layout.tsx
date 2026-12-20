import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Disclaimer } from "@/components/Disclaimer";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Fracture Classification Trainer",
  description: "Free educational fracture classification practice for medical students. Not for clinical use.",
  applicationName: "Fracture Trainer",
  appleWebApp: { capable: true, title: "Fracture Trainer", statusBarStyle: "black-translucent" },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#09090b",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-dvh flex-col bg-zinc-950 text-zinc-100">
        <div className="mx-auto flex w-full max-w-xl flex-1 flex-col">{children}</div>
        <Disclaimer />
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
