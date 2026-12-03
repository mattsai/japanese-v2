import type { Metadata } from "next";
import { M_PLUS_Rounded_1c } from "next/font/google";
import { Providers } from "./Providers";
import "./globals.css";

const rounded = M_PLUS_Rounded_1c({
  variable: "--font-rounded",
  subsets: ["latin"],
  weight: ["500", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Kawaii Nihongo owo - Narumero",
  description: "JLPT N5 study space with cute verb, adjective and kanji practice.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Kawaii Nihongo owo - Narumero",
    statusBarStyle: "default",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={`${rounded.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-medium">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
