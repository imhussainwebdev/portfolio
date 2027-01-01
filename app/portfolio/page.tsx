import type { Metadata } from "next";
import PortfolioClient from "@/components/PortfolioClient";
import Footer from "@/components/Footer";
import JsonLd from "@/components/JsonLd";
import { readPortfolioStore } from "@/lib/db";
import { buildPageMetadata, buildPortfolioPageSchema } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title: "Projects & Portfolio — Web, SaaS & Mobile Work",
  description:
    "Explore live full-stack web apps, Next.js & MERN SaaS platforms, Flutter mobile apps, interactive UI designs, and custom admin panels built by Hussain Ahmed.",
  path: "/portfolio",
  keywords: [
    "Hussain Ahmed Projects",
    "Hussain Portfolio Projects",
    "Full-Stack Web Projects",
    "Next.js Portfolio",
    "MERN Stack Projects",
    "Interactive Web Design",
    "Admin Panel UI",
    "Software Engineer Work Samples",
  ],
});

export default async function PortfolioPage({
  searchParams,
}: {
  searchParams?: Promise<{ q?: string }>;
}) {
  const [{ projects, categories }, resolvedSearchParams] = await Promise.all([
    readPortfolioStore(),
    searchParams ? searchParams : Promise.resolve<{ q?: string }>({}),
  ]);

  const initialQuery =
    typeof resolvedSearchParams?.q === "string"
      ? resolvedSearchParams.q.trim().slice(0, 200)
      : "";

  return (
    <main className="subpage-main">
      <JsonLd data={buildPortfolioPageSchema(projects, categories)} />
      <PortfolioClient
        projects={projects}
        categories={categories}
        initialQuery={initialQuery}
      />
      <Footer />
    </main>
  );
}
