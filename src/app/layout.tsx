import type { Metadata } from "next";
import { Anuphan, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const anuphan = Anuphan({
  variable: "--font-anuphan",
  subsets: ["thai", "latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const storeName = "ร้านค้าออนไลน์";
const description =
  "เสื้อผ้า กระเป๋า ของใช้ในบ้าน เครื่องเขียน และอุปกรณ์ไอที";

export const metadata: Metadata = {
  title: { default: storeName, template: `%s | ${storeName}` },
  description,
  openGraph: {
    type: "website",
    locale: "th_TH",
    siteName: storeName,
    title: storeName,
    description,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="th"
      data-scroll-behavior="smooth"
      className={`${anuphan.variable} ${geistMono.variable} h-full antialiased motion-safe:scroll-smooth`}
    >
      <body className="flex min-h-full flex-col">
        <a
          href="#content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-20 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:font-medium focus:text-primary-foreground"
        >
          ข้ามไปเนื้อหา
        </a>
        <header className="bg-primary text-primary-foreground">
          <div className="mx-auto flex h-16 max-w-7xl items-center px-4 sm:px-8">
            <Link
              href="/"
              className="rounded-sm text-xl font-semibold outline-offset-4 transition-opacity duration-200 hover:opacity-85 focus-visible:outline-2 focus-visible:outline-current"
            >
              {storeName}
            </Link>
          </div>
        </header>
        {children}
        <footer className="bg-muted">
          <div className="mx-auto max-w-7xl px-4 pt-10 pb-12 sm:px-8">
            <p className="font-semibold">{storeName}</p>
            <p className="mt-1 max-w-prose text-sm leading-6 text-muted-foreground">
              {description}
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
