import Image from "next/image";
import type { CSSProperties } from "react";
import type { Portfolio } from "@/content/portfolio";
import { profile } from "@/content/profile";
import { Arrow } from "./Marks";

export function Work({ projects, otherProjects }: Pick<Portfolio, "projects" | "otherProjects">) {
  return (
    <section id="work" className="wrap section work" aria-labelledby="work-title">
      <div className="section-head">
        <h2 id="work-title">Selected work<span className="period" /></h2>
        <a className="text-link" href={profile.github} target="_blank" rel="noreferrer">
          All on GitHub <Arrow />
        </a>
      </div>
      <div className="projects">
        {projects.map((project, index) => (
          <article className="project" key={project.title} style={{ "--order": index } as CSSProperties}>
            <div className="project-copy">
              <div className="project-caption">
                <span>{String(index + 1).padStart(2, "0")}</span> {project.category}
              </div>
              <h3>{project.title}</h3>
              <p>{project.description}</p>
              <ul className="stack" aria-label="Technologies">
                {project.stack.map((tool) => <li key={tool}>{tool}</li>)}
              </ul>
              <div className="project-links">
                {project.demo && (
                  <a className="text-link" href={project.demo} target="_blank" rel="noreferrer">
                    Try it live <Arrow />
                  </a>
                )}
                <a className="text-link" target="_blank" rel="noreferrer" href={project.url}>
                  {project.linkText} <Arrow />
                </a>
              </div>
            </div>
            <div className={`poster ${project.illustration}`}>
              <Image src={`/${project.illustration}.svg`} alt="" width={460} height={340} loading="eager" unoptimized />
            </div>
          </article>
        ))}
      </div>
      {otherProjects.length > 0 && (
        <div className="more-projects">
          <h3>More projects</h3>
          {otherProjects.map((project) => (
            <a key={project.title} href={project.url} target="_blank" rel="noreferrer">
              <strong>{project.title}</strong>
              <span>{project.description}</span>
              <Arrow />
            </a>
          ))}
        </div>
      )}
    </section>
  );
}

export function Experience({ experience }: Pick<Portfolio, "experience">) {
  return (
    <section id="experience" className="wrap section two-col" aria-labelledby="experience-title">
      <h2 id="experience-title">Experience</h2>
      <ol className="timeline">
        {experience.map((job) => (
          <li key={job.company}>
            <span className="dates">{job.dates.replace(" - ", " \u2013 ")}</span>
            <h3>{job.company}</h3>
            <strong>{job.role}</strong>
            <p>{job.description}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
