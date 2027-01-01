import type { Metadata, Viewport } from "next";
import { Libre_Franklin, Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import Navbar from "@/components/Navbar";
import PointerEffects from "@/components/PointerEffects";
import JsonLd from "@/components/JsonLd";
import {
  DEFAULT_SEO_DESCRIPTION,
  DEFAULT_SEO_TITLE,
  OG_BANNER_ALT,
  OG_BANNER_JPG,
  PERSON_GITHUB,
  PERSON_HANDLE,
  PERSON_NAME,
  SEO_KEYWORDS,
  SITE_NAME,
  SITE_URL,
  absoluteUrl,
  buildRootGraphSchema,
  getOgImages,
} from "@/lib/seo";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const libreFranklin = Libre_Franklin({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  variable: "--font-libre-franklin",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0b0d10" },
    { media: "(prefers-color-scheme: light)", color: "#f4f2ee" },
  ],
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: DEFAULT_SEO_TITLE,
    template: "%s | Hussain Ahmed",
  },
  description: DEFAULT_SEO_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: SEO_KEYWORDS,
  authors: [{ name: PERSON_NAME, url: SITE_URL }],
  creator: PERSON_NAME,
  publisher: PERSON_NAME,
  category: "technology",
  classification: "Software Engineering & Full-Stack Web Development Portfolio",
  referrer: "origin-when-cross-origin",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  alternates: {
    canonical: SITE_URL,
    types: {
      "text/plain": [
        { url: "/llms.txt", title: "LLMs.txt — AI & Answer Engine Summary" },
        { url: "/llms-full.txt", title: "LLMs Full — Complete Developer Dossier" },
      ],
    },
  },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: SITE_NAME,
    locale: "en_US",
    title: DEFAULT_SEO_TITLE,
    description: DEFAULT_SEO_DESCRIPTION,
    images: getOgImages(),
  },
  twitter: {
    card: "summary_large_image",
    title: DEFAULT_SEO_TITLE,
    description: DEFAULT_SEO_DESCRIPTION,
    creator: `@${PERSON_HANDLE}`,
    images: [
      {
        url: absoluteUrl(OG_BANNER_JPG),
        width: 1200,
        height: 630,
        alt: OG_BANNER_ALT,
      },
    ],
  },
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      noimageindex: false,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: [{ url: "/favicon.ico", sizes: "any" }],
    shortcut: ["/favicon.ico"],
  },
  verification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
    : undefined,
  other: {
    "geo.region": "PK-SD",
    "geo.placename": "Karachi, Pakistan",
    "geo.position": "24.8607;67.0011",
    ICBM: "24.8607, 67.0011",
    "profile:username": PERSON_HANDLE,
  },
};

const themeInitScript = `
(() => {
  try {
    const saved = localStorage.getItem('portfolio-theme');
    const mode = saved === 'light' ? 'light' : 'dark';
    document.documentElement.dataset.theme = mode;
    if (mode === 'light') {
      document.addEventListener('DOMContentLoaded', () => {
        document.body.classList.add('light-mode');
      });
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="dark"
      data-scroll-behavior="smooth"
      className={`${spaceGrotesk.variable} ${plusJakartaSans.variable} ${libreFranklin.variable}`}
      suppressHydrationWarning
    >
      <head>
        <link rel="me" href={PERSON_GITHUB} />
        <link rel="author" href="/humans.txt" />
        <link
          rel="alternate"
          type="text/plain"
          href="/llms.txt"
          title="Hussain Ahmed — LLMs.txt AI Summary"
        />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <JsonLd data={buildRootGraphSchema()} />
      </head>
      <body id="top" suppressHydrationWarning>
        <ThemeProvider>
          <Navbar />
          {children}
          <PointerEffects />
        </ThemeProvider>
      </body>
    </html>
  );
}
