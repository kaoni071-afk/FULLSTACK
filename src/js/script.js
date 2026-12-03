/* =========================================================
   KAO NY — Personal portfolio
   Vanilla JS: rendering, animation, content editor, forms
   ========================================================= */
"use strict";

/* ---------------------------------------------------------
   Content model
   --------------------------------------------------------- */
const STORAGE_KEY = "kaony-portfolio-v1";
const THEME_KEY = "kaony-theme";

const clone = (value) => JSON.parse(JSON.stringify(value));
const uid = () => (typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `id-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
const clamp = (value, min, max) => Math.min(max, Math.max(min, Number(value) || 0));
const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[character]));
const escapeAttr = escapeHTML;

const DEFAULT_DATA = {
  profile: {
    firstName: "Kao",
    lastName: "Ny",
    displayName: "KAO NY",
    major: "Computer Science & Web Development",
    roles: ["Computer Science & Web Development", "Frontend Developer", "Creative Problem Solver"],
    tagline: "I design and build digital products that feel effortless — where clean engineering meets thoughtful design.",
    availability: "Open to internships & freelance",
    location: "Phnom Penh, Cambodia",
    locationShort: "Phnom Penh",
    address: "Toul Kork, Phnom Penh, Cambodia",
    email: "kaoni071@gmail.com",
    phone: "+855 97 849 2545",
    phoneHref: "+855 97 849 2545",
    dob: "02 August 2006",
    nationality: "Cambodian",
    bio: "I'm Kao Ny, a Computer Science & Web Development student at the Royal University of Phnom Penh. I care about the small details that make a product feel effortless — the rhythm of a layout, the clarity of an interaction, and the code underneath it all.",
    bioSecondary: "My journey started with a curiosity about how websites work and grew into a love for building them. Since then, I've shipped projects for local businesses, led a university web team, and spent countless late nights turning ideas into working products.",
    objective: "To grow into a product-minded software engineer who builds technology that is useful, inclusive, and a little bit delightful — while contributing to Cambodia's growing digital ecosystem.",
    cv: "assets/docs/KAO-NY-CV.pdf",
    photo: "assets/images/profile1.jpg",
    cover: "assets/images/cover.jpg",
    socials: [
      { id: "social-github", label: "GitHub", url: "https://github.com/kaony-dev", icon: "github" },
      { id: "social-linkedin", label: "LinkedIn", url: "https://www.linkedin.com/in/kaony", icon: "linkedin" },
      { id: "social-facebook", label: "Facebook", url: "https://www.facebook.com/kaony.dev", icon: "facebook" },
      { id: "social-instagram", label: "Instagram", url: "https://www.instagram.com/kaony.dev", icon: "instagram" }
    ]
  },
  stats: [
    { id: "stat-1", value: 3, suffix: "+", label: "Years coding" },
    { id: "stat-2", value: 18, suffix: "+", label: "Projects shipped" },
    { id: "stat-3", value: 10, suffix: "", label: "Certifications" },
    { id: "stat-4", value: 5, suffix: "", label: "Hackathons" }
  ],
  education: [
    {
      id: "edu-1",
      institution: "Royal University of Phnom Penh",
      degree: "BSc in Computer Science & Engineering",
      period: "2023 — 2027 (expected)",
      description: "Focused on software engineering, algorithms, databases, and human-computer interaction. Current GPA: 3.78 / 4.0.",
      tags: ["Software Engineering", "Algorithms", "Human-Computer Interaction"]
    },
    {
      id: "edu-2",
      institution: "Preah Sisowath High School",
      degree: "High School Diploma — Science Track",
      period: "2020 — 2023",
      description: "Graduated with Grade A in the national baccalaureate. Led the school's computer club and built its first student portal.",
      tags: ["Mathematics", "Physics", "Computer Science"]
    }
  ],
  certificates: [
    { id: "cert-1", title: "Meta Front-End Developer Professional Certificate", issuer: "Coursera", year: "2025", icon: "code" },
    { id: "cert-2", title: "Google UX Design Professional Certificate", issuer: "Coursera", year: "2025", icon: "palette" },
    { id: "cert-3", title: "AWS Cloud Practitioner Essentials", issuer: "AWS Skill Builder", year: "2024", icon: "server" },
    { id: "cert-4", title: "JavaScript Algorithms & Data Structures", issuer: "freeCodeCamp", year: "2024", icon: "code" },
    { id: "cert-5", title: "Responsive Web Design", issuer: "freeCodeCamp", year: "2023", icon: "layers" }
  ],
  skills: [
    { id: "skill-1", category: "Frontend", name: "HTML5 & CSS3", level: 96 },
    { id: "skill-2", category: "Frontend", name: "JavaScript & TypeScript", level: 92 },
    { id: "skill-3", category: "Frontend", name: "React & Next.js", level: 90 },
    { id: "skill-4", category: "Frontend", name: "Tailwind & design systems", level: 88 },
    { id: "skill-5", category: "Backend", name: "Node.js & Express", level: 86 },
    { id: "skill-6", category: "Backend", name: "Python & Django", level: 78 },
    { id: "skill-7", category: "Backend", name: "REST APIs & authentication", level: 84 },
    { id: "skill-8", category: "Backend", name: "PHP & Laravel", level: 70 },
    { id: "skill-9", category: "Database", name: "PostgreSQL & Prisma", level: 82 },
    { id: "skill-10", category: "Database", name: "MongoDB & Mongoose", level: 78 },
    { id: "skill-11", category: "Database", name: "Redis & caching", level: 66 },
    { id: "skill-12", category: "Database", name: "SQL query optimisation", level: 76 },
    { id: "skill-13", category: "Tools & Platforms", name: "Git & GitHub", level: 92 },
    { id: "skill-14", category: "Tools & Platforms", name: "Figma & prototyping", level: 86 },
    { id: "skill-15", category: "Tools & Platforms", name: "Docker & CI/CD", level: 72 },
    { id: "skill-16", category: "Tools & Platforms", name: "Vercel & Linux", level: 80 }
  ],
  tools: [
    { id: "tool-1", name: "VS Code" },
    { id: "tool-2", name: "Figma" },
    { id: "tool-3", name: "GitHub" },
    { id: "tool-4", name: "Postman" },
    { id: "tool-5", name: "Docker" },
    { id: "tool-6", name: "Vercel" },
    { id: "tool-7", name: "Netlify" },
    { id: "tool-8", name: "Supabase" },
    { id: "tool-9", name: "Firebase" },
    { id: "tool-10", name: "Notion" },
    { id: "tool-11", name: "Jira" },
    { id: "tool-12", name: "Framer" }
  ],
  experience: [
    {
      id: "exp-1",
      role: "Frontend Developer Intern",
      company: "Angkor Digital",
      period: "Jun 2025 — Present",
      location: "Phnom Penh",
      description: "Build responsive React interfaces for client products, collaborate closely with designers, and improve performance and accessibility across the stack."
    },
    {
      id: "exp-2",
      role: "Freelance Web Developer",
      company: "Self-employed",
      period: "2023 — Present",
      location: "Remote",
      description: "Design and ship websites and small business tools for local clients, from the first wireframe to deployment, documentation, and handover."
    },
    {
      id: "exp-3",
      role: "Web Team Lead",
      company: "RUPP Computer Science Club",
      period: "2024 — 2025",
      location: "Phnom Penh",
      description: "Led a six-person team, ran frontend workshops, and rebuilt the club's event platform to support more than 400 students."
    }
  ],
  projects: [
    {
      id: "project-1",
      title: "FinTrack",
      category: "Web App",
      description: "A personal finance dashboard that turns spending data into clear, actionable insights with budgets, recurring transactions, and monthly reports.",
      image: "assets/images/projects/project-1.jpg",
      tech: ["React", "TypeScript", "Node.js", "PostgreSQL", "Chart.js"],
      live: "https://fintrack-kaony.vercel.app",
      source: "https://github.com/kaony-dev/fintrack",
      featured: true
    },
    {
      id: "project-2",
      title: "Wanderly",
      category: "Product Design",
      description: "A collaborative trip planner with interactive maps, shared itineraries, and smart packing lists for small groups.",
      image: "assets/images/projects/project-2.jpg",
      tech: ["Next.js", "Tailwind CSS", "Supabase", "Mapbox"],
      live: "https://wanderly-kaony.vercel.app",
      source: "https://github.com/kaony-dev/wanderly",
      featured: false
    },
    {
      id: "project-3",
      title: "Loom & Clay",
      category: "E-commerce",
      description: "A calm, editorial storefront for a local ceramics studio, with product stories, a custom checkout flow, and a lightweight CMS.",
      image: "assets/images/projects/project-3.jpg",
      tech: ["Next.js", "Stripe", "Sanity", "Framer Motion"],
      live: "https://loomandclay.vercel.app",
      source: "https://github.com/kaony-dev/loom-and-clay",
      featured: false
    },
    {
      id: "project-4",
      title: "Insight Board",
      category: "Data Dashboard",
      description: "A real-time analytics workspace that helps small teams monitor product metrics without drowning in spreadsheets.",
      image: "assets/images/projects/project-4.jpg",
      tech: ["React", "D3.js", "Express", "MongoDB"],
      live: "https://insightboard-kaony.vercel.app",
      source: "https://github.com/kaony-dev/insight-board",
      featured: false
    },
    {
      id: "project-5",
      title: "Inkwell AI",
      category: "AI Product",
      description: "An AI writing companion for students and creators, with tone controls, outline generation, and a focused distraction-free editor.",
      image: "assets/images/projects/project-5.jpg",
      tech: ["Next.js", "OpenAI API", "Prisma", "PostgreSQL"],
      live: "https://inkwell-kaony.vercel.app",
      source: "https://github.com/kaony-dev/inkwell",
      featured: true
    },
    {
      id: "project-6",
      title: "Aster Studio",
      category: "Creative Site",
      description: "A bold portfolio experience for a fictional design studio, built around scroll-driven storytelling and expressive typography.",
      image: "assets/images/projects/project-6.jpg",
      tech: ["HTML", "CSS", "JavaScript", "GSAP"],
      live: "https://aster-studio-kaony.vercel.app",
      source: "https://github.com/kaony-dev/aster-studio",
      featured: false
    }
  ],
  achievements: [
    {
      id: "award-1",
      title: "1st Place — RUPP Hackathon 2025",
      description: "Built a smart campus navigation prototype in 36 hours with a team of four.",
      year: "2025",
      icon: "trophy"
    },
    {
      id: "award-2",
      title: "Top 5 Finalist — National ICT Innovation Challenge",
      description: "Recognised for a mobile-first learning platform for rural high school students.",
      year: "2024",
      icon: "medal"
    },
    {
      id: "award-3",
      title: "Outstanding Student Award",
      description: "Awarded by the Faculty of Engineering for academic performance, leadership, and community contribution.",
      year: "2024",
      icon: "star"
    },
    {
      id: "award-4",
      title: "500+ GitHub contributions",
      description: "A year of consistent building, learning, and sharing code in public.",
      year: "2025",
      icon: "code"
    }
  ],
  services: [
    {
      id: "service-1",
      title: "Web Development",
      description: "Fast, accessible websites and web apps built with modern frontend and backend tools.",
      icon: "code"
    },
    {
      id: "service-2",
      title: "UI/UX Design",
      description: "Interfaces that are clear, usable, and thoughtfully crafted from wireframe to polished prototype.",
      icon: "palette"
    },
    {
      id: "service-3",
      title: "Frontend Architecture",
      description: "Scalable component systems, design tokens, and clean handoff for growing product teams.",
      icon: "layers"
    },
    {
      id: "service-4",
      title: "Technical Mentoring",
      description: "Friendly guidance for students and junior developers finding their way into tech.",
      icon: "spark"
    }
  ],
  languages: [
    { id: "lang-1", name: "Khmer", level: "Native", percent: 100 },
    { id: "lang-2", name: "English", level: "Professional", percent: 90 },
    { id: "lang-3", name: "Chinese", level: "Conversational", percent: 55 }
  ],
  hobbies: [
    { id: "hobby-1", name: "Photography", emoji: "📷" },
    { id: "hobby-2", name: "Open source", emoji: "💻" },
    { id: "hobby-3", name: "Running", emoji: "🏃" },
    { id: "hobby-4", name: "Coffee", emoji: "☕" },
    { id: "hobby-5", name: "Travel", emoji: "✈️" },
    { id: "hobby-6", name: "Chess", emoji: "♟️" },
  ],
  gallery: [
    { id: "photo-1", image: "assets/images/gallery/gallery-1.jpg", alt: "Laptop open on a wooden desk while working on a project", caption: "Late-night build sessions" },
    { id: "photo-2", image: "assets/images/gallery/gallery-2.jpg", alt: "Notebook, coffee, and laptop on a bright desk", caption: "The daily ritual" },
    { id: "photo-3", image: "assets/images/gallery/gallery-3.jpg", alt: "Team collaborating around a table with laptops", caption: "Building with good people" },
    { id: "photo-4", image: "assets/images/gallery/gallery-4.jpg", alt: "Mountain landscape with mist and green hills", caption: "Weekend escape" },
    { id: "photo-5", image: "assets/images/gallery/gallery-5.jpg", alt: "Speaker presenting at a tech conference", caption: "Sharing what I learn" },
    { id: "photo-6", image: "assets/images/gallery/gallery-6.jpg", alt: "Students working together in a bright study space", caption: "Always learning" }
  ],
  messages: []
};
/* ---------------------------------------------------------
   DOM references
   --------------------------------------------------------- */
const dom = {
  header: document.getElementById("site-header"),
  primaryNav: document.getElementById("primary-nav"),
  menuToggle: document.getElementById("menu-toggle"),
  themeToggle: document.getElementById("theme-toggle"),
  scrollProgress: document.getElementById("scroll-progress-bar"),
  heroCover: document.getElementById("hero-cover"),
  heroNameFirst: document.getElementById("hero-name-first"),
  heroNameLast: document.getElementById("hero-name-last"),
  heroPhoto: document.getElementById("hero-photo"),
  heroStats: document.getElementById("hero-stats"),
  heroSocials: document.getElementById("hero-socials"),
  typewriter: document.getElementById("typewriter"),
  cvLink: document.getElementById("cv-link"),
  factsList: document.getElementById("facts-list"),
  educationList: document.getElementById("education-list"),
  certificateList: document.getElementById("certificate-list"),
  certCount: document.getElementById("cert-count"),
  skillsGrid: document.getElementById("skills-grid"),
  toolsList: document.getElementById("tools-list"),
  experienceList: document.getElementById("experience-list"),
  projectFilters: document.getElementById("project-filters"),
  projectGrid: document.getElementById("project-grid"),
  achievementList: document.getElementById("achievement-list"),
  achievementCount: document.getElementById("achievement-count"),
  serviceList: document.getElementById("service-list"),
  languageList: document.getElementById("language-list"),
  hobbyList: document.getElementById("hobby-list"),
  galleryGrid: document.getElementById("gallery-grid"),
  contactEmailLink: document.getElementById("contact-email-link"),
  contactPhoneLink: document.getElementById("contact-phone-link"),
  contactSocials: document.getElementById("contact-socials"),
  footerSocials: document.getElementById("footer-socials"),
  contactForm: document.getElementById("contact-form"),
  formStatus: document.getElementById("form-status"),
  localTime: document.getElementById("local-time"),
  year: document.getElementById("year"),
  toastRegion: document.getElementById("toast-region"),
  adminDialog: document.getElementById("admin-dialog"),
  adminTabs: document.getElementById("admin-tabs"),
  adminMain: document.getElementById("admin-main"),
  adminReset: document.getElementById("admin-reset"),
  itemDialog: document.getElementById("item-dialog"),
  itemForm: document.getElementById("item-form"),
  itemDialogEyebrow: document.getElementById("item-dialog-eyebrow"),
  itemDialogTitle: document.getElementById("item-dialog-title"),
  itemFormFields: document.getElementById("item-form-fields"),
  itemFormHint: document.getElementById("item-form-hint"),
  projectDialog: document.getElementById("project-dialog"),
  projectDialogBody: document.getElementById("project-dialog-body"),
  lightbox: document.getElementById("lightbox"),
  lightboxImage: document.getElementById("lightbox-image"),
  lightboxCaption: document.getElementById("lightbox-caption"),
  lightboxPrev: document.getElementById("lightbox-prev"),
  lightboxNext: document.getElementById("lightbox-next")
};

/* ---------------------------------------------------------
   Inline icon library
   --------------------------------------------------------- */
const ICONS = {
  github: '<path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3.3-.4 6.8-1.6 6.8-7.3a5.7 5.7 0 0 0-1.5-4 5.3 5.3 0 0 0-.1-3.9s-1.2-.4-4 1.5a13.4 13.4 0 0 0-7 0C5.3 1.6 4.1 2 4.1 2A5.3 5.3 0 0 0 4 5.9a5.7 5.7 0 0 0-1.5 4c0 5.7 3.5 6.9 6.8 7.3A4.8 4.8 0 0 0 8.3 21v4"/><path d="M8 19c-3 .9-3-1.5-4-2"/>',
  linkedin: '<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4V8h4v2"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/>',
  facebook: '<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3V2Z"/>',
  instagram: '<rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1"/>',
  x: '<path d="M4 4h4l12 16h-4L4 4Z"/><path d="M20 4 4 20"/>',
  youtube: '<path d="M22 8.5a3 3 0 0 0-2-2C18.2 6 12 6 12 6s-6.2 0-8 .5a3 3 0 0 0-2 2A31 31 0 0 0 1.5 12 31 31 0 0 0 2 15.5a3 3 0 0 0 2 2C5.8 18 12 18 12 18s6.2 0 8-.5a3 3 0 0 0 2-2A31 31 0 0 0 22.5 12 31 31 0 0 0 22 8.5Z"/><path d="m10 9 5 3-5 3V9Z"/>',
  telegram: '<path d="m22 3-9.5 18-2.5-7L3 11.5 22 3Z"/><path d="m10 14 3-3"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 4 5.7 4 9s-1.5 6.4-4 9c-2.5-2.6-4-5.7-4-9s1.5-6.4 4-9Z"/>',
  code: '<path d="m8 6-6 6 6 6M16 6l6 6-6 6M14 4l-4 16"/>',
  server: '<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/>',
  database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v7c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12v7c0 1.7 3.6 3 8 3s8-1.3 8-3v-7"/>',
  tools: '<path d="M14.5 6.5a4.5 4.5 0 0 0-6 5.6L3 17.6a2.2 2.2 0 0 0 3.1 3.1l5.5-5.5a4.5 4.5 0 0 0 5.6-6l-2.8 2.8-3-3 2.8-2.8Z"/>',
  cap: '<path d="m2 9 10-5 10 5-10 5L2 9Z"/><path d="M6 11v4c0 1.7 2.7 3 6 3s6-1.3 6-3v-4M22 9v6"/>',
  award: '<circle cx="12" cy="8" r="5"/><path d="m8.5 12-1.5 9 5-3 5 3-1.5-9"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0V4Z"/><path d="M8 6H4v2a4 4 0 0 0 4 4M16 6h4v2a4 4 0 0 1-4 4M12 13v5M8 21h8M9 18h6"/>',
  medal: '<circle cx="12" cy="9" r="5"/><path d="m8 13-2 8 6-3 6 3-2-8"/>',
  star: '<path d="m12 2 3 6.2 6.8 1-4.9 4.8 1.2 6.8L12 17.6 5.9 20.8l1.2-6.8L2.2 9.2 9 8.2 12 2Z"/>',
  briefcase: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M2 12h20M10 12v2h4v-2"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
  spark: '<path d="m12 2 1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8L12 2Z"/>',
  palette: '<circle cx="12" cy="12" r="9"/><circle cx="8" cy="9" r="1"/><circle cx="14" cy="7" r="1"/><circle cx="17" cy="12" r="1"/><path d="M12 21a3 3 0 0 0 0-6c-1.5 0-2-1-1.5-2"/>',
  layers: '<path d="m12 2 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 17l9 5 9-5"/>',
  rocket: '<path d="M14 4c3-2 6-1 6-1s1 3-1 6l-5 5-4-4 5-5Z"/><path d="m10 10-4 1-2 3 5 1M14 14l-1 4-3 2-1-5M6 18l-2 2"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
  phone: '<path d="M6.6 3h3l1.3 5-2.3 1.4a15 15 0 0 0 6 6l1.4-2.3 5 1.3v3a2 2 0 0 1-2.2 2A17 17 0 0 1 4.6 5.2 2 2 0 0 1 6.6 3Z"/>',
  pin: '<path d="M20 10c0 5.5-8 11-8 11S4 15.5 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  arrow: '<path d="M7 17 17 7M7 7h10v10"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  edit: '<path d="m14.7 5.3 4 4M4 20l4.1-1 10.6-10.6a2.1 2.1 0 0 0-3-3L5 16l-1 4Z"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>'
};

const icon = (name, className = "icon") => `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ICONS.spark}</svg>`;
const ICON_OPTIONS = ["code", "palette", "layers", "server", "database", "tools", "globe", "briefcase", "chart", "spark", "rocket", "heart"];
const SOCIAL_ICON_OPTIONS = ["github", "linkedin", "facebook", "instagram", "x", "youtube", "telegram", "mail", "globe", "link"];

/* ---------------------------------------------------------
   State
   --------------------------------------------------------- */
let state = clone(DEFAULT_DATA);
let projectFilter = "All";
let adminTab = "profile";
let typingTimer = null;
let lightboxIndex = 0;
let lastFocusedElement = null;

/* Saved data may still use the old flat asset URLs; rewrite them so images
   and the CV keep working after the folder restructure. */
const LEGACY_ASSET_PATHS = [
  ["assets/projects/", "assets/images/projects/"],
  ["assets/gallery/", "assets/images/gallery/"],
  ["assets/KAO-NY-CV.pdf", "assets/docs/KAO-NY-CV.pdf"],
  ["assets/favicon.svg", "assets/images/favicon.svg"],
  ["assets/cover.jpg", "assets/images/cover.jpg"],
  ["assets/profile.jpg", "assets/images/profile1.jpg"],
  ["assets/profile1.jpg", "assets/images/profile1.jpg"]
];

function migrateAssetPaths(value) {
  let text = JSON.stringify(value);
  LEGACY_ASSET_PATHS.forEach(([from, to]) => {
    text = text.split(from).join(to);
  });
  return JSON.parse(text);
}

function loadData() {
  const base = clone(DEFAULT_DATA);
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const saved = migrateAssetPaths(JSON.parse(raw));
    if (!saved || typeof saved !== "object") return base;
    const merged = {
      ...base,
      ...saved,
      profile: {
        ...base.profile,
        ...(saved.profile || {}),
        socials: Array.isArray(saved.profile?.socials) ? saved.profile.socials : base.profile.socials
      }
    };
    Object.keys(base).forEach((key) => {
      if (Array.isArray(base[key]) && !Array.isArray(merged[key])) merged[key] = base[key];
    });
    return merged;
  } catch (error) {
    console.warn("Could not load saved portfolio data:", error);
    return base;
  }
}

function saveData() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (error) {
    console.error("Could not save portfolio data:", error);
    showToast("Could not save — browser storage may be full. Try a smaller image.", "error");
    return false;
  }
}

function showToast(message, type = "success") {
  if (!dom.toastRegion) return;
  const toast = document.createElement("div");
  toast.className = `toast${type === "error" ? " toast--error" : ""}`;
  const toastIcon = document.createElement("span");
  toastIcon.className = "toast-icon";
  toastIcon.textContent = type === "error" ? "!" : "✓";
  const copy = document.createElement("span");
  copy.textContent = message;
  toast.append(toastIcon, copy);
  dom.toastRegion.append(toast);
  window.setTimeout(() => {
    toast.classList.add("is-leaving");
    window.setTimeout(() => toast.remove(), 320);
  }, 3800);
}

/* ---------------------------------------------------------
   Dialogs and small helpers
   --------------------------------------------------------- */
function syncModalState() {
  document.body.classList.toggle("has-modal", Boolean(document.querySelector("dialog[open]")));
}

function openDialog(dialog) {
  if (!dialog) return;
  lastFocusedElement = document.activeElement;
  if (typeof dialog.showModal === "function") dialog.showModal();
  else dialog.setAttribute("open", "");
  syncModalState();
}

function closeDialog(dialog) {
  if (!dialog) return;
  if (typeof dialog.close === "function") dialog.close();
  else dialog.removeAttribute("open");
  syncModalState();
  if (lastFocusedElement && typeof lastFocusedElement.focus === "function" && !document.querySelector("dialog[open]")) {
    lastFocusedElement.focus({ preventScroll: true });
  }
}

function setupDialogs() {
  document.querySelectorAll("dialog").forEach((dialog) => {
    dialog.addEventListener("close", syncModalState);
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog && (dialog === dom.projectDialog || dialog === dom.lightbox)) closeDialog(dialog);
    });
  });
  document.addEventListener("click", (event) => {
    const closer = event.target.closest("[data-close-dialog]");
    if (closer) closeDialog(document.getElementById(closer.dataset.closeDialog));
  });
}

/* ---------------------------------------------------------
   Theme and navigation
   --------------------------------------------------------- */
function applyTheme(theme) {
  const nextTheme = theme === "light" ? "light" : "dark";
  document.documentElement.dataset.theme = nextTheme;
  localStorage.setItem(THEME_KEY, nextTheme);
  const isLight = nextTheme === "light";
  dom.themeToggle.setAttribute("aria-pressed", String(isLight));
  dom.themeToggle.setAttribute("aria-label", isLight ? "Switch to dark mode" : "Switch to light mode");
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = isLight ? "#f3f1e8" : "#070b0c";
}

function setupTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  applyTheme(saved || "dark");
  dom.themeToggle.addEventListener("click", () => {
    applyTheme(document.documentElement.dataset.theme === "light" ? "dark" : "light");
  });
}

function setupMenu() {
  const isMobile = () => window.matchMedia("(max-width: 900px)").matches;
  const setMenu = (open) => {
    dom.primaryNav.classList.toggle("is-open", open);
    dom.menuToggle.setAttribute("aria-expanded", String(open));
    dom.menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    document.body.classList.toggle("menu-open", open && isMobile());
    if (isMobile()) dom.primaryNav.inert = !open;
    else dom.primaryNav.inert = false;
  };
  dom.menuToggle.addEventListener("click", () => setMenu(!dom.primaryNav.classList.contains("is-open")));
  dom.primaryNav.addEventListener("click", (event) => {
    if (event.target.closest("a")) setMenu(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && dom.primaryNav.classList.contains("is-open")) setMenu(false);
  });
  window.addEventListener("resize", () => {
    if (!isMobile()) {
      dom.primaryNav.style.removeProperty("display");
      setMenu(false);
    } else if (!dom.primaryNav.classList.contains("is-open")) {
      dom.primaryNav.inert = true;
    }
  });
  if (isMobile()) dom.primaryNav.inert = true;
}

function setActiveNav() {
  const sections = [...document.querySelectorAll("main section[id]")];
  const links = [...document.querySelectorAll(".nav-link")];
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      links.forEach((link) => link.classList.toggle("is-active", link.getAttribute("href") === `#${entry.target.id}`));
    });
  }, { rootMargin: "-42% 0px -50% 0px", threshold: 0 });
  sections.forEach((section) => observer.observe(section));
}

