import type { Metadata } from "next";
import { FAQS, SERVICES, SKILL_MODES, type ProjectCategory, type WebProject } from "@/data/portfolio";
import type { CvData } from "@/lib/types";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://ihussain.vercel.app"
).replace(/\/+$/, "");

export const SITE_NAME = "Hussain Ahmed — Portfolio";
export const PERSON_NAME = "Hussain Ahmed";
export const PERSON_HANDLE = "ihussainwebdev";
export const PERSON_EMAIL = "ihussainwebdev@gmail.com";
export const PERSON_PHONE = "+923342622606";
export const PERSON_GITHUB = "https://github.com/ihussainwebdev";

export const OG_BANNER_JPG = "/images/og-banner.jpg";
export const OG_BANNER_PNG = "/images/og-banner.png";
export const OG_BANNER_WEBP = "/images/og-banner.webp";

export const OG_BANNER_ALT =
  "Hussain Ahmed — Full-Stack Web Developer & Software Engineer Portfolio (ihussainwebdev@gmail.com)";

export const LEGACY_DEFAULT_HOME_TITLE = "Hussain — Precision Engineered Systems";
export const LEGACY_DEFAULT_HOME_DESCRIPTION =
  "Full-stack developer crafting high-performance, interactive web experiences, precision interfaces, and scalable systems.";

export const DEFAULT_SEO_TITLE =
  "Hussain Ahmed — Full-Stack Web Developer & Software Engineer";

export const DEFAULT_SEO_DESCRIPTION =
  "Official portfolio of Hussain Ahmed — Full-Stack Web Developer (Next.js, React, MERN Stack, PHP/MySQL) & Flutter Software Engineer from Karachi, Pakistan. Explore live SaaS, POS, web & mobile projects.";

export const PERSON_ALTERNATE_NAMES = [
  "Hussain",
  "iHussain",
  "ihussainwebdev",
  "Hussain Ahmed Developer",
  "Hussain Ahmed Software Engineer",
  "Hussain Portfolio",
  "Hussain Ahmed Portfolio",
  "Hussain Web Developer",
  "Hussain Full-Stack Developer",
  "Hussain Next.js Developer",
  "Hussain Flutter Developer",
  "Hussain Dev",
];

export const SEO_KEYWORDS = [
  "Hussain Ahmed",
  "Hussain",
  "iHussain",
  "ihussainwebdev",
  "ihussain.vercel.app",
  "Hussain Portfolio",
  "Hussain Ahmed Portfolio",
  "Hussain Software Engineer",
  "Hussain Ahmed Software Engineer",
  "Hussain Full-Stack Developer",
  "Hussain Web Developer",
  "Full-Stack Web Developer",
  "Software Engineer",
  "Best Web Developer",
  "Best Full-Stack Developer",
  "Best Software Engineer Karachi",
  "Best Developer Pakistan",
  "Next.js Developer",
  "React Developer",
  "MERN Stack Developer",
  "Flutter Developer",
  "Dart Developer",
  "Node.js Developer",
  "MongoDB Developer",
  "PHP MySQL Developer",
  "Laravel Developer",
  "Electron Desktop App Developer",
  "POS System Developer",
  "SaaS Developer",
  "Interactive Web Design",
  "HTML5 Canvas Animation Developer",
  "Three.js Developer",
  "Freelance Web Developer Karachi",
  "Software Engineer Portfolio",
  "Developer Portfolio",
  "Aptech Software Engineering",
];

