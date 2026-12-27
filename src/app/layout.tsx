import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { CaseKeys } from "@/components/CaseKeys";
import { Disclaimer } from "@/components/Disclaimer";
import { MenuProvider } from "@/components/Menu";
import { PageMotion } from "@/components/Motion";
import { PageViews } from "@/components/PageViews";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import { StorageWarning } from "@/components/StorageWarning";
import { APP_DESCRIPTION, APP_NAME } from "@/lib/brand";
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
  // Pages set a short title ("Learn"); the template adds the app name.
  title: { default: APP_NAME, template: `%s · ${APP_NAME}` },
  description: APP_DESCRIPTION,
  applicationName: APP_NAME,
  appleWebApp: { capable: true, title: APP_NAME, statusBarStyle: "black-translucent" },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Draw to the screen edges; globals.css keeps content clear of the notch and home bar.
  viewportFit: "cover",
  themeColor: "#0e1b1e",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-dvh flex-col bg-canvas text-ink">
        <StorageWarning />
        <MenuProvider>
          <PageMotion>{children}</PageMotion>
          <Disclaimer />
        </MenuProvider>
        <ServiceWorkerRegister />
        <CaseKeys />
        <PageViews />
      </body>
    </html>
  );
}
