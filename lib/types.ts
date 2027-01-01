import type { Metadata } from "next";

export interface CvProject {
  title: string;
  badge: string;
  stack: string;
  bullets: string[];
}

export interface CvData {
  name: string;
  role: string;
  contact: string[];
  educationTitle: string;
  educationOrg: string;
  educationMeta: string;
  technicalSkills: string[];
  softSkills: string[];
  languages: string[];
  summary: string;
  projects: CvProject[];
  trainingTitle: string;
  trainingOrg: string;
  trainingBullets: string[];
}

export interface SiteSettings {
  homeTitle: string;
  homeDescription: string;
  portfolioIntro: string;
  featuredIds: string[];
  cvPdfUrl: string;
  cvDownloadName: string;
  cvData: CvData;
}

export interface AdminMessage {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  message: string;
  status: "new" | "read" | "replied";
  createdAt: string;
  updatedAt?: string;
}

export interface StoredAdminAccount {
  username: string;
  passwordHash: string;
  salt: string;
  createdAt: string;
}

export const DEFAULT_CV_DATA: CvData = {
  name: "HUSSAIN AHMED",
  role: "FULL-STACK (MERN & NEXT.JS) & FLUTTER DEVELOPER",
  contact: [
    "ihussainwebdev@gmail.com",
    "+92 3342622606",
    "Karachi, Pakistan",
    "ihussain.vercel.app",
    "github.com/ihussainwebdev",
  ],
  educationTitle: "Diploma in Software Engineering",
  educationOrg: "Aptech Computer Education",
  educationMeta: "2.5 Years (Currently Enrolled)",
  technicalSkills: [
    "Frontend & React.js",
    "Next.js (Web & API Routes)",
    "MERN Stack & REST APIs",
    "Flutter & Dart (Cross-Platform)",
    "PHP & MySQL",
    "MongoDB",
    "JavaScript, HTML5 Canvas & CSS",
    "GitHub",
  ],
  softSkills: [
    "Logical Problem Solving",
    "Team Collaboration",
    "Fast Learning",
    "Clear Communication",
  ],
  languages: ["English (Fluent)", "Urdu (Native)"],
  summary:
    "Software Engineering student at Aptech Computer Education specializing in Next.js, MERN Stack, PHP/MySQL, and cross-platform Flutter & Dart development. Proven experience building offline-first POS systems, multi-platform school and real estate SaaS applications, interactive scroll-driven web interfaces, and a 3D game in C++. Focused on clean code and structured logic.",
  projects: [
    {
      title: "Offline-First POS System (Web & Desktop)",
      badge: "NEXT.JS & ELECTRON",
      stack: "Next.js • REST API • Electron • MongoDB Atlas",
      bullets: [
        "Built the web dashboard and REST APIs using Next.js and MongoDB Atlas.",
        "Connected an offline-first Electron desktop app with automatic cloud sync via REST API when online, plus receipt printing and PDF export.",
      ],
    },
    {
      title: "Cross-Platform School Management SaaS",
      badge: "MERN & FLUTTER",
      stack: "MERN Stack • MongoDB • Flutter • Dart",
      bullets: [
        "Developed a school SaaS platform using the MERN stack and MongoDB backend paired with a cross-platform Flutter & Dart mobile app.",
      ],
    },
    {
      title: "Real Estate Agency SaaS Platform",
      badge: "PHP & MYSQL",
      stack: "PHP • MySQL • Web Application",
      bullets: [
        "Built a real estate agency SaaS application using PHP and MySQL for structured property and client data management.",
      ],
    },
    {
      title: "Interactive Scroll-Driven Portfolio Interface",
      badge: "HTML5 CANVAS & JS",
      stack: "HTML5 Canvas • JavaScript • CSS",
      bullets: [
        "Engineered a scroll-driven frame sequence animation using HTML5 Canvas, smooth scrolling interpolation, and responsive stage transitions.",
      ],
    },
    {
      title: "3D Game with Custom 3D Model",
      badge: "C++",
      stack: "C++ • 3D Model Integration",
      bullets: [
        "Developed a 3D game in C++ integrating a 3D model and real-time gameplay logic.",
      ],
    },
  ],
  trainingTitle: "Software & Web Development Student",
  trainingOrg: "Aptech Computer Education, Karachi — 2.5 Years (Currently Enrolled)",
  trainingBullets: [
    "Completing intensive practical training in web architecture, database management, and software logic.",
  ],
};

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  homeTitle: "Hussain Ahmed — Full-Stack Web Developer & Software Engineer",
  homeDescription:
    "Official portfolio of Hussain Ahmed — Full-Stack Web Developer (Next.js, React, MERN Stack, PHP/MySQL) & Flutter Software Engineer from Karachi, Pakistan. Explore live SaaS, POS, web & mobile projects.",
  portfolioIntro:
    "Discover curated works, interactive builds, and web experiences crafted with precision.",
  featuredIds: ["6a21702c59c0f", "bd66a933b93e3288f7c2d23db614d5ca"],
  cvPdfUrl: "/cv/Hussain_Ahmed_CV.pdf",
  cvDownloadName: "Hussain_Ahmed_-_Next.js_Developer_CV.pdf",
  cvData: DEFAULT_CV_DATA,
};

export const EMPTY_METADATA: Metadata = {};
