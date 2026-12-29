export interface WebProject {
  id: string;
  name: string;
  title: string;
  description: string;
  link: string;
  tags: string[];
  categoryId: string;
  image: string;
  video: string;
  createdAt: string;
}

export interface ProjectCategory {
  id: string;
  name: string;
}

export interface SkillItem {
  name: string;
  tag: string;
}

export interface SkillMode {
  id: string;
  num: string;
  label: string;
  title: string;
  angle: number;
  skills: SkillItem[];
}

export interface ServiceItem {
  num: string;
  title: string;
  href: string;
}

export interface PricingCardItem {
  title: string;
  lines: string[];
  ctaLabel: string;
  variant: "primary" | "outline";
  href: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

// Categories from /web/includes/content.json
export const PROJECT_CATEGORIES: ProjectCategory[] = [
  { id: "460fe97246ce4b77f4858a2f6b7308b8", name: "Login Pages" },
  { id: "d7a61674c8faba324ded199ab1ce1d1d", name: "Admin Panel" },
];

// Real projects from /web/projects.json mapped to copied /public/uploads assets
export const WEB_PROJECTS: WebProject[] = [
  {
    id: "6a21702c59c0f",
    name: "Interactive web design",
    title: "Animated Login Experience",
    description:
      "A beautiful, modern login page featuring smooth sliding animations and a premium aesthetic. Crafted using pure HTML, CSS, and JavaScript for a high-end user authentication journey.",
    link: "https://sliding-animation-login.netlify.app/",
    tags: ["HTML", "CSS", "JS"],
    categoryId: "460fe97246ce4b77f4858a2f6b7308b8",
    image: "/uploads/1780576722_391033e429c75afb.optimized.webp",
    video: "/uploads/1780576722_3fa0a41336124096.mp4",
    createdAt: "2026-06-04 14:31:40",
  },
  {
    id: "bd66a933b93e3288f7c2d23db614d5ca",
    name: "Interactive web design",
    title: "Admin Panel",
    description: "Beautiful clean admin panel with customize theme.",
    link: "https://adminpanelbyhussain.netlify.app",
    tags: ["HTML", "CSS", "JS"],
    categoryId: "d7a61674c8faba324ded199ab1ce1d1d",
    image: "/uploads/7e33cf8f8a7457ee1bf642b996af464c.optimized.webp",
    video: "/uploads/ad77f82b595bdc92febb44c8d67e54bc.mp4",
    createdAt: "2026-09-20 11:58:03",
  },
];

// Services list displayed in OUR DESIGNS section on home page
export const SERVICES: ServiceItem[] = [
  { num: "01", title: "Website Design", href: "/contact" },
  { num: "02", title: "SEO", href: "/contact" },
  { num: "03", title: "Web Development", href: "/contact" },
  { num: "04", title: "Landing Page", href: "/contact" },
  { num: "05", title: "E-Commerce", href: "/contact" },
  { num: "06", title: "Mobile App", href: "/contact" },
  { num: "07", title: "Cross-Platform", href: "/contact" },
  { num: "08", title: "Scrolling Animation", href: "/contact" },
  { num: "09", title: "Next.js", href: "/contact" },
  { num: "10", title: "MERN Stack", href: "/contact" },
];

// Start a Project / Pricing cards from /web/index.php
export const PRICING_CARDS: PricingCardItem[] = [
  {
    title: "Landing Page",
    lines: [
      "A focused page for your idea, product or service.",
      "Share your content and design requirements.",
    ],
    ctaLabel: "Discuss a Page",
    variant: "outline",
    href: "/contact",
  },
  {
    title: "Portfolio Website",
    lines: [
      "A website to introduce your work and projects.",
      "Share the sections and features you need.",
    ],
    ctaLabel: "Discuss a Website",
    variant: "primary",
    href: "/contact",
  },
  {
    title: "Custom Project",
    lines: [
      "Have a specific interaction or feature in mind?",
      "Send your requirements to discuss the scope.",
    ],
    ctaLabel: "Let's Talk",
    variant: "outline",
    href: "/contact",
  },
];

// FAQ items from X-Ray_Diagnostic_FAQ_ada59036.html
export const FAQS: FaqItem[] = [
  {
    question: "Where can I see your work?",
    answer:
      "Visit the Portfolio section for live previews, project descriptions, tech stacks, and GitHub links.",
  },
  {
    question: "How do I discuss a project?",
    answer:
      "Use the Contact section or reach out directly with your scope, timeline, and goals.",
  },
  {
    question: "What should I include in my message?",
    answer:
      "Share your project type, key features, preferred deadline, and any reference links.",
  },
  {
    question: "Can I see a live project?",
    answer:
      "Yes — deployed web prototypes and full-stack demos are available right inside the Portfolio.",
  },
];

// Exact skill categories & angles from skills_c93edc48.html
export const SKILL_MODES: SkillMode[] = [
  {
    id: "frontend",
    num: "01",
    label: "Frontend",
    title: "01 / Frontend",
    angle: 55,
    skills: [
      { name: "Next.js", tag: "App Router" },
      { name: "React", tag: "UI Library" },
      { name: "JavaScript", tag: "ES6+ Core" },
      { name: "HTML5 / CSS3", tag: "Layout" },
    ],
  },
  {
    id: "backend",
    num: "02",
    label: "Backend",
    title: "02 / Backend",
    angle: 80,
    skills: [
      { name: "Node.js", tag: "Runtime" },
      { name: "Express.js", tag: "REST APIs" },
      { name: "Core PHP", tag: "Server" },
      { name: "Laravel", tag: "Framework" },
    ],
  },
  {
    id: "databases",
    num: "03",
    label: "Databases",
    title: "03 / Databases",
    angle: 105,
    skills: [
      { name: "MongoDB Atlas", tag: "NoSQL" },
      { name: "MySQL", tag: "Relational" },
      { name: "SQLite", tag: "Embedded" },
    ],
  },
  {
    id: "3d-mobile",
    num: "04",
    label: "3D & Mobile",
    title: "04 / 3D & Mobile",
    angle: 130,
    skills: [
      { name: "Three.js", tag: "WebGL 3D" },
      { name: "Flutter & Dart", tag: "Mobile" },
    ],
  },
];

export const SITE_INFO = {
  brand: "HUSSAIN",
  tagline: "Full Stack Developer",
  portfolioIntro:
    "Discover curated works, interactive builds, and web experiences crafted with precision.",
};
