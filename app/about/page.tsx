import type { Metadata } from "next";
import Footer from "@/components/Footer";
import ThermalDossier from "@/components/ThermalDossier";
import JsonLd from "@/components/JsonLd";
import { readPortfolioStore } from "@/lib/db";
import { buildAboutPageSchema, buildPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title: "About Hussain Ahmed — Full-Stack & Flutter Developer CV",
  description:
    "Explore Hussain Ahmed's software engineering CV and interactive dossier — Full-Stack (Next.js, React, MERN Stack, PHP/MySQL) & Flutter developer from Karachi, Pakistan.",
  path: "/about",
  ogType: "profile",
  keywords: [
    "Hussain Ahmed CV",
    "Hussain Ahmed Resume",
    "About Hussain Ahmed",
    "Software Engineering Student Aptech Karachi",
    "Next.js Developer CV",
    "MERN Stack Developer Resume",
    "Flutter Developer Karachi",
  ],
});

export default async function AboutPage() {
  const { settings } = await readPortfolioStore();
  const { cvData } = settings;

  return (
    <main className="subpage-main">
      <JsonLd data={buildAboutPageSchema(cvData, settings.cvPdfUrl)} />

      <ThermalDossier
        cvPdfUrl={settings.cvPdfUrl}
        cvDownloadName={settings.cvDownloadName}
        cvData={cvData}
      />

      {/* Accessible HTML text equivalent for the embedded PDF resume (WCAG & crawler readability) */}
      <article className="sr-only" aria-label="Hussain Ahmed Curriculum Vitae Text Transcript">
        <h2>
          {cvData.name} — {cvData.role}
        </h2>
        <p>{cvData.summary}</p>
        <h3>Contact Information</h3>
        <ul>
          {cvData.contact.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <h3>Education &amp; Training</h3>
        <p>
          {cvData.educationTitle} — {cvData.educationOrg} ({cvData.educationMeta})
        </p>
        <p>
          {cvData.trainingTitle} — {cvData.trainingOrg}
        </p>
        <ul>
          {cvData.trainingBullets.map((bullet) => (
            <li key={bullet}>{bullet}</li>
          ))}
        </ul>
        <h3>Technical Skills</h3>
        <ul>
          {cvData.technicalSkills.map((skill) => (
            <li key={skill}>{skill}</li>
          ))}
        </ul>
        <h3>Soft Skills &amp; Languages</h3>
        <ul>
          {[...cvData.softSkills, ...cvData.languages].map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <h3>Key Software Engineering Projects</h3>
        {cvData.projects.map((project) => (
          <section key={project.title}>
            <h4>
              {project.title} ({project.badge})
            </h4>
            <p>{project.stack}</p>
            <ul>
              {project.bullets.map((bullet) => (
                <li key={bullet}>{bullet}</li>
              ))}
            </ul>
          </section>
        ))}
      </article>

      <Footer />
    </main>
  );
}
