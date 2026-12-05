import type { Metadata, Viewport } from "next";
import { Fraunces, Geist } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
});

const APP_NAME = "Amigo Secreto Los Torres Lustosa";
const APP_DESCRIPTION =
  "Crie o amigo secreto da família, compartilhe o link no WhatsApp e cada pessoa descobre quem tirou na hora.";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  ),
  title: {
    default: APP_NAME,
    template: `%s | ${APP_NAME}`,
  },
  description: APP_DESCRIPTION,
  applicationName: APP_NAME,
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: APP_NAME,
    title: APP_NAME,
    description: APP_DESCRIPTION,
  },
};

export const viewport: Viewport = {
  themeColor: "#a51e2a",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`${geistSans.variable} ${fraunces.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <div
          aria-hidden="true"
          className="h-1.5 w-full [body:has([data-tablecloth])_&]:hidden bg-[linear-gradient(90deg,var(--wine)_0%,var(--wine)_40%,var(--gold)_50%,var(--pine)_60%,var(--pine)_100%)]"
        />
        {children}
        <footer className="px-4 pt-4 pb-8 text-center text-sm">
          <span className="inline-block rounded-full bg-parchment px-4 py-1.5 text-ink">
            Amigo Secreto · feito para reunir a família
          </span>
        </footer>
      </body>
    </html>
  );
}
