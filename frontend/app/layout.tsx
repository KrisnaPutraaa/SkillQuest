import type { Metadata } from "next";
import { Archivo, Noto_Sans_Arabic } from "next/font/google";
import Link from "next/link";
import "./globals.css";

// The width axis gives us condensed headlines and normal body text from one family.
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
});

// Archivo has no Arabic letters. The browser only downloads this one when Arabic text is on screen.
const arabic = Noto_Sans_Arabic({
  variable: "--font-arabic",
  subsets: ["arabic"],
  preload: false,
});

export const metadata: Metadata = {
  title: "Practice Before It's Real",
  description: "Practice real-life skills by chatting with an AI character.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${archivo.variable} ${arabic.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <header className="bg-brand">
          <div className="wrap flex h-14 items-center">
            <Link href="/" className="text-xl font-extrabold [font-stretch:78%]">
              Practice Before It&rsquo;s Real
            </Link>
          </div>
        </header>
        <main className="flex-1">{children}</main>
      </body>
    </html>
  );
}
