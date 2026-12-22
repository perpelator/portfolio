import type { Metadata, Viewport } from "next";
import { Inter, Oswald } from "next/font/google";
import "./globals.css";

const oswald = Oswald({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-display",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://tannercallahan.com"),
  title: "Tanner Callahan — Backend Software Engineer",
  description:
    "Tanner Callahan is a backend software engineer specializing in large-scale distributed search infrastructure, event-driven systems, and AI utility architecture.",
  openGraph: {
    title: "Tanner Callahan — Backend Software Engineer",
    description:
      "Distributed search infrastructure, event-driven systems, and AI utility architecture. Associate Software Engineer at Best Buy.",
    url: "https://tannercallahan.com",
    siteName: "tannercallahan.com",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary",
    title: "Tanner Callahan — Backend Software Engineer",
    description:
      "Backend software engineer specializing in distributed search infrastructure, event-driven systems, and AI utility architecture.",
  },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  colorScheme: "dark",
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${oswald.variable} ${inter.variable} dark`}>
      <body className="bg-black text-white font-sans antialiased selection:bg-[#8AB4F8]/30 selection:text-white">
        {children}
      </body>
    </html>
  );
}