/* ---------------------------------------------------------
   Profile binding and social links
   --------------------------------------------------------- */
function updateTextBindings() {
  document.querySelectorAll("[data-bind]").forEach((element) => {
    const key = element.dataset.bind;
    if (Object.prototype.hasOwnProperty.call(state.profile, key)) element.textContent = state.profile[key];
  });
}

function renderProfile() {
  updateTextBindings();
  const profile = state.profile;
  const fullName = profile.displayName || `${profile.firstName} ${profile.lastName}`.trim() || "KAO NY";
  const nameParts = fullName.trim().split(/\s+/);
  const first = nameParts.shift() || "KAO";
  const last = nameParts.join(" ") || "NY";
  if (dom.heroNameFirst) dom.heroNameFirst.textContent = first.toUpperCase();
  if (dom.heroNameLast) dom.heroNameLast.innerHTML = `${escapeHTML(last.toUpperCase())}<span class="accent-dot">.</span>`;
  document.querySelectorAll(".brand-word").forEach((element) => {
    element.innerHTML = `${escapeHTML(fullName.toLowerCase())}<span>.</span>`;
  });

  if (dom.heroPhoto && profile.photo) {
    dom.heroPhoto.onerror = () => {
      dom.heroPhoto.onerror = null;
      dom.heroPhoto.src = "assets/images/profile1.jpg";
    };
    dom.heroPhoto.src = profile.photo;
    dom.heroPhoto.alt = `Portrait of ${fullName}`;
  }
  if (dom.heroCover && profile.cover) {
    dom.heroCover.style.backgroundImage = `url("${String(profile.cover).replace(/"/g, '\\"')}")`;
  }
  if (dom.cvLink) {
    dom.cvLink.href = profile.cv || "assets/docs/KAO-NY-CV.pdf";
    dom.cvLink.setAttribute("download", profile.cv?.split("/").pop() || "KAO-NY-CV.pdf");
  }
  if (dom.contactEmailLink) dom.contactEmailLink.href = `mailto:${profile.email || ""}`;
  if (dom.contactPhoneLink) dom.contactPhoneLink.href = `tel:${profile.phoneHref || (profile.phone || "").replace(/[^\d+]/g, "")}`;
  document.title = `${fullName} — ${profile.major || "Portfolio"}`;
  const description = document.querySelector('meta[name="description"]');
  if (description) description.content = `The personal portfolio of ${fullName} — ${profile.major}. ${profile.tagline || ""}`;
}

