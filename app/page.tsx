import type { Metadata } from "next";
import Link from "next/link";
import HeroSequence from "@/components/HeroSequence";
import WorkSection from "@/components/WorkSection";
import SkillsConsole from "@/components/SkillsConsole";
import HomeSections from "@/components/HomeSections";
import Footer from "@/components/Footer";
import JsonLd from "@/components/JsonLd";
import { readPortfolioStore } from "@/lib/db";
import {
  DEFAULT_SEO_DESCRIPTION,
  DEFAULT_SEO_TITLE,
  LEGACY_DEFAULT_HOME_DESCRIPTION,
  LEGACY_DEFAULT_HOME_TITLE,
  buildHomePageSchema,
  buildPageMetadata,
} from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await readPortfolioStore();
  const title =
    !settings.homeTitle || settings.homeTitle === LEGACY_DEFAULT_HOME_TITLE
      ? DEFAULT_SEO_TITLE
      : settings.homeTitle;
  const description =
    !settings.homeDescription ||
    settings.homeDescription === LEGACY_DEFAULT_HOME_DESCRIPTION
      ? DEFAULT_SEO_DESCRIPTION
      : settings.homeDescription;

  return {
    ...buildPageMetadata({
      title,
      description,
      path: "/",
    }),
    title: {
      absolute: title,
    },
  };
}

export default async function HomePage() {
  const { projects, settings } = await readPortfolioStore();
  const featuredSet = new Set(settings.featuredIds);
  const featuredProjects = projects.filter((project) =>
    featuredSet.has(project.id)
  );

  return (
    <main className="home-main">
      <JsonLd data={buildHomePageSchema(featuredProjects)} />

      {/* 1. Fixed keyboard frame-sequence hero (stays pinned behind) */}
      <HeroSequence />

      {/* 2. Sliding curtain sheet: Our Projects -> Our Skills -> View CV CTA -> Our Designs -> Pricing -> X-Ray FAQ -> Footer */}
      <div className="content-sheet" id="contentSheet">
        <WorkSection projects={featuredProjects} />
        <SkillsConsole />

        <div className="cv-cta-band">
          <Link href="/about" className="btn btn-outline public-motion-button">
            <span className="fill cursor-fill-layer" aria-hidden="true" />
            <span className="public-button__content">View CV</span>
          </Link>
        </div>

        <HomeSections />
        <Footer />
      </div>
    </main>
  );
}
