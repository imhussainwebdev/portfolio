import type { Metadata } from "next";
import Footer from "@/components/Footer";
import ThermalDossier from "@/components/ThermalDossier";
import { readPortfolioStore } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About Me — Hussain Ahmed CV",
  description:
    "Interactive thermal dossier CV of Hussain Ahmed — Full-Stack (MERN & Next.js) & Flutter Developer.",
};

export default async function AboutPage() {
  const { settings } = await readPortfolioStore();

  return (
    <main className="subpage-main">
      <ThermalDossier
        cvPdfUrl={settings.cvPdfUrl}
        cvDownloadName={settings.cvDownloadName}
        cvData={settings.cvData}
      />
      <Footer />
    </main>
  );
}