function socialLinkHTML(social, labeled = false) {
  return `<a class="social-link" href="${escapeAttr(social.url || "#")}" target="_blank" rel="noopener" aria-label="${escapeAttr(social.label || "Social link")}" title="${escapeAttr(social.label || "Social link")}"${labeled ? ` data-label="${escapeAttr(social.label || "Link")}"` : ""}>${icon(social.icon || "link")}</a>`;
}

function renderSocials() {
  const socials = Array.isArray(state.profile.socials) ? state.profile.socials : [];
  const html = socials.map((social) => socialLinkHTML(social, false)).join("");
  const labeledHtml = socials.map((social) => socialLinkHTML(social, true)).join("");
  if (dom.heroSocials) { dom.heroSocials.innerHTML = html; dom.heroSocials.hidden = !socials.length; }
  if (dom.contactSocials) { dom.contactSocials.innerHTML = labeledHtml; dom.contactSocials.hidden = !socials.length; }
  if (dom.footerSocials) { dom.footerSocials.innerHTML = html; dom.footerSocials.hidden = !socials.length; }
}

function renderFacts() {
  if (!dom.factsList) return;
  const profile = state.profile;
  const phoneHref = profile.phoneHref || (profile.phone || "").replace(/[^\d+]/g, "");
  const facts = [
    ["Full name", `${profile.firstName || ""} ${profile.lastName || ""}`.trim()],
    ["Date of birth", profile.dob],
    ["Nationality", profile.nationality],
    ["Address", profile.address],
    ["Phone", `<a href="tel:${escapeAttr(phoneHref)}">${escapeHTML(profile.phone)}</a>`],
    ["Email", `<a href="mailto:${escapeAttr(profile.email)}">${escapeHTML(profile.email)}</a>`]
  ];
  dom.factsList.innerHTML = facts.map(([label, value]) => `<div class="fact"><dt>${escapeHTML(label)}</dt><dd>${value}</dd></div>`).join("");
}

