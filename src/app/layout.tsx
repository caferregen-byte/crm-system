import type { Metadata } from "next";
import Script from "next/script";
import { Inter } from "next/font/google";
import "./globals.css";
import { Shell } from "@/components/shell";
import { ClerkProvider } from "@clerk/nextjs";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const themeInit = `(function(){try{var k='closer-theme',v=localStorage.getItem(k);var d=v==='dark'?true:v==='light'?false:window.matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.classList.toggle('dark',d);}catch(e){}})();`;

export const metadata: Metadata = {
  title: "SatışMakinesi",
  description: "Lead yönetimi",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <html
        lang="tr"
        className={`${inter.variable} h-full antialiased`}
        suppressHydrationWarning
      >
        <head>
          <link
            rel="stylesheet"
            href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200"
          />
        </head>
        <body className={`${inter.className} flex min-h-full flex-col`}>
          <Script
            id="closer-theme-init"
            strategy="beforeInteractive"
            dangerouslySetInnerHTML={{ __html: themeInit }}
          />
          <Shell>{children}</Shell>
        </body>
      </html>
    </ClerkProvider>
  );
}
