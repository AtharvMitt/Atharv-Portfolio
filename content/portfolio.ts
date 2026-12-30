import { z } from "zod";

const text = (max: number) => z.string().trim().min(1).max(max);
const link = z.url({ protocol: /^https$/ }).max(2048);
const project = z.object({
  title: text(120),
  description: text(2500),
  url: link,
});

export const portfolioSchema = z.object({
  projects: z.array(project.extend({
    illustration: z.enum(["market", "panels", "rain"]),
    category: text(100),
    stack: z.array(text(60)).min(1).max(25),
    linkText: text(60),
    demo: link.optional(),
  })).min(1).max(20),
  otherProjects: z.array(project).max(50),
  experience: z.array(z.object({
    company: text(120),
    role: text(160),
    dates: text(100),
    description: text(2500),
  })).min(1).max(40),
});

export type Portfolio = z.infer<typeof portfolioSchema>;

// The same content seeds an empty database and keeps the site readable during outages.
export const defaultPortfolio: Portfolio = {
  projects: [
    {
      title: "PES Hub",
      illustration: "market",
      category: "Campus marketplace",
      description:
        "I built a marketplace where 400+ PES students could trade textbooks, find lost items and message each other. When images started eating into our 5 GB limit on Supabase, I put a Cloudflare cache in front of them.",
      stack: ["Next.js", "React", "Supabase", "Cloudflare"],
      url: "https://github.com/AtharvMitt/PES-Hub",
      linkText: "Project overview",
    },
    {
      title: "Panel Arranger",
      illustration: "panels",
      category: "Design tool",
      description:
        "How many panels can you cut from one sheet of wood? I built a layout tool for architects and designers to try different cuts. Panels snap to edges, never overlap and stay put when you close the tab.",
      stack: ["React", "Vite", "JavaScript"],
      url: "https://github.com/AtharvMitt/panel-arrangerr",
      demo: "https://panel-arrangerr.vercel.app/",
      linkText: "Source code",
    },
    {
      title: "Flood Predictor",
      illustration: "rain",
      category: "IBM Datathon",
      description:
        "The same downpour can leave one neighbourhood dry and another underwater. I built a map of Bengaluru that estimates flood risk ward by ward, combining live forecasts with past rainfall and local drainage capacity.",
      stack: ["Python", "Open-Meteo", "OpenWeatherMap"],
      url: "https://github.com/AtharvMitt/flood-predictor",
      linkText: "Source code",
    },
  ],
  otherProjects: [
    {
      title: "PesEAT",
      description: "Pre-order lunch and choose a pickup slot at the campus canteen.",
      url: "https://github.com/AtharvMitt/peseat",
    },
    {
      title: "Hostel Portal",
      description: "A shared dashboard for leave requests, laundry and maintenance.",
      url: "https://github.com/AtharvMitt/hostel",
    },
    {
      title: "Pomodoro Blocker",
      description: "A browser extension that filters distracting YouTube videos during study sessions.",
      url: "https://github.com/AtharvMitt/pomodoro-blocker-extension",
    },
  ],
  experience: [
    {
      company: "ToneTag",
      role: "Full-stack Developer Intern",
      dates: "Jun 2026 - Jul 2026",
      description:
        "I worked on payment features in Ruby on Rails, from backend APIs to server-rendered pages. I also implemented transaction checks using signed and encrypted tokens.",
    },
    {
      company: "ProAlgo Capital",
      role: "Quantitative Developer Intern",
      dates: "Jan 2026 - May 2026",
      description:
        "I built a trading system that went into production managing over ₹1 crore in deployed capital. I collected market data, built the backtesting engine and deployed automated tick-by-tick trading on AWS EC2.",
    },
    {
      company: "myresQR.life",
      role: "Full-stack Developer Intern",
      dates: "Jun 2025 - Aug 2025",
      description:
        "I connected a React admin panel to PostgreSQL through Django APIs, improved QR code generation for dealers and added live translation across 10+ languages.",
    },
  ],
};