/* ---------------------------------------------------------
   Hero statistics and typing
   --------------------------------------------------------- */
function renderStats() {
  if (!dom.heroStats) return;
  const stats = Array.isArray(state.stats) ? state.stats : [];
  dom.heroStats.innerHTML = stats.map((stat) => `<div class="hero-stat"><strong data-count="${Number(stat.value) || 0}" data-suffix="${escapeAttr(stat.suffix || "")}">0${escapeHTML(stat.suffix || "")}</strong><span>${escapeHTML(stat.label)}</span></div>`).join("");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const counters = dom.heroStats.querySelectorAll("[data-count]");
  if (reducedMotion || !("IntersectionObserver" in window)) {
    counters.forEach((counter) => { counter.textContent = `${counter.dataset.count}${counter.dataset.suffix || ""}`; });
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const counter = entry.target;
      observer.unobserve(counter);
      const target = Number(counter.dataset.count) || 0;
      const suffix = counter.dataset.suffix || "";
      const duration = 1100;
      const start = performance.now();
      const tick = (now) => {
        const progress = Math.min(1, (now - start) / duration);
        counter.textContent = `${Math.round(target * (1 - Math.pow(1 - progress, 3)))}${suffix}`;
        if (progress < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }, { threshold: 0.5 });
  counters.forEach((counter) => observer.observe(counter));
}

function startTypewriter() {
  if (!dom.typewriter) return;
  if (typingTimer) window.clearTimeout(typingTimer);
  const roles = Array.isArray(state.profile.roles) && state.profile.roles.length ? state.profile.roles : [state.profile.major || "Computer Science & Engineering"];
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    dom.typewriter.textContent = state.profile.major || roles[0];
    return;
  }
  let roleIndex = 0;
  let characterIndex = 0;
  let deleting = false;
  const type = () => {
    const role = roles[roleIndex % roles.length];
    if (!deleting) {
      characterIndex = Math.min(role.length, characterIndex + 1);
      dom.typewriter.textContent = role.slice(0, characterIndex);
      if (characterIndex === role.length) {
        deleting = true;
        typingTimer = window.setTimeout(type, 1700);
        return;
      }
      typingTimer = window.setTimeout(type, 65);
    } else {
      characterIndex = Math.max(0, characterIndex - 1);
      dom.typewriter.textContent = role.slice(0, characterIndex);
      if (characterIndex === 0) {
        deleting = false;
        roleIndex = (roleIndex + 1) % roles.length;
        typingTimer = window.setTimeout(type, 380);
        return;
      }
      typingTimer = window.setTimeout(type, 30);
    }
  };
  dom.typewriter.textContent = "";
  characterIndex = 0;
  deleting = false;
  typingTimer = window.setTimeout(type, 500);
}
/* ---------------------------------------------------------
   Education, skills, experience
   --------------------------------------------------------- */
function renderEducation() {
  if (!dom.educationList) return;
  const items = Array.isArray(state.education) ? state.education : [];
  dom.educationList.innerHTML = items.length ? items.map((item) => `
    <article class="timeline-item">
      <div class="timeline-year">${escapeHTML(item.period)}</div>
      <div class="timeline-body">
        <h3>${escapeHTML(item.institution)}</h3>
        <p class="timeline-place">${escapeHTML(item.degree)}</p>
        <p>${escapeHTML(item.description)}</p>
        ${Array.isArray(item.tags) && item.tags.length ? `<div class="tag-list">${item.tags.map((tag) => `<span class="tag">${escapeHTML(tag)}</span>`).join("")}</div>` : ""}
      </div>
    </article>`).join("") : '<div class="admin-empty">No education entries yet.</div>';
}

function renderCertificates() {
  if (!dom.certificateList) return;
  const items = Array.isArray(state.certificates) ? state.certificates : [];
  if (dom.certCount) dom.certCount.textContent = String(items.length).padStart(2, "0");
  dom.certificateList.innerHTML = items.length ? items.map((item) => `
    <div class="cert-item">
      <span class="cert-icon">${icon(item.icon || "award")}</span>
      <div>
        <h4>${escapeHTML(item.title)}</h4>
        <p>${escapeHTML(item.issuer)}</p>
      </div>
      <span class="cert-year">${escapeHTML(item.year)}</span>
    </div>`).join("") : '<div class="admin-empty">No certificates added yet.</div>';
}

function categoryIcon(category = "") {
  if (/front/i.test(category)) return "code";
  if (/back/i.test(category)) return "server";
  if (/data/i.test(category)) return "database";
  if (/tool|platform/i.test(category)) return "tools";
  return "spark";
}

let skillObserver = null;

function observeSkillCards() {
  if (!dom.skillsGrid) return;
  const cards = [...dom.skillsGrid.querySelectorAll(".skill-card")];
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
    cards.forEach((card) => card.classList.add("is-inview"));
    return;
  }
  if (!skillObserver) {
    skillObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-inview");
        skillObserver.unobserve(entry.target);
      });
    }, { threshold: 0.25 });
  }
  cards.forEach((card) => skillObserver.observe(card));
}

function renderSkills() {
  if (!dom.skillsGrid) return;
  const skills = Array.isArray(state.skills) ? state.skills : [];
  if (!skills.length) {
    dom.skillsGrid.innerHTML = '<div class="admin-empty">No skills added yet.</div>';
    return;
  }
  const preferred = ["Frontend", "Backend", "Database", "Tools & Platforms"];
  const categories = [...new Set(skills.map((skill) => skill.category).filter(Boolean))].sort((a, b) => {
    const aIndex = preferred.indexOf(a);
    const bIndex = preferred.indexOf(b);
    return (aIndex === -1 ? 99 : aIndex) - (bIndex === -1 ? 99 : bIndex);
  });
  dom.skillsGrid.innerHTML = categories.map((category) => {
    const categorySkills = skills.filter((skill) => skill.category === category);
    return `<article class="skill-card panel">
      <div class="skill-card-head">
        <div class="skill-card-title">
          <span class="skill-icon">${icon(categoryIcon(category))}</span>
          <h3>${escapeHTML(category)}</h3>
        </div>
        <span>${categorySkills.length} skills</span>
      </div>
      <div class="skill-list">
        ${categorySkills.map((skill) => {
          const level = clamp(skill.level, 0, 100);
          return `<div class="skill-row">
            <div class="skill-meta"><span class="skill-name">${escapeHTML(skill.name)}</span><span class="skill-value">${level}%</span></div>
            <div class="skill-track" role="progressbar" aria-label="${escapeAttr(skill.name)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${level}"><span class="skill-bar" style="--level:${level}%"></span></div>
          </div>`;
        }).join("")}
      </div>
    </article>`;
  }).join("");
  observeSkillCards();
}

