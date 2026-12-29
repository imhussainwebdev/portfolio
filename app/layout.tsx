import type { Metadata } from "next";
import { Libre_Franklin, Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import Navbar from "@/components/Navbar";
import PointerEffects from "@/components/PointerEffects";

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

export const metadata: Metadata = {
  title: "Hussain — Precision Engineered Systems",
  description:
    "Full-stack developer crafting high-performance, interactive web experiences, precision interfaces, and scalable systems.",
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
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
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
