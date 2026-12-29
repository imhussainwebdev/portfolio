"use client";

import Link from "next/link";
import { Fragment, useEffect, useRef, useState } from "react";
import { WEB_PROJECTS } from "@/data/portfolio";
import { ExternalLinkIcon } from "@/components/Icons";

function ProjectMedia({
  video,
  image,
  title,
}: {
  video: string;
  image: string;
  title: string;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;

    const fine = window.matchMedia("(hover:hover) and (pointer:fine)");
    const reduced = window.matchMedia("(prefers-reduced-motion:reduce)");

    const onEnter = () => {
      if (fine.matches && !reduced.matches) {
        el.play().catch(() => {});
      }
    };
    const onLeave = () => {
      if (fine.matches) el.pause();
    };

    el.addEventListener("mouseenter", onEnter);
    el.addEventListener("mouseleave", onLeave);

    let observer: IntersectionObserver | null = null;
    if ("IntersectionObserver" in window) {
      observer = new IntersectionObserver((entries) => {
        if (!entries[0]?.isIntersecting) el.pause();
      });
      observer.observe(el);
    }

    return () => {
      el.removeEventListener("mouseenter", onEnter);
      el.removeEventListener("mouseleave", onLeave);
      observer?.disconnect();
    };
  }, []);

  if (video) {
    return (
      <video
        ref={videoRef}
        src={video}
        poster={image || undefined}
        muted
        loop
        playsInline
        preload="none"
        controls
      />
    );
  }

  return (
    <img loading="lazy" decoding="async" src={image} alt={title} />
  );
}

export default function WorkSection({
  projects = WEB_PROJECTS,
}: {
  projects?: typeof WEB_PROJECTS;
}) {
  const [liveProjects, setLiveProjects] = useState(projects);

  useEffect(() => {
    let active = true;
    fetch("/api/portfolio", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data || !Array.isArray(data.projects)) return;
        const featuredIds = Array.isArray(data.settings?.featuredIds)
          ? new Set<string>(data.settings.featuredIds)
          : null;
        if (!featuredIds) return;
        setLiveProjects(
          (data.projects as typeof WEB_PROJECTS).filter((p) =>
            featuredIds.has(p.id)
          )
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="work-section" id="work">
      <h2 className="section-title">OUR PROJECTS</h2>

      {liveProjects.length === 0 ? (
        <p className="projects-empty">New projects are coming soon.</p>
      ) : (
        liveProjects.map((project, index) => {
          const isReverse = index % 2 === 1;
          return (
            <div
              key={project.id}
              className={`work-item${isReverse ? " reverse" : ""}`}
            >
              <div className="work-info">
                <span className="work-tag">{project.name}</span>
                <h3>
                  {project.link ? (
                    <a
                      href={project.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="project-link-hover"
                    >
                      {project.title}{" "}
                      <ExternalLinkIcon className="inline-ext-icon" />
                    </a>
                  ) : (
                    project.title
                  )}
                </h3>

                {project.link && (
                  <a
                    className="project-live public-motion-button"
                    href={project.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Open ${project.title} live in a new tab`}
                  >
                    <span className="fill cursor-fill-layer" aria-hidden="true" />
                    <span className="public-button__content">
                      Live <span aria-hidden="true">↗</span>
                    </span>
                  </a>
                )}

                <p>{project.description}</p>

                <div className="work-category-tags">
                  {project.tags.map((tag, tagIdx) => (
                    <Fragment key={`${project.id}-${tag}`}>
                      {tagIdx > 0 && <span>/</span>}
                      <span>{tag}</span>
                    </Fragment>
                  ))}
                </div>
              </div>

              <div className="work-mockup">
                <ProjectMedia
                  video={project.video}
                  image={project.image}
                  title={project.title}
                />
              </div>
            </div>
          );
        })
      )}

      <div className="services-footer">
        <Link
          href="/portfolio"
          className="btn btn-outline public-motion-button"
        >
          <span className="fill cursor-fill-layer" aria-hidden="true" />
          <span className="public-button__content">View All Works</span>
        </Link>
      </div>
    </section>
  );
}
