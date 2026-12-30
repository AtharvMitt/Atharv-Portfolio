import { connection } from "next/server";
import { apiOrigin } from "@/api/config";
import { ContactForm } from "@/components/ContactForm";
import { Desk } from "@/components/Desk";
import { Header } from "@/components/Header";
import { Arrow } from "@/components/Marks";
import { Experience, Work } from "@/components/Work";
import { defaultPortfolio, portfolioSchema } from "@/content/portfolio";
import { profile } from "@/content/profile";

const tools = ["Python", "React", "Next.js", "Node.js", "PostgreSQL", "C++", "Django", "MongoDB", "Docker", "AWS", "JavaScript", "Express"];
const socials = { GitHub: profile.github, LinkedIn: profile.linkedin, LeetCode: profile.leetcode };

async function loadPortfolio() {
  try {
    const response = await fetch(`${apiOrigin}/api/portfolio`, {
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    if (response.ok) return portfolioSchema.parse(await response.json());
  } catch {
    console.warn("Portfolio API unavailable. Rendering local content.");
  }
  return defaultPortfolio;
}

function Hero() {
  return (
    <>
      <section className="wrap hero" aria-labelledby="name">
        <div className="intro">
          <div className="greeting">
            <span>Hey, I&rsquo;m</span>
            <svg aria-hidden="true" viewBox="0 0 100 50" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 22C31-2 74 4 87 41M68 34l20 9 6-22" />
            </svg>
          </div>
          <h1 id="name">Atharv<br />Mittal<span className="period" /></h1>
          <p className="bio">
            A <strong>full-stack &amp; quant developer<svg viewBox="0 0 302 13" preserveAspectRatio="none" aria-hidden="true">
              <path d="M1 8Q102-3 239 4l59 4q5 1 1 3C205 6 101 5 4 12Z" fill="currentColor" />
            </svg></strong> studying computer science at PES&nbsp;University, Bengaluru.
          </p>
          <div className="hero-actions">
            <a className="button" href="#work">View my work <Arrow direction="down" /></a>
            <a className="text-link" href={profile.resume} target="_blank" rel="noreferrer">
              R&eacute;sum&eacute; <Arrow />
            </a>
          </div>
        </div>
        <Desk />
      </section>
      <div className="ribbon">
        <span className="sr-only">Tools and languages: {tools.join(", ")}.</span>
        <div className="ribbon-track" aria-hidden="true">
          {[0, 1].map((i) => (
            <div key={i}>{tools.map((tool) => <span key={tool}>{tool}</span>)}</div>
          ))}
        </div>
      </div>
    </>
  );
}

function About() {
  return (
    <section id="about" className="wrap section two-col" aria-labelledby="about-title">
      <h2 id="about-title">About me<span className="period" /></h2>
      <div className="about-copy">
        <p className="lead">
          I like building things that make a small part of someone&rsquo;s day a little easier.
        </p>
        <p>
          Take the queue at our college canteen. I kept wondering why we couldn&rsquo;t order
          lunch before class ended and just pick it up on the way out. That idea became PesEAT.
        </p>
        <p>
          That&rsquo;s what keeps me coming back to programming. I notice something that could
          work better, build a first version, and learn what I missed when someone else tries it.
        </p>
        <p>
          I&rsquo;m studying computer science at PES University in Bengaluru, graduating in 2028.
          On campus, I&rsquo;m part of PES Open Source, The Embrione and the Google Developer
          Student Club. I also helped run Kodikon 5.0.
        </p>
        <a className="text-link" href={profile.resume} rel="noreferrer" target="_blank">
          Read my r&eacute;sum&eacute; <Arrow />
        </a>
      </div>
    </section>
  );
}

function Contact() {
  return (
    <footer id="contact">
      <div className="wrap">
        <div className="contact-grid">
          <div>
            <h2>Let&rsquo;s talk<span className="period" /></h2>
            <p>I&rsquo;m open to full-time roles and internships in software engineering and quantitative development.</p>
            <a className="contact-link" href={`mailto:${profile.email}`}>{profile.email} <Arrow /></a>
            <a className="contact-link" href={`tel:${profile.phone.replaceAll(" ", "")}`}>{profile.phone} <Arrow /></a>
          </div>
          <ContactForm />
        </div>
        <div className="footer-links">
          <span>&copy; {new Date().getFullYear()} Atharv Mittal</span>
          <div>
            {Object.entries(socials).map(([label, url]) => (
              <a key={label} href={url} target="_blank" rel="noreferrer">{label} <Arrow /></a>
            ))}
          </div>
          <a href="#top">Back to top <Arrow direction="up" /></a>
        </div>
      </div>
    </footer>
  );
}

export default async function Page() {
  await connection();
  const { projects, otherProjects, experience } = await loadPortfolio();
  return (
    <div id="top">
      <a className="skip" href="#main">Skip to content</a>
      <Header />
      <main id="main">
        <Hero />
        <Work projects={projects} otherProjects={otherProjects} />
        <Experience experience={experience} />
        <About />
      </main>
      <Contact />
    </div>
  );
}