export function absoluteUrl(path = "/"): string {
  if (!path) return SITE_URL;
  if (/^https?:\/\//i.test(path)) return path;
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return normalized === "/" ? SITE_URL : `${SITE_URL}${normalized}`;
}

export function getOgImages() {
  return [
    {
      url: absoluteUrl(OG_BANNER_JPG),
      secureUrl: absoluteUrl(OG_BANNER_JPG),
      width: 1200,
      height: 630,
      type: "image/jpeg",
      alt: OG_BANNER_ALT,
    },
    {
      url: absoluteUrl(OG_BANNER_PNG),
      secureUrl: absoluteUrl(OG_BANNER_PNG),
      width: 1200,
      height: 630,
      type: "image/png",
      alt: OG_BANNER_ALT,
    },
  ];
}

export function buildPageMetadata({
  title,
  description,
  path = "/",
  keywords = [],
  ogType = "website",
}: {
  title: string;
  description: string;
  path?: string;
  keywords?: string[];
  ogType?: "website" | "profile";
}): Metadata {
  const url = absoluteUrl(path);
  const mergedKeywords = Array.from(new Set([...keywords, ...SEO_KEYWORDS]));

  return {
    title,
    description,
    keywords: mergedKeywords,
    alternates: {
      canonical: url,
    },
    openGraph: {
      type: ogType,
      url,
      siteName: SITE_NAME,
      locale: "en_US",
      title,
      description,
      images: getOgImages(),
      ...(ogType === "profile"
        ? {
            firstName: "Hussain",
            lastName: "Ahmed",
            username: PERSON_HANDLE,
          }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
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
  };
}

export function buildRootGraphSchema() {
  const allSkillNames = Array.from(
    new Set([
      ...SKILL_MODES.flatMap((mode) => mode.skills.map((s) => s.name)),
      "Full-Stack Web Development",
      "Software Engineering",
      "Next.js App Router",
      "MERN Stack",
      "TypeScript",
      "REST APIs",
      "Electron Desktop Apps",
      "Cross-Platform Mobile App Development",
      "SaaS Architecture",
      "Offline-First POS Systems",
      "HTML5 Canvas Animations",
      "Technical SEO",
      "C++ 3D Game Development",
    ])
  );

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ImageObject",
        "@id": `${SITE_URL}/#primaryimage`,
        url: absoluteUrl(OG_BANNER_JPG),
        contentUrl: absoluteUrl(OG_BANNER_JPG),
        width: 1200,
        height: 630,
        caption: OG_BANNER_ALT,
        representativeOfPage: true,
        encodingFormat: "image/jpeg",
      },
      {
        "@type": "ImageObject",
        "@id": `${SITE_URL}/#banner16x9`,
        url: absoluteUrl(OG_BANNER_WEBP),
        contentUrl: absoluteUrl(OG_BANNER_WEBP),
        width: 1344,
        height: 756,
        caption: OG_BANNER_ALT,
        encodingFormat: "image/webp",
      },
      {
        "@type": "Person",
        "@id": `${SITE_URL}/#person`,
        name: PERSON_NAME,
        givenName: "Hussain",
        familyName: "Ahmed",
        alternateName: PERSON_ALTERNATE_NAMES,
        url: SITE_URL,
        mainEntityOfPage: SITE_URL,
        identifier: PERSON_HANDLE,
        email: `mailto:${PERSON_EMAIL}`,
        telephone: PERSON_PHONE,
        image: { "@id": `${SITE_URL}/#primaryimage` },
        jobTitle: "Full-Stack Web Developer & Software Engineer",
        description:
          "Hussain Ahmed is a Full-Stack Web Developer and Software Engineer based in Karachi, Pakistan, specializing in Next.js, React, MERN Stack, Node.js, MongoDB, PHP/MySQL, Electron, and cross-platform Flutter & Dart applications.",
        nationality: {
          "@type": "Country",
          name: "Pakistan",
        },
        address: {
          "@type": "PostalAddress",
          addressLocality: "Karachi",
          addressRegion: "Sindh",
          addressCountry: "PK",
        },
        alumniOf: {
          "@type": "EducationalOrganization",
          name: "Aptech Computer Education",
          address: {
            "@type": "PostalAddress",
            addressLocality: "Karachi",
            addressCountry: "PK",
          },
        },
        hasCredential: {
          "@type": "EducationalOccupationalCredential",
          name: "Diploma in Software Engineering",
          credentialCategory: "diploma",
          recognizedBy: {
            "@type": "EducationalOrganization",
            name: "Aptech Computer Education",
          },
        },
        hasOccupation: {
          "@type": "Occupation",
          name: "Full-Stack Web Developer & Software Engineer",
          occupationLocation: {
            "@type": "City",
            name: "Karachi, Pakistan",
          },
          skills: allSkillNames.join(", "),
        },
        knowsLanguage: ["English", "Urdu"],
        knowsAbout: allSkillNames,
        sameAs: [PERSON_GITHUB, SITE_URL],
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "project inquiries",
          email: PERSON_EMAIL,
          telephone: PERSON_PHONE,
          availableLanguage: ["English", "Urdu"],
          areaServed: "Worldwide",
        },
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: SITE_NAME,
        alternateName: [
          "iHussain",
          "Hussain Portfolio",
          "Hussain Ahmed Portfolio",
          "ihussain.vercel.app",
        ],
        description: DEFAULT_SEO_DESCRIPTION,
        inLanguage: "en-US",
        author: { "@id": `${SITE_URL}/#person` },
        publisher: { "@id": `${SITE_URL}/#person` },
        primaryImageOfPage: { "@id": `${SITE_URL}/#primaryimage` },
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${SITE_URL}/portfolio?q={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "ProfessionalService",
        "@id": `${SITE_URL}/#service`,
        name: "Hussain Ahmed — Full-Stack Web & Mobile Development",
        alternateName: "iHussain Web Development",
        url: SITE_URL,
        image: { "@id": `${SITE_URL}/#primaryimage` },
        founder: { "@id": `${SITE_URL}/#person` },
        email: PERSON_EMAIL,
        telephone: PERSON_PHONE,
        areaServed: [
          { "@type": "Country", name: "Pakistan" },
          { "@type": "Place", name: "Worldwide" },
        ],
        address: {
          "@type": "PostalAddress",
          addressLocality: "Karachi",
          addressRegion: "Sindh",
          addressCountry: "PK",
        },
        serviceType: SERVICES.map((s) => s.title),
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: "Software Engineering & Web Development Services",
          itemListElement: SERVICES.map((service, index) => ({
            "@type": "Offer",
            position: index + 1,
            itemOffered: {
              "@type": "Service",
              name: service.title,
              url: absoluteUrl(service.href),
              provider: { "@id": `${SITE_URL}/#person` },
            },
          })),
        },
      },
    ],
  };
}

