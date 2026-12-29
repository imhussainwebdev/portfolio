"use client";

import { useEffect, useRef } from "react";
import { cancelSmoothScroll, smoothScrollTo } from "@/lib/scroll";

const START_FRAME = 1;
const END_FRAME = 30;
const FRAME_COUNT = END_FRAME - START_FRAME + 1;
const FRAME_DIR = "/assets_webp/";

interface StageConfig {
  id: string;
  className: string;
  start: number;
  end: number;
  initialActive?: boolean;
}

const STAGES: StageConfig[] = [
  {
    id: "intro-left",
    className: "stage stage-intro-left",
    start: 0.0,
    end: 0.18,
    initialActive: true,
  },
  {
    id: "intro-right",
    className: "stage stage-intro-right",
    start: 0.0,
    end: 0.34,
    initialActive: true,
  },
  {
    id: "layer-interface",
    className: "stage stage-left",
    start: 0.22,
    end: 0.44,
  },
  {
    id: "layer-switches",
    className: "stage stage-right",
    start: 0.46,
    end: 0.68,
  },
  {
    id: "layer-pcb",
    className: "stage stage-bottom-left",
    start: 0.38,
    end: 0.74,
  },
  {
    id: "layer-final",
    className: "stage stage-final",
    start: 0.76,
    end: 1.0,
  },
];

const cachedFrames: Array<HTMLImageElement | null> = new Array(FRAME_COUNT).fill(
  null
);

