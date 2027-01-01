"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { PROJECT_CATEGORIES, WEB_PROJECTS } from "@/data/portfolio";
import { ExternalLinkIcon } from "@/components/Icons";

const PAGE_SIZE = 6;

function CardMedia({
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
      if (fine.matches && !reduced.matches) el.play().catch(() => {});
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

  return <img loading="lazy" decoding="async" src={image} alt={title} />;
}

export default function PortfolioClient({
  projects = WEB_PROJECTS,
  categories = PROJECT_CATEGORIES,
  initialQuery = "",
}: {
  projects?: typeof WEB_PROJECTS;
  categories?: typeof PROJECT_CATEGORIES;
  initialQuery?: string;
}) {
  const [liveProjects, setLiveProjects] = useState(projects);
  const [liveCategories, setLiveCategories] = useState(categories);
  const [searchInput, setSearchInput] = useState(initialQuery);
  const [appliedQuery, setAppliedQuery] = useState(initialQuery);
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    let active = true;
    fetch("/api/portfolio", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (Array.isArray(data.projects)) {
          setLiveProjects(data.projects as typeof WEB_PROJECTS);
        }
        if (Array.isArray(data.categories)) {
          setLiveCategories(data.categories as typeof PROJECT_CATEGORIES);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const categoryMap = useMemo(() => {
    const map = new Map<string, string>();
    liveCategories.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [liveCategories]);

  const filtered = useMemo(() => {
    const q = appliedQuery.trim().toLowerCase();
    return liveProjects.filter((project) => {
      if (category === "uncategorized") {
        if (project.categoryId && categoryMap.has(project.categoryId)) {
          return false;
        }
      } else if (category && project.categoryId !== category) {
        return false;
      }

      if (!q) return true;
      const haystack = [
        project.title,
        project.name,
        project.description,
        ...project.tags,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [appliedQuery, category, categoryMap, liveProjects]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAppliedQuery(searchInput.slice(0, 200));
    setPage(1);
  };

  const handleReset = () => {
    setSearchInput("");
    setAppliedQuery("");
    setCategory("");
    setPage(1);
  };

  return (
    <section className="work-section portfolio-section" id="work">
      <h1 className="section-title portfolio-heading">PROJECTS</h1>

      <form className="portfolio-filters" onSubmit={handleSubmit}>
        <label htmlFor="projectSearch">
          Search projects
          <input
            id="projectSearch"
            type="search"
            maxLength={200}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by title, description or technology"
          />
        </label>

        <label htmlFor="categoryFilter">
          Category
          <select
            id="categoryFilter"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All categories</option>
            {liveCategories.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
            <option value="uncategorized">Uncategorized</option>
          </select>
        </label>

        <button type="submit" className="btn btn-primary public-motion-button">
          <span className="fill cursor-fill-layer" aria-hidden="true" />
          <span className="public-button__content">Apply filters</span>
        </button>

        <button
          type="button"
          className="filter-reset public-motion-button"
          onClick={handleReset}
        >
          <span className="fill cursor-fill-layer" aria-hidden="true" />
          <span className="public-button__content">Reset</span>
        </button>
      </form>

      <p className="portfolio-count" role="status">
        {filtered.length} project{filtered.length === 1 ? "" : "s"} found · Page{" "}
        {safePage} of {totalPages}
      </p>

      {pageItems.length === 0 ? (
        <p className="projects-empty">
          {appliedQuery !== "" || category !== ""
            ? "No matching projects. Try a different search or reset the filters."
            : "New projects are coming soon."}
        </p>
      ) : (
        <div className="portfolio-grid">
          {pageItems.map((project) => (
            <article key={project.id} className="work-item portfolio-card">
              <div className="work-info">
                <span className="work-tag">
                  {categoryMap.get(project.categoryId) ?? "Uncategorized"}
                </span>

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
                  {project.tags.map((tag, idx) => (
                    <Fragment key={`${project.id}-${tag}`}>
                      {idx > 0 && <span>/</span>}
                      <span>{tag}</span>
                    </Fragment>
                  ))}
                </div>
              </div>

              <div className="work-mockup">
                <CardMedia
                  video={project.video}
                  image={project.image}
                  title={project.title}
                />
              </div>
            </article>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <nav className="portfolio-pagination" aria-label="Portfolio pages">
          {safePage > 1 && (
            <button
              type="button"
              className="pagination-btn"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              ← Previous
            </button>
          )}
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
            <button
              key={num}
              type="button"
              className="pagination-btn"
              aria-current={num === safePage ? "page" : undefined}
              onClick={() => setPage(num)}
            >
              {num}
            </button>
          ))}
          {safePage < totalPages && (
            <button
              type="button"
              className="pagination-btn"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next →
            </button>
          )}
        </nav>
      )}
    </section>
  );
}
