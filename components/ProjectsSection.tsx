"use client";

import { useRef, useState } from "react";
import { PROJECTS } from "@/data/portfolio";
import { playMechanicalClick } from "@/lib/audio";

export default function ProjectsSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [imgLoaded, setImgLoaded] = useState(true);
  const [imgError, setImgError] = useState(false);
  const activeIndexRef = useRef(0);

  const handleSelect = (index: number) => {
    if (index === activeIndexRef.current) return;
    activeIndexRef.current = index;
    setActiveIndex(index);
    setImgLoaded(false);
    setImgError(false);
    playMechanicalClick(1900, 140);
  };

  const activeProject = PROJECTS[activeIndex];

  return (
    <section className="section-shell" id="projects">
      <div className="console-wrapper">
        <div className="console-header">
          <span className="console-title">Selected Work — Project Cartridge Rack</span>
        </div>

        <div className="projects-panel">
          <span className="screw tl" aria-hidden="true" />
          <span className="screw tr" aria-hidden="true" />
          <span className="screw bl" aria-hidden="true" />
          <span className="screw br" aria-hidden="true" />

          <div className="cartridge-list" role="tablist" aria-label="Projects">
            {PROJECTS.map((project, i) => {
              const sel = i === activeIndex;
              return (
                <button
                  key={project.id}
                  type="button"
                  role="tab"
                  aria-selected={sel}
                  className={`cartridge ${sel ? "active" : ""}`}
                  onClick={() => handleSelect(i)}
                >
                  <div className="cartridge-info">
                    <span className="cartridge-num">{project.num}</span>
                    <span className="cartridge-name">{project.title}</span>
                  </div>
                  <span className="cartridge-dot" aria-hidden="true" />
                </button>
              );
            })}
          </div>

          <div className="preview-screen">
            <div className="preview-top">
              <span className="preview-num">{activeProject.num}</span>
              <h2 className="preview-title">{activeProject.title}</h2>
              <span className="stack-label">Tech Stack</span>
              <div className="stack-tags">
                {activeProject.stack.map((tech) => (
                  <span key={tech} className="stack-tag">
                    {tech}
                  </span>
                ))}
              </div>
            </div>

            <div className="preview-image-wrap">
              {!imgError ? (
                <img
                  key={activeProject.id}
                  src={activeProject.img}
                  alt={`${activeProject.title} preview`}
                  referrerPolicy="no-referrer"
                  style={{ opacity: imgLoaded ? 1 : 0.25 }}
                  onLoad={() => setImgLoaded(true)}
                  onError={() => setImgError(true)}
                />
              ) : (
                <div className="preview-fallback">
                  <span className="preview-fallback-num">{activeProject.num}</span>
                  <span className="preview-fallback-title">{activeProject.title}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