function renderTools() {
  if (!dom.toolsList) return;
  const tools = Array.isArray(state.tools) ? state.tools : [];
  dom.toolsList.innerHTML = tools.length ? tools.map((tool) => `<span class="tool-chip">${escapeHTML(tool.name)}</span>`).join("") : '<span class="admin-empty">No tools added yet.</span>';
}

function renderExperience() {
  if (!dom.experienceList) return;
  const items = Array.isArray(state.experience) ? state.experience : [];
  dom.experienceList.innerHTML = items.length ? items.map((item) => `
    <article class="experience-item">
      <span class="experience-period">${escapeHTML(item.period)}</span>
      <div class="experience-role">
        <h4>${escapeHTML(item.role)} <span>· ${escapeHTML(item.company)}</span></h4>
        <p>${escapeHTML(item.description)}</p>
      </div>
      <span class="experience-location">${escapeHTML(item.location)}</span>
    </article>`).join("") : '<div class="admin-empty">No work experience added yet.</div>';
}

/* ---------------------------------------------------------
   Projects
   --------------------------------------------------------- */
function renderProjectFilters() {
  if (!dom.projectFilters) return;
  const projects = Array.isArray(state.projects) ? state.projects : [];
  const categories = ["All", ...new Set(projects.map((project) => project.category).filter(Boolean))];
  if (!categories.includes(projectFilter)) projectFilter = "All";
  dom.projectFilters.innerHTML = categories.map((category) => `<button class="filter-chip${category === projectFilter ? " is-active" : ""}" type="button" data-filter="${escapeAttr(category)}" aria-pressed="${category === projectFilter}">${escapeHTML(category)}</button>`).join("");
}

function projectCard(project, index) {
  const tech = Array.isArray(project.tech) ? project.tech : [];
  const image = project.image || "assets/images/projects/project-1.jpg";
  const links = [
    project.live ? `<a class="project-link" href="${escapeAttr(project.live)}" target="_blank" rel="noopener">Live demo <span aria-hidden="true">↗</span></a>` : "",
    project.source ? `<a class="project-link project-link--muted" href="${escapeAttr(project.source)}" target="_blank" rel="noopener">Source code <span aria-hidden="true">↗</span></a>` : ""
  ].filter(Boolean).join("");
  return `<article class="project-card" data-project-id="${escapeAttr(project.id)}">
    <div class="project-media">
      <img src="${escapeAttr(image)}" alt="${escapeAttr(project.title)} project preview" loading="lazy">
      <div class="project-badges">
        <span class="project-category">${escapeHTML(project.category)}</span>
        ${project.featured ? '<span class="project-featured">Featured</span>' : ""}
      </div>
      <span class="project-number">${String(index + 1).padStart(2, "0")}</span>
    </div>
    <div class="project-body">
      <h3 class="project-title">${escapeHTML(project.title)}</h3>
      <p class="project-desc">${escapeHTML(project.description)}</p>
      <div class="project-tech">${tech.map((item) => `<span>${escapeHTML(item)}</span>`).join("")}</div>
      <div class="project-links">
        ${links}
        <button class="project-open" type="button" data-project-open="${escapeAttr(project.id)}" aria-label="View details for ${escapeAttr(project.title)}">${icon("arrow")}</button>
      </div>
    </div>
  </article>`;
}

function renderProjects() {
  if (!dom.projectGrid) return;
  const projects = Array.isArray(state.projects) ? state.projects : [];
  const filtered = projectFilter === "All" ? projects : projects.filter((project) => project.category === projectFilter);
  dom.projectGrid.innerHTML = filtered.length ? filtered.map((project) => projectCard(project, projects.indexOf(project))).join("") : '<div class="admin-empty">No projects in this category yet.</div>';
  renderProjectFilters();
}

function openProjectDialog(projectId) {
  const project = (state.projects || []).find((item) => item.id === projectId);
  if (!project || !dom.projectDialogBody) return;
  const tech = Array.isArray(project.tech) ? project.tech : [];
  const links = [
    project.live ? `<a class="button button--primary button--small" href="${escapeAttr(project.live)}" target="_blank" rel="noopener">View live demo <span aria-hidden="true">↗</span></a>` : "",
    project.source ? `<a class="button button--outline button--small" href="${escapeAttr(project.source)}" target="_blank" rel="noopener">View source code <span aria-hidden="true">↗</span></a>` : ""
  ].filter(Boolean).join("");
  dom.projectDialogBody.innerHTML = `
    <div class="project-dialog-hero"><img src="${escapeAttr(project.image || "assets/images/projects/project-1.jpg")}" alt="${escapeAttr(project.title)} project preview"></div>
    <div class="project-dialog-content">
      <span class="project-category">${escapeHTML(project.category)}</span>
      <h2 id="project-dialog-title">${escapeHTML(project.title)}</h2>
      <p>${escapeHTML(project.description)}</p>
      <div class="project-dialog-tech">${tech.map((item) => `<span>${escapeHTML(item)}</span>`).join("")}</div>
      <div class="project-dialog-links">${links}</div>
    </div>`;
  openDialog(dom.projectDialog);
}

/* ---------------------------------------------------------
   More information and gallery
   --------------------------------------------------------- */
function renderAchievements() {
  if (!dom.achievementList) return;
  const items = Array.isArray(state.achievements) ? state.achievements : [];
  if (dom.achievementCount) dom.achievementCount.textContent = String(items.length).padStart(2, "0");
  dom.achievementList.innerHTML = items.length ? items.map((item) => `
    <article class="achievement-item">
      <span class="achievement-icon">${icon(item.icon || "trophy")}</span>
      <div>
        <h4>${escapeHTML(item.title)}</h4>
        <p>${escapeHTML(item.description)}</p>
      </div>
      <span class="achievement-year">${escapeHTML(item.year)}</span>
    </article>`).join("") : '<div class="admin-empty">No achievements added yet.</div>';
}

function renderServices() {
  if (!dom.serviceList) return;
  const items = Array.isArray(state.services) ? state.services : [];
  dom.serviceList.innerHTML = items.length ? items.map((item, index) => `
    <article class="service-card">
      <span class="service-number">${String(index + 1).padStart(2, "0")}</span>
      <span class="service-icon">${icon(item.icon || "spark")}</span>
      <h4>${escapeHTML(item.title)}</h4>
      <p>${escapeHTML(item.description)}</p>
    </article>`).join("") : '<div class="admin-empty">No services added yet.</div>';
}

function renderLanguages() {
  if (!dom.languageList) return;
  const items = Array.isArray(state.languages) ? state.languages : [];
  dom.languageList.innerHTML = items.length ? items.map((item) => {
    const percent = clamp(item.percent, 0, 100);
    return `<div class="language-item">
      <div class="language-ring" style="--p:${percent}" role="img" aria-label="${escapeAttr(item.name)}: ${percent} percent"><span>${percent}%</span></div>
      <div class="language-copy"><h4>${escapeHTML(item.name)}</h4><p>${escapeHTML(item.level)}</p></div>
    </div>`;
  }).join("") : '<div class="admin-empty">No languages added yet.</div>';
}

function renderHobbies() {
  if (!dom.hobbyList) return;
  const items = Array.isArray(state.hobbies) ? state.hobbies : [];
  dom.hobbyList.innerHTML = items.length ? items.map((item) => `<span class="hobby-chip"><span aria-hidden="true">${escapeHTML(item.emoji || "✦")}</span>${escapeHTML(item.name)}</span>`).join("") : '<span class="admin-empty">No hobbies added yet.</span>';
}

function renderGallery() {
  if (!dom.galleryGrid) return;
  const items = Array.isArray(state.gallery) ? state.gallery : [];
  dom.galleryGrid.innerHTML = items.length ? items.map((item, index) => `
    <figure class="gallery-item">
      <button type="button" data-gallery-index="${index}" aria-label="View photo: ${escapeAttr(item.alt || item.caption || "Gallery photo")}">
        <img src="${escapeAttr(item.image || "assets/images/gallery/gallery-1.jpg")}" alt="${escapeAttr(item.alt || "Personal gallery photo")}" loading="lazy">
        <figcaption class="gallery-caption">${escapeHTML(item.caption || item.alt || "")}</figcaption>
      </button>
    </figure>`).join("") : '<div class="admin-empty">No photos added yet.</div>';
}

function showLightbox(index) {
  const items = Array.isArray(state.gallery) ? state.gallery : [];
  if (!items.length) return;
  lightboxIndex = (index + items.length) % items.length;
  const item = items[lightboxIndex];
  dom.lightboxImage.src = item.image || "assets/images/gallery/gallery-1.jpg";
  dom.lightboxImage.alt = item.alt || "Personal gallery photo";
  dom.lightboxCaption.textContent = `${item.caption || item.alt || ""} — ${lightboxIndex + 1} / ${items.length}`;
  if (!dom.lightbox.open) openDialog(dom.lightbox);
}

/* ---------------------------------------------------------
   Reveal animations and scroll UI
   --------------------------------------------------------- */
let revealObserver = null;
let revealGuardReady = false;

