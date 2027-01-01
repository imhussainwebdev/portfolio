import type { Metadata } from "next";
import ContactClient from "@/components/ContactClient";
import Footer from "@/components/Footer";
import JsonLd from "@/components/JsonLd";
import { buildContactPageSchema, buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Contact Hussain Ahmed — Hire Full-Stack & Next.js Developer",
  description:
    "Get in touch with Hussain Ahmed (ihussainwebdev@gmail.com) for Next.js websites, MERN Stack SaaS platforms, Flutter mobile apps, POS systems, and freelance software engineering.",
  path: "/contact",
  keywords: [
    "Contact Hussain Ahmed",
    "Hire Hussain Ahmed",
    "Hire Full-Stack Developer Karachi",
    "Hire Next.js Developer Pakistan",
    "Hire Flutter Developer",
    "ihussainwebdev@gmail.com",
    "Freelance Software Engineer",
  ],
});

export default function ContactPage() {
  return (
    <main className="subpage-main">
      <JsonLd data={buildContactPageSchema()} />
      <ContactClient />
      <Footer />
    </main>
  );
}
