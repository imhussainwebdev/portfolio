"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ensureAudio, playPrinterMotor, playPrinterThunk } from "@/lib/audio";
import type { CvData } from "@/lib/types";

interface ThermalDossierProps {
  cvPdfUrl?: string;
  cvDownloadName?: string;
  cvData?: CvData;
}

const FEED_DURATION = 2000;

export default function ThermalDossier({
  cvPdfUrl = "/cv/Hussain_Ahmed_CV.pdf",
  cvDownloadName = "Hussain_Ahmed_-_Next.js_Developer_CV.pdf",
}: ThermalDossierProps) {
  const [liveCvPdfUrl, setLiveCvPdfUrl] = useState(cvPdfUrl);
  const [liveCvDownloadName, setLiveCvDownloadName] = useState(cvDownloadName);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [btnDown, setBtnDown] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/portfolio", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.settings) return;
        if (typeof data.settings.cvPdfUrl === "string") {
          setLiveCvPdfUrl(data.settings.cvPdfUrl);
        }
        if (typeof data.settings.cvDownloadName === "string") {
          setLiveCvDownloadName(data.settings.cvDownloadName);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const maskRef = useRef<HTMLDivElement | null>(null);
  const paperRef = useRef<HTMLElement | null>(null);
  const printBtnRef = useRef<HTMLButtonElement | null>(null);
  const openRef = useRef(false);
  const busyRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const scheduleTimer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const syncMaskHeight = useCallback((isOpen: boolean) => {
    const mask = maskRef.current;
    const paper = paperRef.current;
    if (!mask || !paper) return;
    const toothHeight = 16;
    const height = isOpen
      ? paper.offsetHeight + toothHeight
      : Math.round(paper.offsetHeight * 0.08) + toothHeight;
    mask.style.height = `${height}px`;
  }, []);

  useEffect(() => {
    syncMaskHeight(openRef.current);

    const onResize = () => {
      if (!busyRef.current) {
        syncMaskHeight(openRef.current);
      }
    };

    window.addEventListener("resize", onResize, { passive: true });
    let resizeObserver: ResizeObserver | null = null;
    if ("ResizeObserver" in window && paperRef.current) {
      resizeObserver = new ResizeObserver(() => {
        if (!busyRef.current) {
          syncMaskHeight(openRef.current);
        }
      });
      resizeObserver.observe(paperRef.current);
    }

    const timers = timersRef.current;
    return () => {
      window.removeEventListener("resize", onResize);
      resizeObserver?.disconnect();
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [syncMaskHeight, liveCvPdfUrl]);

  const handlePrintToggle = useCallback(() => {
    if (busyRef.current) return;
    ensureAudio();

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const duration = reduce ? 10 : FEED_DURATION;
    const opening = !openRef.current;

    playPrinterThunk(0.35);
    setBtnDown(true);
    scheduleTimer(() => setBtnDown(false), 140);

    openRef.current = opening;
    busyRef.current = true;
    setOpen(opening);
    setBusy(true);

    if (!reduce) {
      playPrinterMotor(duration / 1000, !opening);
    }

    syncMaskHeight(opening);

    if (opening && maskRef.current) {
      scheduleTimer(() => {
        maskRef.current?.scrollIntoView({
          behavior: reduce ? "auto" : "smooth",
          block: "nearest",
        });
      }, duration * 0.55);
    }

    scheduleTimer(() => {
      busyRef.current = false;
      setBusy(false);
      playPrinterThunk(0.2);
      printBtnRef.current?.focus({ preventScroll: true });
    }, duration + 60);
  }, [scheduleTimer, syncMaskHeight]);

  const handlePdfClick = useCallback(() => {
    ensureAudio();
    playPrinterThunk(0.25);
  }, []);

  const statusText = busy
    ? open
      ? "FEEDING"
      : "RETRACTING"
    : open
      ? "SLIP OUT"
      : "READY";

  const pdfEmbedUrl = `${liveCvPdfUrl}#page=1&toolbar=0&navpanes=0&scrollbar=0&view=FitH`;

  return (
    <section className="cv-page-section" id="cv" aria-labelledby="cv-title">
      <h1 className="section-title section-title--centered" id="cv-title">
        MY CV
      </h1>

      <div className={`dossier-wrap${open ? " printed" : ""}`}>
        <span className="dossier-screw tl" aria-hidden="true" />
        <span className="dossier-screw tr" aria-hidden="true" />
        <span className="dossier-screw bl" aria-hidden="true" />
        <span className="dossier-screw br" aria-hidden="true" />

        <div className="dossier-chassis">
          <div className="dossier-panel">
            <div className="dossier-led-block">
              <span
                className={`dossier-led${busy ? " busy" : ""}`}
                aria-hidden="true"
              />
              <span>{statusText}</span>
            </div>
            <div
              className={`dossier-gear${busy ? " spin" : ""}`}
              aria-hidden="true"
            />
            <div className="dossier-rivets" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </div>
          </div>

          <div className="dossier-controls">
            <button
              ref={printBtnRef}
              type="button"
              className={`dossier-print-btn${btnDown ? " down" : ""}`}
              aria-pressed={open}
              aria-controls="dossier-paper"
              disabled={busy}
              onClick={handlePrintToggle}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M6 9V3h12v6" />
                <rect x="3" y="9" width="18" height="8" rx="1.5" />
                <path d="M8 14h8v7H8z" />
              </svg>
              <span>{open ? "RETRACT SLIP" : "PRINT DOSSIER"}</span>
            </button>

            <a
              href={liveCvPdfUrl}
              download={liveCvDownloadName}
              className="dossier-badge"
              onClick={handlePdfClick}
            >
              DOWNLOAD PDF
            </a>
          </div>

          <div
            className={`dossier-slot${busy ? " busy" : ""}`}
            aria-hidden="true"
          />
        </div>

        <div className="dossier-mask" ref={maskRef}>
          <article
            id="dossier-paper"
            ref={paperRef}
            className="dossier-paper dossier-paper--pdf"
            aria-hidden={!open}
          >
            <div className="dossier-pdf-frame-wrap">
              <object
                key={pdfEmbedUrl}
                data={pdfEmbedUrl}
                type="application/pdf"
                className="dossier-pdf-object"
                aria-label="Hussain Ahmed CV PDF"
              >
                <div className="dossier-pdf-fallback">
                  <p>Inline PDF preview isn&apos;t supported on this browser.</p>
                  <a
                    href={liveCvPdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="dossier-badge"
                    onClick={handlePdfClick}
                  >
                    OPEN PDF ↗
                  </a>
                </div>
              </object>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