function observeReveals() {
  const elements = document.querySelectorAll("[data-reveal]:not(.is-visible)");
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
    elements.forEach((element) => element.classList.add("is-visible"));
    return;
  }
  if (!revealObserver) {
    revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -5% 0px" });
  }
  elements.forEach((element) => revealObserver.observe(element));

  // Fast scrolls and anchor jumps can skip an element entirely; reveal anything
  // that has reached the viewport so no content stays invisible.
  if (!revealGuardReady) {
    revealGuardReady = true;
    let queued = false;
    window.addEventListener("scroll", () => {
      if (queued) return;
      queued = true;
      window.requestAnimationFrame(() => {
        queued = false;
        document.querySelectorAll("[data-reveal]:not(.is-visible)").forEach((element) => {
          if (element.getBoundingClientRect().top < window.innerHeight) element.classList.add("is-visible");
        });
      });
    }, { passive: true });
  }
}

function renderAll() {
  renderProfile();
  renderSocials();
  renderStats();
  renderFacts();
  renderEducation();
  renderCertificates();
  renderSkills();
  renderTools();
  renderExperience();
  renderProjectFilters();
  renderProjects();
  renderAchievements();
  renderServices();
  renderLanguages();
  renderHobbies();
  renderGallery();
  observeReveals();
}
/* ---------------------------------------------------------
   Content studio configuration
   --------------------------------------------------------- */
const PROFILE_FIELDS = [
  { key: "firstName", label: "First name", type: "text", required: true },
  { key: "lastName", label: "Last name", type: "text", required: true },
  { key: "displayName", label: "Display name", type: "text", required: true, full: true },
  { key: "major", label: "Major / headline", type: "text", required: true, full: true },
  { key: "roles", label: "Typing roles (comma separated)", type: "tags", full: true, placeholder: "Computer Science & Engineering, Frontend Developer" },
  { key: "tagline", label: "Short introduction", type: "textarea", full: true, required: true },
  { key: "availability", label: "Availability badge", type: "text", full: true },
  { key: "bio", label: "About — first paragraph", type: "textarea", full: true },
  { key: "bioSecondary", label: "About — second paragraph", type: "textarea", full: true },
  { key: "objective", label: "Career objective", type: "textarea", full: true },
  { key: "dob", label: "Date of birth", type: "text" },
  { key: "nationality", label: "Nationality", type: "text" },
  { key: "email", label: "Email address", type: "text", required: true },
  { key: "phone", label: "Phone number", type: "text" },
  { key: "address", label: "Address", type: "text", full: true },
  { key: "location", label: "Full location", type: "text" },
  { key: "locationShort", label: "Short location", type: "text" },
  { key: "cv", label: "CV file URL", type: "text", full: true },
  { key: "photo", label: "Profile photo", type: "image", full: true },
  { key: "cover", label: "Cover background", type: "image", full: true }
];

const COLLECTIONS = {
  education: {
    label: "Education",
    singular: "education entry",
    description: "Your university, school, and academic milestones.",
    itemLabel: (item) => item.institution,
    itemSub: (item) => item.degree,
    fields: [
      { key: "institution", label: "Institution", type: "text", required: true, full: true },
      { key: "degree", label: "Degree / programme", type: "text", required: true },
      { key: "period", label: "Period", type: "text", required: true },
      { key: "description", label: "Description", type: "textarea", full: true },
      { key: "tags", label: "Tags (comma separated)", type: "tags", full: true }
    ]
  },
  certificates: {
    label: "Certificates",
    singular: "certificate",
    description: "Professional certificates, courses, and qualifications.",
    itemLabel: (item) => item.title,
    itemSub: (item) => [item.issuer, item.year].filter(Boolean).join(" · "),
    fields: [
      { key: "title", label: "Certificate title", type: "text", required: true, full: true },
      { key: "issuer", label: "Issuer", type: "text", required: true },
      { key: "year", label: "Year", type: "text", required: true },
      { key: "icon", label: "Icon", type: "select", options: ICON_OPTIONS, default: "award" }
    ]
  },
  skills: {
    label: "Skills",
    singular: "skill",
    description: "Skill groups and proficiency levels shown as animated bars.",
    itemLabel: (item) => item.name,
    itemSub: (item) => `${item.category || "General"} · ${clamp(item.level, 0, 100)}%`,
    fields: [
      { key: "category", label: "Category", type: "text", required: true, placeholder: "Frontend, Backend, Database, Tools & Platforms" },
      { key: "name", label: "Skill name", type: "text", required: true },
      { key: "level", label: "Level (%)", type: "number", min: 0, max: 100, required: true, default: 80 }
    ]
  },
  tools: {
    label: "Tools",
    singular: "tool",
    description: "Software and technical tools that appear in the toolkit cloud.",
    itemLabel: (item) => item.name,
    itemSub: () => "Technical tool",
    fields: [{ key: "name", label: "Tool name", type: "text", required: true, full: true }]
  },
  experience: {
    label: "Experience",
    singular: "experience entry",
    description: "Internships, freelance work, leadership, and roles.",
    itemLabel: (item) => item.role,
    itemSub: (item) => [item.company, item.period].filter(Boolean).join(" · "),
    fields: [
      { key: "role", label: "Role", type: "text", required: true },
      { key: "company", label: "Company / organisation", type: "text", required: true },
      { key: "period", label: "Period", type: "text", required: true },
      { key: "location", label: "Location", type: "text" },
      { key: "description", label: "Description", type: "textarea", full: true }
    ]
  },
  projects: {
    label: "Projects",
    singular: "project",
    description: "Portfolio pieces with screenshots, technologies, and links.",
    itemLabel: (item) => item.title,
    itemSub: (item) => item.category,
    imageKey: "image",
    fields: [
      { key: "title", label: "Project title", type: "text", required: true },
      { key: "category", label: "Category", type: "text", required: true, placeholder: "Web App, Product Design, E-commerce" },
      { key: "description", label: "Description", type: "textarea", full: true, required: true },
      { key: "image", label: "Project image", type: "image", full: true },
      { key: "tech", label: "Technologies (comma separated)", type: "tags", full: true },
      { key: "live", label: "Live demo URL", type: "text", placeholder: "https://..." },
      { key: "source", label: "Source code URL", type: "text", placeholder: "https://github.com/..." },
      { key: "featured", label: "Show a Featured badge", type: "checkbox", full: true }
    ]
  },
  achievements: {
    label: "Achievements",
    singular: "achievement",
    description: "Awards, honours, and moments worth remembering.",
    itemLabel: (item) => item.title,
    itemSub: (item) => item.year,
    fields: [
      { key: "title", label: "Achievement title", type: "text", required: true, full: true },
      { key: "description", label: "Description", type: "textarea", full: true },
      { key: "year", label: "Year", type: "text" },
      { key: "icon", label: "Icon", type: "select", options: ICON_OPTIONS, default: "trophy" }
    ]
  },
  services: {
    label: "Services",
    singular: "service",
    description: "The services you can offer to clients and teams.",
    itemLabel: (item) => item.title,
    itemSub: (item) => item.description,
    fields: [
      { key: "title", label: "Service title", type: "text", required: true },
      { key: "icon", label: "Icon", type: "select", options: ICON_OPTIONS, default: "spark" },
      { key: "description", label: "Description", type: "textarea", full: true }
    ]
  },
  languages: {
    label: "Languages",
    singular: "language",
    description: "Languages you speak and your proficiency level.",
    itemLabel: (item) => item.name,
    itemSub: (item) => `${item.level || "Level"} · ${clamp(item.percent, 0, 100)}%`,
    fields: [
      { key: "name", label: "Language", type: "text", required: true },
      { key: "level", label: "Level label", type: "text", required: true, placeholder: "Native, Professional" },
      { key: "percent", label: "Percentage", type: "number", min: 0, max: 100, required: true, default: 80 }
    ]
  },
  hobbies: {
    label: "Hobbies",
    singular: "hobby",
    description: "Interests and hobbies outside of work.",
    itemLabel: (item) => item.name,
    itemSub: () => "Personal interest",
    fields: [
      { key: "name", label: "Hobby", type: "text", required: true },
      { key: "emoji", label: "Emoji", type: "text", placeholder: "🎧" }
    ]
  },
  gallery: {
    label: "Gallery",
    singular: "photo",
    description: "Personal photos shown in the masonry gallery.",
    itemLabel: (item) => item.caption || item.alt,
    itemSub: (item) => item.alt,
    imageKey: "image",
    fields: [
      { key: "image", label: "Photo", type: "image", full: true },
      { key: "alt", label: "Alt text (for accessibility)", type: "text", full: true, required: true },
      { key: "caption", label: "Caption", type: "text", full: true }
    ]
  },
  socials: {
    label: "Social links",
    singular: "social link",
    description: "Links shown in the hero, contact section, and footer.",
    itemLabel: (item) => item.label,
    itemSub: (item) => item.url,
    fields: [
      { key: "label", label: "Label", type: "text", required: true },
      { key: "icon", label: "Icon", type: "select", options: SOCIAL_ICON_OPTIONS, default: "link" },
      { key: "url", label: "URL", type: "text", required: true, full: true, placeholder: "https://..." }
    ]
  }
};

const ADMIN_TABS = [
  { id: "profile", label: "Profile" },
  { id: "education", label: "Education" },
  { id: "certificates", label: "Certificates" },
  { id: "skills", label: "Skills" },
  { id: "tools", label: "Tools" },
  { id: "experience", label: "Experience" },
  { id: "projects", label: "Projects" },
  { id: "achievements", label: "Achievements" },
  { id: "services", label: "Services" },
  { id: "languages", label: "Languages" },
  { id: "hobbies", label: "Hobbies" },
  { id: "gallery", label: "Gallery" },
  { id: "socials", label: "Social links" },
  { id: "messages", label: "Messages" }
];

function getCollection(type) {
  if (type === "socials") return Array.isArray(state.profile.socials) ? state.profile.socials : [];
  return Array.isArray(state[type]) ? state[type] : [];
}

function setCollection(type, items) {
  if (type === "socials") state.profile.socials = items;
  else state[type] = items;
}