export default function HeroSequence() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const spacerRef = useRef<HTMLDivElement | null>(null);
  const progressFillRef = useRef<HTMLDivElement | null>(null);
  const scrollLabelRef = useRef<HTMLSpanElement | null>(null);
  const nextBtnRef = useRef<HTMLButtonElement | null>(null);
  const stageRefs = useRef<Array<HTMLDivElement | null>>([]);
  const isAutoPlayingRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const spacer = spacerRef.current;
    const progressFill = progressFillRef.current;
    const scrollLabel = scrollLabelRef.current;
    const heroNextBtn = nextBtnRef.current;
    if (!canvas || !spacer || !progressFill || !scrollLabel || !heroNextBtn) {
      return;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let disposed = false;
    const images = new Array<HTMLImageElement>(FRAME_COUNT);
    const loadCleanups: Array<() => void> = [];
    let lastDrawnIndex = -1;
    let lastValidImg: HTMLImageElement | null = null;
    const drawRect = { x: 0, y: 0, w: 0, h: 0 };
    const bgRect = { x: 0, y: 0, w: 0, h: 0 };
    let rafId: number | null = null;
    let lastProgress = -1;

    const getFramePath = (i: number) => {
      const fileNum = START_FRAME + i;
      return `${FRAME_DIR}frame_${String(fileNum).padStart(3, "0")}.webp`;
    };

    const getHeroMaxScroll = () =>
      Math.max(1, spacer.offsetHeight - window.innerHeight);

    const getScrollProgress = () =>
      Math.max(0, Math.min(1, window.scrollY / getHeroMaxScroll()));

    let currentFrame = getScrollProgress() * (FRAME_COUNT - 1);
    let targetFrame = currentFrame;

    const updateDrawRects = (img: HTMLImageElement) => {
      if (!img || !img.naturalWidth) return;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (vw <= 0 || vh <= 0) return;
      const imgRatio = img.naturalWidth / img.naturalHeight;
      const viewRatio = vw / vh;
      const isMobilePortrait = vw <= 900 && viewRatio < 1;

      if (viewRatio > imgRatio) {
        bgRect.w = vw;
        bgRect.h = Math.ceil(vw / imgRatio);
      } else {
        bgRect.h = vh;
        bgRect.w = Math.ceil(vh * imgRatio);
      }
      bgRect.x = Math.round((vw - bgRect.w) * 0.5);
      bgRect.y = Math.round((vh - bgRect.h) * 0.5);

      if (isMobilePortrait) {
        const zoom = 1.5;
        if (viewRatio > imgRatio) {
          drawRect.h = Math.round(vh * zoom);
          drawRect.w = Math.round(drawRect.h * imgRatio);
        } else {
          drawRect.w = Math.round(vw * zoom);
          drawRect.h = Math.round(drawRect.w / imgRatio);
        }
      } else {
        // Desktop & laptop: cover full viewport so no top/bottom black bars appear.
        if (viewRatio > imgRatio) {
          drawRect.w = vw;
          drawRect.h = Math.ceil(vw / imgRatio);
        } else {
          drawRect.h = vh;
          drawRect.w = Math.ceil(vh * imgRatio);
        }
      }
      drawRect.x = Math.round((vw - drawRect.w) * 0.5);
      drawRect.y = Math.round((vh - drawRect.h) * 0.5);
    };

    const findBestReadyImage = (index: number): { img: HTMLImageElement; idx: number } | null => {
      const candidate = images[index];
      if (candidate && candidate.complete && candidate.naturalWidth > 0) {
        return { img: candidate, idx: index };
      }
      if (lastValidImg && lastValidImg.complete && lastValidImg.naturalWidth > 0) {
        return { img: lastValidImg, idx: lastDrawnIndex };
      }
      for (let offset = 1; offset < FRAME_COUNT; offset++) {
        const back = index - offset;
        if (back >= 0 && images[back]?.complete && images[back].naturalWidth > 0) {
          return { img: images[back], idx: back };
        }
        const fwd = index + offset;
        if (fwd < FRAME_COUNT && images[fwd]?.complete && images[fwd].naturalWidth > 0) {
          return { img: images[fwd], idx: fwd };
        }
      }
      return null;
    };

    const drawFrame = (index: number, force = false) => {
      if (disposed) return;
      const idx = Math.max(0, Math.min(FRAME_COUNT - 1, index));
      const ready = findBestReadyImage(idx);
      if (!ready) return;
      if (!force && ready.idx === lastDrawnIndex && ready.idx === idx) return;

      const imgToDraw = ready.img;
      updateDrawRects(imgToDraw);

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (vw <= 0 || vh <= 0) return;
      const isMobilePortrait = vw <= 900 && vw / vh < 1;

      ctx.fillStyle = "#0b0d10";
      ctx.fillRect(0, 0, vw, vh);

      if (isMobilePortrait) {
        ctx.save();
        ctx.filter = "blur(4px) brightness(0.95)";
        ctx.drawImage(imgToDraw, bgRect.x, bgRect.y, bgRect.w, bgRect.h);
        ctx.restore();
      }

      ctx.drawImage(imgToDraw, drawRect.x, drawRect.y, drawRect.w, drawRect.h);

      lastDrawnIndex = ready.idx;
      lastValidImg = imgToDraw;
    };

    const resizeCanvas = () => {
      if (disposed) return;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (vw <= 0 || vh <= 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(vw * dpr);
      canvas.height = Math.round(vh * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (lastValidImg) updateDrawRects(lastValidImg);
      lastDrawnIndex = -1;
      drawFrame(Math.round(currentFrame), true);
    };

    const preloadImages = () => {
      const targetIdx = Math.max(0, Math.min(FRAME_COUNT - 1, Math.round(currentFrame)));
      const order: number[] = [];
      order.push(targetIdx);
      for (let i = 0; i < FRAME_COUNT; i++) {
        if (i !== targetIdx) order.push(i);
      }

      for (const i of order) {
        let img = cachedFrames[i];

        const onLoad = () => {
          if (disposed || !img || !img.naturalWidth) return;
          if (!lastValidImg || i === Math.round(currentFrame) || i === 0) {
            drawFrame(Math.round(currentFrame), true);
          }
        };

        if (img && img.complete && img.naturalWidth > 0) {
          images[i] = img;
          continue;
        }

        if (!img || (img.complete && img.naturalWidth === 0)) {
          img = new Image();
          img.decoding = "async";
          img.src = getFramePath(i);
          cachedFrames[i] = img;
        }

        images[i] = img;
        img.addEventListener("load", onLoad, { once: true });
        loadCleanups.push(() => img?.removeEventListener("load", onLoad));

        if (img.complete && img.naturalWidth > 0) {
          onLoad();
        }
      }

      drawFrame(targetIdx, true);
    };

    const updateStages = (progress: number) => {
      if (Math.abs(progress - lastProgress) < 0.002) return;
      lastProgress = progress;

      STAGES.forEach((stage, index) => {
        const el = stageRefs.current[index];
        if (!el) return;
        const active = progress >= stage.start && progress <= stage.end;
        el.classList.toggle("active", active);
      });

      if (progress >= 0.96) {
        scrollLabel.textContent = "100% Exploded";
        heroNextBtn.classList.add("at-bottom");
        heroNextBtn.setAttribute("aria-label", "Reverse to top");
      } else {
        heroNextBtn.classList.remove("at-bottom");
        heroNextBtn.setAttribute("aria-label", "Play frames to end");
        if (progress > 0.04) {
          scrollLabel.textContent = `${Math.round(progress * 100)}% Exploded`;
        } else {
          scrollLabel.textContent = "Scroll to Disassemble";
        }
      }
    };

    const renderLoop = () => {
      if (disposed) {
        rafId = null;
        return;
      }
      const diff = targetFrame - currentFrame;
      if (Math.abs(diff) < 0.02) {
        currentFrame = targetFrame;
        drawFrame(Math.round(currentFrame));
        rafId = null;
        return;
      }
      currentFrame += diff * 0.25;
      drawFrame(Math.round(currentFrame));
      rafId = window.requestAnimationFrame(renderLoop);
    };

    const onScroll = () => {
      if (disposed) return;
      const progress = getScrollProgress();
      targetFrame = progress * (FRAME_COUNT - 1);
      progressFill.style.width = `${progress * 100}%`;
      updateStages(progress);

      if (isAutoPlayingRef.current) {
        currentFrame = targetFrame;
        drawFrame(Math.round(currentFrame));
        return;
      }

      if (!rafId) rafId = window.requestAnimationFrame(renderLoop);
    };

    const onRestore = () => {
      if (disposed || document.hidden) return;
      resizeCanvas();
      onScroll();
    };

    const stopAutoScroll = () => {
      isAutoPlayingRef.current = false;
      cancelSmoothScroll();
    };

    const onNextClick = () => {
      const heroMax = getHeroMaxScroll();
      const progress = getScrollProgress();
      isAutoPlayingRef.current = true;
      if (progress >= 0.96) {
        smoothScrollTo(0, 1700);
        window.setTimeout(() => {
          isAutoPlayingRef.current = false;
        }, 1750);
      } else {
        smoothScrollTo(heroMax, 1900);
        window.setTimeout(() => {
          isAutoPlayingRef.current = false;
        }, 1950);
      }
    };

    heroNextBtn.addEventListener("click", onNextClick);
    window.addEventListener("wheel", stopAutoScroll, { passive: true });
    window.addEventListener("touchstart", stopAutoScroll, { passive: true });
    window.addEventListener("resize", resizeCanvas);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pageshow", onRestore);
    document.addEventListener("visibilitychange", onRestore);

    resizeCanvas();
    preloadImages();
    onScroll();

    return () => {
      disposed = true;
      stopAutoScroll();
      loadCleanups.forEach((cleanup) => cleanup());
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      heroNextBtn.removeEventListener("click", onNextClick);
      window.removeEventListener("wheel", stopAutoScroll);
      window.removeEventListener("touchstart", stopAutoScroll);
      window.removeEventListener("resize", resizeCanvas);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pageshow", onRestore);
      document.removeEventListener("visibilitychange", onRestore);
    };
  }, []);

  return (
    <>
      <div className="hero-fixed" id="heroFixed">
        <img
          src="/assets_webp/frame_001.webp"
          alt=""
          aria-hidden="true"
          className="hero-poster"
          decoding="async"
        />
        <canvas ref={canvasRef} id="sequence-canvas" />
        <div className="canvas-vignette" />

        <div className="overlay-layer">
          <div
            ref={(el) => {
              stageRefs.current[0] = el;
            }}
            className="stage stage-intro-left active"
          >
            <span className="eyebrow">Hussain Ahmed</span>
            <h1>
              Full-Stack &amp;
              <br />
              Flutter Developer
            </h1>
          </div>

          <div
            ref={(el) => {
              stageRefs.current[1] = el;
            }}
            className="stage stage-intro-right active"
          >
            <div className="stage-num">Karachi, PK</div>
            <div className="spec-line" />
            <p>
              Next.js, MERN Stack, MongoDB &amp; MySQL, and Flutter apps.
            </p>
          </div>

          <div
            ref={(el) => {
              stageRefs.current[2] = el;
            }}
            className="stage stage-left"
          >
            <div className="stage-num">01 / Frontend</div>
            <h2>React &amp; Next.js</h2>
            <div className="spec-line" />
            <p>
              Responsive UIs, HTML5 Canvas scroll animations, and clean CSS.
            </p>
          </div>

          <div
            ref={(el) => {
              stageRefs.current[3] = el;
            }}
            className="stage stage-right"
          >
            <div className="stage-num">02 / Backend</div>
            <h2>APIs &amp; Databases</h2>
            <div className="spec-line" />
            <p>
              REST APIs with Node.js &amp; Next.js, using MongoDB and MySQL.
            </p>
          </div>

          <div
            ref={(el) => {
              stageRefs.current[4] = el;
            }}
            className="stage stage-bottom-left"
          >
            <div className="stage-num">03 / Cross-Platform</div>
            <h2>Connected Apps</h2>
            <div className="spec-line" />
            <p>
              Flutter school SaaS linked to the web, and an Electron POS synced with a web dashboard.
            </p>
          </div>

          <div
            ref={(el) => {
              stageRefs.current[5] = el;
            }}
            className="stage stage-final"
          >
            <div className="stage-num">04 / Projects</div>
            <h2>Built to Work</h2>
            <div className="spec-line" />
            <p>A web &amp; desktop POS, school &amp; real estate SaaS apps, and a 3D game in C++.</p>
          </div>
        </div>

        <div className="hero-meta">
          <span ref={scrollLabelRef} className="scroll-hint" id="scroll-label">
            Scroll to Disassemble
          </span>
          <div className="progress-track">
            <div
              ref={progressFillRef}
              className="progress-fill"
              id="progress-fill"
            />
          </div>
        </div>

        <button
          ref={nextBtnRef}
          type="button"
          className="hero-next-btn"
          id="heroNextBtn"
          aria-label="Play frames to end"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </button>
      </div>

      {/* Scroll spacer controls frames 01 -> 30 while hero stays 100% fixed behind */}
      <div ref={spacerRef} id="hero-spacer" aria-hidden="true" />
    </>
  );
}