export function buildHomePageSchema(featuredProjects: WebProject[]) {
  const aeoFaqs = [
    ...FAQS,
    {
      question: "Who is Hussain Ahmed?",
      answer:
        "Hussain Ahmed (ihussainwebdev) is a Full-Stack Web Developer and Software Engineer from Karachi, Pakistan, specializing in Next.js, React, MERN Stack, Node.js, MongoDB, PHP/MySQL, Electron, and cross-platform Flutter & Dart development. His official portfolio is hosted at https://ihussain.vercel.app.",
    },
    {
      question: "What technologies and services does Hussain Ahmed offer?",
      answer:
        "Hussain Ahmed builds high-performance Next.js and React web applications, MERN Stack SaaS platforms, Flutter & Dart cross-platform mobile apps, offline-first Electron POS desktop systems, PHP/MySQL backends, interactive HTML5 Canvas scroll animations, E-Commerce platforms, and SEO-optimized portfolio and landing pages.",
    },
    {
      question: "How can I hire or contact Hussain Ahmed for a software project?",
      answer:
        "You can hire or contact Hussain Ahmed through the contact form at https://ihussain.vercel.app/contact, by email at ihussainwebdev@gmail.com, or by reviewing his live projects and downloadable CV at https://ihussain.vercel.app/about.",
    },
  ];

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ProfilePage",
        "@id": `${SITE_URL}/#webpage`,
        url: SITE_URL,
        name: DEFAULT_SEO_TITLE,
        description: DEFAULT_SEO_DESCRIPTION,
        isPartOf: { "@id": `${SITE_URL}/#website` },
        mainEntity: { "@id": `${SITE_URL}/#person` },
        about: { "@id": `${SITE_URL}/#person` },
        primaryImageOfPage: { "@id": `${SITE_URL}/#primaryimage` },
        inLanguage: "en-US",
        significantLink: [
          absoluteUrl("/portfolio"),
          absoluteUrl("/about"),
          absoluteUrl("/contact"),
          PERSON_GITHUB,
        ],
        speakable: {
          "@type": "SpeakableSpecification",
          cssSelector: ["h1", ".stage-intro-right p", ".xray-ans"],
        },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${SITE_URL}/#breadcrumb`,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: SITE_URL,
          },
        ],
      },
      {
        "@type": "FAQPage",
        "@id": `${SITE_URL}/#faq`,
        mainEntity: aeoFaqs.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.answer,
          },
        })),
      },
      {
        "@type": "ItemList",
        "@id": `${SITE_URL}/#featured-projects`,
        name: "Featured Projects by Hussain Ahmed",
        numberOfItems: featuredProjects.length,
        itemListElement: featuredProjects.map((project, index) => ({
          "@type": "ListItem",
          position: index + 1,
          item: {
            "@type": "SoftwareApplication",
            name: project.title,
            description: project.description,
            applicationCategory: "WebApplication",
            operatingSystem: "Any",
            url: project.link || absoluteUrl("/portfolio"),
            image: project.image ? absoluteUrl(project.image) : absoluteUrl(OG_BANNER_JPG),
            keywords: project.tags.join(", "),
            author: { "@id": `${SITE_URL}/#person` },
            creator: { "@id": `${SITE_URL}/#person` },
          },
        })),
      },
    ],
  };
}