/* ---------------------------------------------------------
   Dynamic form fields
   --------------------------------------------------------- */
function fieldValue(field, item) {
  const value = item[field.key];
  if (field.type === "tags") return Array.isArray(value) ? value.join(", ") : (value || "");
  if (field.type === "checkbox") return Boolean(value);
  return value ?? field.default ?? "";
}

function renderField(field, item) {
  const value = fieldValue(field, item);
  const full = field.full ? " field--full" : "";
  const required = field.required ? " required" : "";
  const placeholder = field.placeholder ? ` placeholder="${escapeAttr(field.placeholder)}"` : "";
  if (field.type === "textarea") {
    return `<label class="field${full}"><span>${escapeHTML(field.label)}</span><textarea name="${escapeAttr(field.key)}"${required}${placeholder}>${escapeHTML(value)}</textarea></label>`;
  }
  if (field.type === "select") {
    const options = (field.options || []).map((option) => {
      const optionValue = typeof option === "string" ? option : option.value;
      const optionLabel = typeof option === "string" ? option : option.label;
      return `<option value="${escapeAttr(optionValue)}"${String(value) === String(optionValue) ? " selected" : ""}>${escapeHTML(optionLabel)}</option>`;
    }).join("");
    return `<label class="field${full}"><span>${escapeHTML(field.label)}</span><select name="${escapeAttr(field.key)}"${required}>${options}</select></label>`;
  }
  if (field.type === "checkbox") {
    return `<label class="field field--full checkbox-field"><input type="checkbox" name="${escapeAttr(field.key)}"${value ? " checked" : ""}><span>${escapeHTML(field.label)}</span></label>`;
  }
  if (field.type === "image") {
    const source = value || "assets/images/favicon.svg";
    return `<div class="field${full}">
      <span>${escapeHTML(field.label)}</span>
      <div class="image-input">
        <img class="image-preview" data-preview-for="${escapeAttr(field.key)}" src="${escapeAttr(source)}" alt="">
        <div class="field">
          <input type="text" name="${escapeAttr(field.key)}" value="${escapeAttr(value)}" data-image-url placeholder="assets/images/photo.jpg or https://...">
          <input type="file" class="file-input" accept="image/*" data-image-file data-for="${escapeAttr(field.key)}" aria-label="Upload ${escapeAttr(field.label)}">
        </div>
      </div>
    </div>`;
  }
  const inputType = field.type === "number" ? "number" : "text";
  const min = field.min !== undefined ? ` min="${field.min}"` : "";
  const max = field.max !== undefined ? ` max="${field.max}"` : "";
  return `<label class="field${full}"><span>${escapeHTML(field.label)}</span><input type="${inputType}" name="${escapeAttr(field.key)}" value="${escapeAttr(value)}"${required}${placeholder}${min}${max}></label>`;
}

function renderFields(fields, item = {}) {
  return fields.map((field) => renderField(field, item)).join("");
}

function collectFormValues(fields, form) {
  const values = {};
  fields.forEach((field) => {
    const input = form.querySelector(`[name="${field.key}"]`);
    if (!input) return;
    if (field.type === "checkbox") {
      values[field.key] = input.checked;
      return;
    }
    const raw = input.value.trim();
    if (field.type === "tags") {
      values[field.key] = raw ? raw.split(",").map((part) => part.trim()).filter(Boolean) : [];
    } else if (field.type === "number") {
      values[field.key] = clamp(raw, field.min ?? 0, field.max ?? 100);
    } else {
      values[field.key] = raw;
    }
  });
  return values;
}

/* ---------------------------------------------------------
   Admin rendering
   --------------------------------------------------------- */
function renderAdmin() {
  if (!dom.adminTabs || !dom.adminMain) return;
  if (!ADMIN_TABS.some((tab) => tab.id === adminTab)) adminTab = "profile";
  dom.adminTabs.innerHTML = ADMIN_TABS.map((tab, index) => `<button class="admin-tab${tab.id === adminTab ? " is-active" : ""}" type="button" data-admin-tab="${tab.id}"${tab.id === adminTab ? ' aria-current="page"' : ""}><span>${String(index + 1).padStart(2, "0")}</span>${escapeHTML(tab.label)}</button>`).join("");

  if (adminTab === "profile") {
    renderProfileAdmin();
    return;
  }
  if (adminTab === "messages") {
    renderMessagesAdmin();
    return;
  }
  renderCollectionAdmin(adminTab);
}

function renderProfileAdmin() {
  dom.adminMain.innerHTML = `
    <div class="admin-section-head">
      <div><h3>Profile details</h3><p>Your name, headline, personal information, and imagery.</p></div>
    </div>
    <form class="admin-form" id="profile-form" novalidate>
      ${renderFields(PROFILE_FIELDS, state.profile)}
      <div class="admin-form-actions"><button class="button button--primary button--small" type="submit">Save profile</button></div>
    </form>`;
}

function renderCollectionAdmin(type) {
  const config = COLLECTIONS[type];
  if (!config) {
    dom.adminMain.innerHTML = '<div class="admin-empty">Unknown content type.</div>';
    return;
  }
  const items = getCollection(type);
  dom.adminMain.innerHTML = `
    <div class="admin-section-head">
      <div><h3>${escapeHTML(config.label)}</h3><p>${escapeHTML(config.description)}</p></div>
      <button class="button button--primary button--small" type="button" data-admin-add="${type}">${icon("plus")} Add ${escapeHTML(config.singular)}</button>
    </div>
    ${items.length ? `<div class="admin-list">${items.map((item) => {
      const thumb = config.imageKey && item[config.imageKey] ? `<img class="admin-item-thumb" src="${escapeAttr(item[config.imageKey])}" alt="">` : "";
      return `<div class="admin-item">
        ${thumb}
        <div class="admin-item-copy"><strong>${escapeHTML(config.itemLabel(item) || config.singular)}</strong><span>${escapeHTML(config.itemSub ? config.itemSub(item) : "")}</span></div>
        <div class="admin-item-actions">
          <button class="admin-mini-button" type="button" data-admin-edit="${type}" data-admin-id="${escapeAttr(item.id)}" aria-label="Edit ${escapeAttr(config.itemLabel(item) || config.singular)}">${icon("edit")}</button>
          <button class="admin-mini-button admin-mini-button--danger" type="button" data-admin-delete="${type}" data-admin-id="${escapeAttr(item.id)}" aria-label="Delete ${escapeAttr(config.itemLabel(item) || config.singular)}">${icon("trash")}</button>
        </div>
      </div>`;
    }).join("")}</div>` : '<div class="admin-empty">Nothing here yet. Use the button above to add your first entry.</div>'}`;
}

function formatMessageDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Saved message";
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function renderMessagesAdmin() {
  const messages = Array.isArray(state.messages) ? state.messages : [];
  dom.adminMain.innerHTML = `
    <div class="admin-section-head">
      <div><h3>Messages</h3><p>Contact form submissions saved on this device. Connect a backend endpoint to send them by email.</p></div>
    </div>
    ${messages.length ? `<div class="admin-list">${messages.map((message) => `
      <div class="admin-message">
        <div class="admin-message-head">
          <div><strong>${escapeHTML(message.subject || "No subject")}</strong><span> — ${escapeHTML(message.name)} &lt;${escapeHTML(message.email)}&gt;</span></div>
          <span>${escapeHTML(formatMessageDate(message.date))}</span>
        </div>
        <p>${escapeHTML(message.message)}</p>
        <button class="admin-mini-button admin-mini-button--danger" type="button" data-admin-delete="messages" data-admin-id="${escapeAttr(message.id)}" aria-label="Delete message" style="margin-top:.45rem">${icon("trash")}</button>
      </div>`).join("")}</div>` : '<div class="admin-empty">No messages yet. Submissions from the contact form will appear here.</div>'}`;
}

/* ---------------------------------------------------------
   Item editor
   --------------------------------------------------------- */
function openItemEditor(type, id = "") {
  const config = COLLECTIONS[type];
  if (!config) return;
  const items = getCollection(type);
  const item = id ? items.find((entry) => entry.id === id) : {};
  if (!item) return;
  dom.itemDialogEyebrow.textContent = config.label;
  dom.itemDialogTitle.textContent = id ? `Edit ${config.singular}` : `Add ${config.singular}`;
  dom.itemFormHint.textContent = "Images are stored in this browser.";
  dom.itemFormFields.innerHTML = renderFields(config.fields, item);
  dom.itemForm.dataset.type = type;
  dom.itemForm.dataset.id = id || "";
  openDialog(dom.itemDialog);
  window.setTimeout(() => {
    const firstInput = dom.itemForm.querySelector("input, textarea, select");
    if (firstInput) firstInput.focus({ preventScroll: true });
  }, 60);
}

function saveItem(event) {
  event.preventDefault();
  if (!dom.itemForm.reportValidity()) return;
  const type = dom.itemForm.dataset.type;
  const id = dom.itemForm.dataset.id;
  const config = COLLECTIONS[type];
  if (!config) return;
  const items = getCollection(type);
  const existingIndex = id ? items.findIndex((item) => item.id === id) : -1;
  const existing = existingIndex >= 0 ? items[existingIndex] : {};
  const values = collectFormValues(config.fields, dom.itemForm);
  const item = { ...existing, ...values, id: existing.id || uid() };
  if (existingIndex >= 0) items[existingIndex] = item;
  else items.unshift(item);
  setCollection(type, items);
  saveData();
  renderAll();
  renderAdmin();
  closeDialog(dom.itemDialog);
  showToast(`${config.singular.charAt(0).toUpperCase() + config.singular.slice(1)} saved.`);
}

