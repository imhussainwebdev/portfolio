import type { Metadata } from "next";
import PortfolioClient from "@/components/PortfolioClient";
import Footer from "@/components/Footer";
import { readPortfolioStore } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Projects — Hussain Portfolio",
  description:
    "Explore web, desktop, and mobile projects built by Hussain Ahmed.",
};

export default async function PortfolioPage() {
  const { projects, categories } = await readPortfolioStore();

  return (
    <main className="subpage-main">
      <PortfolioClient projects={projects} categories={categories} />
      <Footer />
    </main>
  );
}