export function buildAboutPageSchema(cvData: CvData, cvPdfUrl: string) {
  const pageUrl = absoluteUrl("/about");
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ProfilePage",
        "@id": `${pageUrl}#webpage`,
        url: pageUrl,
        name: "About Hussain Ahmed — Software Engineer & Full-Stack Developer CV",
        description: cvData.summary,
        isPartOf: { "@id": `${SITE_URL}/#website` },
        mainEntity: { "@id": `${SITE_URL}/#person` },
        primaryImageOfPage: { "@id": `${SITE_URL}/#primaryimage` },
        inLanguage: "en-US",
      },
      {
        "@type": "DigitalDocument",
        "@id": `${pageUrl}#cv`,
        name: "Hussain Ahmed — Full-Stack (MERN & Next.js) & Flutter Developer CV",
        url: absoluteUrl(cvPdfUrl),
        encodingFormat: "application/pdf",
        author: { "@id": `${SITE_URL}/#person` },
        about: { "@id": `${SITE_URL}/#person` },
        inLanguage: "en-US",
      },
      {
        "@type": "ItemList",
        "@id": `${pageUrl}#cv-projects`,
        name: "Key Engineering Projects by Hussain Ahmed",
        numberOfItems: cvData.projects.length,
        itemListElement: cvData.projects.map((project, index) => ({
          "@type": "ListItem",
          position: index + 1,
          item: {
            "@type": "CreativeWork",
            name: project.title,
            description: project.bullets.join(" "),
            keywords: project.stack,
            author: { "@id": `${SITE_URL}/#person` },
          },
        })),
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${pageUrl}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "About & CV", item: pageUrl },
        ],
      },
    ],
  };
}

export function buildPortfolioPageSchema(
  projects: WebProject[],
  categories: ProjectCategory[]
) {
  const pageUrl = absoluteUrl("/portfolio");
  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${pageUrl}#webpage`,
        url: pageUrl,
        name: "Projects & Portfolio — Hussain Ahmed",
        description:
          "Browse live web applications, interactive UI builds, admin panels, SaaS platforms, and full-stack software projects created by Hussain Ahmed.",
        isPartOf: { "@id": `${SITE_URL}/#website` },
        about: { "@id": `${SITE_URL}/#person` },
        primaryImageOfPage: { "@id": `${SITE_URL}/#primaryimage` },
        inLanguage: "en-US",
      },
      {
        "@type": "ItemList",
        "@id": `${pageUrl}#projects`,
        name: "Portfolio Projects by Hussain Ahmed",
        numberOfItems: projects.length,
        itemListElement: projects.map((project, index) => ({
          "@type": "ListItem",
          position: index + 1,
          item: {
            "@type": "SoftwareApplication",
            name: project.title,
            description: project.description,
            applicationCategory:
              categoryMap.get(project.categoryId) || "WebApplication",
            operatingSystem: "Any",
            url: project.link || pageUrl,
            image: project.image
              ? absoluteUrl(project.image)
              : absoluteUrl(OG_BANNER_JPG),
            keywords: project.tags.join(", "),
            dateCreated: project.createdAt,
            author: { "@id": `${SITE_URL}/#person` },
            creator: { "@id": `${SITE_URL}/#person` },
          },
        })),
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${pageUrl}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Portfolio", item: pageUrl },
        ],
      },
    ],
  };
}

export function buildContactPageSchema() {
  const pageUrl = absoluteUrl("/contact");
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ContactPage",
        "@id": `${pageUrl}#webpage`,
        url: pageUrl,
        name: "Contact Hussain Ahmed — Hire Full-Stack Web Developer & Software Engineer",
        description:
          "Contact Hussain Ahmed for custom web applications, Next.js websites, MERN Stack SaaS platforms, Flutter mobile apps, POS systems, and freelance software engineering.",
        isPartOf: { "@id": `${SITE_URL}/#website` },
        mainEntity: { "@id": `${SITE_URL}/#person` },
        primaryImageOfPage: { "@id": `${SITE_URL}/#primaryimage` },
        inLanguage: "en-US",
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${pageUrl}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Contact", item: pageUrl },
        ],
      },
    ],
  };
}
