import type { Metadata } from "next";
import ContactClient from "@/components/ContactClient";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "Contact Us — Hussain Portfolio",
  description:
    "Get in touch with Hussain for collaborations, project inquiries, and freelance opportunities.",
};

export default function ContactPage() {
  return (
    <main className="subpage-main">
      <ContactClient />
      <Footer />
    </main>
  );
}
