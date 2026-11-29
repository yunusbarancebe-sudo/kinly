import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import "./globals.css";
import { ServiceWorkerRegister } from "./sw-register";

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  title: "kinly",
  description: "Evin ve bütçenin ortak defteri",
  applicationName: "kinly",
  appleWebApp: {
    capable: true,
    title: "kinly",
    // "black": durum çubuğu düz koyu; içerik onun ALTINDAN başlar (yarı saydam modda logo çubuğun altına girip buğulu görünüyordu).
    statusBarStyle: "black",
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#0F1B17",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr" className={`${nunito.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-zemin text-yazi">
        {children}
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