function deleteItem(type, id) {
  const config = type === "messages" ? { singular: "message", label: "message" } : COLLECTIONS[type];
  if (!config) return;
  const items = type === "messages" ? state.messages : getCollection(type);
  const item = items.find((entry) => entry.id === id);
  const title = type === "messages" ? (item?.subject || "this message") : (config.itemLabel(item) || config.singular);
  if (!window.confirm(`Delete "${title}"? This cannot be undone.`)) return;
  const nextItems = items.filter((entry) => entry.id !== id);
  if (type === "messages") state.messages = nextItems;
  else setCollection(type, nextItems);
  saveData();
  renderAll();
  renderAdmin();
  showToast("Entry deleted.");
}

function saveProfile(event) {
  event.preventDefault();
  const form = event.target;
  if (!form.reportValidity()) return;
  const values = collectFormValues(PROFILE_FIELDS, form);
  values.phoneHref = (values.phone || "").replace(/[^\d+]/g, "");
  values.displayName = values.displayName || `${values.firstName} ${values.lastName}`.trim();
  state.profile = { ...state.profile, ...values };
  saveData();
  renderAll();
  renderAdmin();
  startTypewriter();
  showToast("Profile updated.");
}

/* ---------------------------------------------------------
   Image uploads
   --------------------------------------------------------- */
function readImageFile(file, callback) {
  if (!file || !file.type.startsWith("image/")) {
    showToast("Please choose an image file.", "error");
    return;
  }
  const reader = new FileReader();
  reader.onerror = () => showToast("Could not read that image.", "error");
  reader.onload = () => {
    const image = new Image();
    image.onerror = () => showToast("Could not load that image.", "error");
    image.onload = () => {
      const maxWidth = 1400;
      const maxHeight = 1400;
      const scale = Math.min(1, maxWidth / image.width, maxHeight / image.height);
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const context = canvas.getContext("2d");
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      callback(canvas.toDataURL("image/jpeg", 0.82));
    };
    image.src = reader.result;
  };
  reader.readAsDataURL(file);
}

function setupImageUploads() {
  document.addEventListener("change", (event) => {
    const fileInput = event.target.closest("[data-image-file]");
    if (!fileInput) return;
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;
    const key = fileInput.dataset.for;
    const form = fileInput.closest("form");
    const textInput = form?.querySelector(`[name="${key}"]`);
    const preview = form?.querySelector(`[data-preview-for="${key}"]`);
    readImageFile(file, (dataUrl) => {
      if (textInput) textInput.value = dataUrl;
      if (preview) preview.src = dataUrl;
      showToast("Image ready — save to apply it.");
    });
  });
  document.addEventListener("input", (event) => {
    const input = event.target.closest("[data-image-url]");
    if (!input) return;
    const form = input.closest("form");
    const preview = form?.querySelector(`[data-preview-for="${input.name}"]`);
    if (preview) preview.src = input.value.trim() || "assets/images/favicon.svg";
  });
}
/* ---------------------------------------------------------
   Events: admin studio, projects, gallery, contact
   --------------------------------------------------------- */
function setupAdminEvents() {
  document.querySelectorAll("[data-admin-open]").forEach((button) => {
    button.addEventListener("click", () => {
      renderAdmin();
      openDialog(dom.adminDialog);
    });
  });

  dom.adminTabs.addEventListener("click", (event) => {
    const tab = event.target.closest("[data-admin-tab]");
    if (!tab) return;
    adminTab = tab.dataset.adminTab;
    renderAdmin();
  });

  dom.adminMain.addEventListener("click", (event) => {
    const addButton = event.target.closest("[data-admin-add]");
    if (addButton) {
      openItemEditor(addButton.dataset.adminAdd);
      return;
    }
    const editButton = event.target.closest("[data-admin-edit]");
    if (editButton) {
      openItemEditor(editButton.dataset.adminEdit, editButton.dataset.adminId);
      return;
    }
    const deleteButton = event.target.closest("[data-admin-delete]");
    if (deleteButton) deleteItem(deleteButton.dataset.adminDelete, deleteButton.dataset.adminId);
  });

  dom.adminMain.addEventListener("submit", (event) => {
    if (event.target.id === "profile-form") saveProfile(event);
  });

  dom.itemForm.addEventListener("submit", saveItem);

  dom.adminReset.addEventListener("click", () => {
    if (!window.confirm("Reset every section back to the original demo content? Your local edits will be removed.")) return;
    localStorage.removeItem(STORAGE_KEY);
    state = clone(DEFAULT_DATA);
    projectFilter = "All";
    adminTab = "profile";
    renderAll();
    renderAdmin();
    startTypewriter();
    showToast("Demo content restored.");
  });
}

function setupProjectEvents() {
  dom.projectFilters.addEventListener("click", (event) => {
    const button = event.target.closest("[data-filter]");
    if (!button) return;
    projectFilter = button.dataset.filter;
    renderProjects();
  });

  dom.projectGrid.addEventListener("click", (event) => {
    const detailButton = event.target.closest("[data-project-open]");
    if (detailButton) {
      openProjectDialog(detailButton.dataset.projectOpen);
      return;
    }
    if (event.target.closest("a")) return;
    const card = event.target.closest("[data-project-id]");
    if (card) openProjectDialog(card.dataset.projectId);
  });
}

function setupGalleryEvents() {
  dom.galleryGrid.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-gallery-index]");
    if (trigger) showLightbox(Number(trigger.dataset.galleryIndex));
  });
  dom.lightboxPrev.addEventListener("click", () => showLightbox(lightboxIndex - 1));
  dom.lightboxNext.addEventListener("click", () => showLightbox(lightboxIndex + 1));
  document.addEventListener("keydown", (event) => {
    if (!dom.lightbox.open) return;
    if (event.key === "ArrowLeft") showLightbox(lightboxIndex - 1);
    if (event.key === "ArrowRight") showLightbox(lightboxIndex + 1);
  });
}

/* ---------------------------------------------------------
   Contact form
   --------------------------------------------------------- */
function setupContactForm() {
  if (!dom.contactForm) return;
  const validators = {
    name: (value) => value.length >= 2 || "Please enter your name.",
    email: (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) || "Please enter a valid email address.",
    subject: (value) => value.length >= 3 || "Please add a subject.",
    message: (value) => value.length >= 10 || "Please write a message of at least 10 characters."
  };

  const setError = (name, message) => {
    const input = dom.contactForm.elements.namedItem(name);
    const field = input?.closest(".field");
    const error = dom.contactForm.querySelector(`[data-error-for="${name}"]`);
    if (!input || !field || !error) return;
    field.classList.toggle("is-invalid", Boolean(message));
    input.setAttribute("aria-invalid", message ? "true" : "false");
    error.textContent = message || "";
  };

  const clearErrors = () => Object.keys(validators).forEach((name) => setError(name, ""));

  dom.contactForm.addEventListener("input", (event) => {
    const input = event.target.closest("input, textarea");
    if (input && validators[input.name]) setError(input.name, "");
  });

  dom.contactForm.addEventListener("submit", (event) => {
    event.preventDefault();
    clearErrors();
    const values = {};
    let firstInvalid = null;
    Object.keys(validators).forEach((name) => {
      const input = dom.contactForm.elements.namedItem(name);
      const value = (input?.value || "").trim();
      values[name] = value;
      const result = validators[name](value);
      if (result !== true) {
        setError(name, String(result));
        if (!firstInvalid) firstInvalid = input;
      }
    });
    if (firstInvalid) {
      firstInvalid.focus();
      dom.formStatus.textContent = "Please check the highlighted fields.";
      return;
    }

    const message = {
      id: uid(),
      name: values.name,
      email: values.email,
      subject: values.subject,
      message: values.message,
      date: new Date().toISOString()
    };
    state.messages.unshift(message);
    saveData();
    dom.formStatus.textContent = "Message saved. Opening your email app…";
    showToast("Message ready — your email app should open.");
    const body = `From: ${values.name} <${values.email}>\n\n${values.message}`;
    const mailto = `mailto:${state.profile.email || ""}?subject=${encodeURIComponent(values.subject)}&body=${encodeURIComponent(body)}`;
    dom.contactForm.reset();
    window.setTimeout(() => {
      window.location.href = mailto;
    }, 650);
  });
}

/* ---------------------------------------------------------
   Scroll, time, and local clock
   --------------------------------------------------------- */
function updateLocalTime() {
  if (!dom.localTime) return;
  try {
    dom.localTime.textContent = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Phnom_Penh",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false
    }).format(new Date());
  } catch (error) {
    dom.localTime.textContent = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
}

function setupScrollUI() {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let ticking = false;
  const update = () => {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    if (dom.scrollProgress) dom.scrollProgress.style.width = `${scrollable > 0 ? (scrollTop / scrollable) * 100 : 0}%`;
    if (dom.header) dom.header.classList.toggle("is-scrolled", scrollTop > 24);
    if (!reducedMotion && dom.heroCover) dom.heroCover.style.transform = `translate3d(0, ${scrollTop * 0.14}px, 0) scale(1.05)`;
    ticking = false;
  };
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(update);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  update();
}

/* ---------------------------------------------------------
   Boot
   --------------------------------------------------------- */
function init() {
  state = loadData();
  setupTheme();
  setupMenu();
  setupDialogs();
  setupImageUploads();
  setupAdminEvents();
  setupProjectEvents();
  setupGalleryEvents();
  setupContactForm();
  setupScrollUI();
  setActiveNav();
  renderAll();
  startTypewriter();
  updateLocalTime();
  window.setInterval(updateLocalTime, 30000);
  if (dom.year) dom.year.textContent = String(new Date().getFullYear());
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();
