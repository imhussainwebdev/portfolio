"use client";

import { useEffect, useRef, useState } from "react";
import { FAQS } from "@/data/portfolio";
import { ensureAudio, playXrayTick } from "@/lib/audio";

export default function XRayFaq() {
  const chassisRef = useRef<HTMLDivElement | null>(null);
  const lensRef = useRef<HTMLDivElement | null>(null);
  const rowRefs = useRef<Array<HTMLDivElement | null>>([]);
  const animTimersRef = useRef<Array<number | undefined>>([]);
  const [openRows, setOpenRows] = useState<boolean[]>(() =>
    FAQS.map(() => false)
  );
  const [animRows, setAnimRows] = useState<boolean[]>(() =>
    FAQS.map(() => false)
  );

  const activeLensRef = useRef(false);

  useEffect(() => {
    const chassis = chassisRef.current;
    const lens = lensRef.current;
    if (!chassis || !lens) return;

    let px = 0;
    let py = 0;
    let dirty = false;
    let queued = false;
    let cur = -1;

    const frame = () => {
      queued = false;
      if (!dirty) return;
      dirty = false;

      const radius = lens.offsetWidth / 2;
      const chassisRect = chassis.getBoundingClientRect();
      lens.style.transform = `translate3d(${px - chassisRect.left - radius}px,${
        py - chassisRect.top - radius
      }px,0)`;

      let hit = -1;
      rowRefs.current.forEach((row, index) => {
        if (!row) return;
        const rect = row.getBoundingClientRect();
        row.style.setProperty("--mx", `${px - rect.left}px`);
        row.style.setProperty("--my", `${py - rect.top}px`);
        if (py >= rect.top && py < rect.bottom) hit = index;
      });

      if (hit !== cur) {
        if ((hit > -1 && cur !== -1) || (hit > -1 && activeLensRef.current)) {
          playXrayTick(0.05, 0.8, false);
        }
        cur = hit;
      }
    };

    const ask = () => {
      dirty = true;
      if (!queued) {
        queued = true;
        window.requestAnimationFrame(frame);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      px = e.clientX;
      py = e.clientY;
      if (!activeLensRef.current) {
        activeLensRef.current = true;
        chassis.classList.add("lens-on");
      }
      ask();
    };

    const onPointerLeave = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      activeLensRef.current = false;
      cur = -1;
      chassis.classList.remove("lens-on");
    };

    const onScroll = () => {
      if (activeLensRef.current) ask();
    };

    const unlockAudio = () => {
      ensureAudio();
    };

    chassis.addEventListener("pointermove", onPointerMove);
    chassis.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("pointerdown", unlockAudio, { once: true });

    const timers = animTimersRef.current;

    return () => {
      chassis.removeEventListener("pointermove", onPointerMove);
      chassis.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("pointerdown", unlockAudio);
      timers.forEach((id) => {
        if (id !== undefined) window.clearTimeout(id);
      });
    };
  }, []);

  const handleToggle = (
    index: number,
    event: React.MouseEvent<HTMLButtonElement>
  ) => {
    ensureAudio();
    const row = rowRefs.current[index];
    const opening = !openRows[index];

    if (row) {
      const rc = row.getBoundingClientRect();
      if (event.detail === 0 || (event.clientX === 0 && event.clientY === 0)) {
        row.style.setProperty("--mx", `${rc.width * 0.2}px`);
        row.style.setProperty("--my", `${rc.height * 0.5}px`);
      } else if (!activeLensRef.current) {
        row.style.setProperty("--mx", `${event.clientX - rc.left}px`);
        row.style.setProperty("--my", `${event.clientY - rc.top}px`);
      }
    }

    // Retrigger scan animation cleanly
    setAnimRows((prev) => {
      const next = [...prev];
      next[index] = false;
      return next;
    });
    if (animTimersRef.current[index] !== undefined) {
      window.clearTimeout(animTimersRef.current[index]);
    }

    window.requestAnimationFrame(() => {
      setAnimRows((prev) => {
        const next = [...prev];
        next[index] = true;
        return next;
      });
      animTimersRef.current[index] = window.setTimeout(() => {
        setAnimRows((prev) => {
          const next = [...prev];
          next[index] = false;
          return next;
        });
      }, 760);
    });

    setOpenRows((prev) => {
      const next = [...prev];
      next[index] = opening;
      return next;
    });

    playXrayTick(0.16, opening ? 1 : 0.75, true);
  };

  return (
    <section className="xray-faq" id="faq" aria-labelledby="faq-title">
      <h2 className="section-title xray-section-title" id="faq-title">
        FAQ
      </h2>

      <div className="xray-chassis" ref={chassisRef}>
        <span className="xray-screw tl" aria-hidden="true" />
        <span className="xray-screw tr" aria-hidden="true" />
        <span className="xray-screw bl" aria-hidden="true" />
        <span className="xray-screw br" aria-hidden="true" />

        {FAQS.map((item, index) => {
          const isOpen = openRows[index];
          const isAnim = animRows[index];
          const num = String(index + 1).padStart(2, "0");
          const rowClass = [
            "xray-row",
            isOpen ? "open" : "",
            isAnim ? "anim" : "",
          ]
            .filter(Boolean)
            .join(" ");

          return (
            <div
              key={item.question}
              className={rowClass}
              ref={(el) => {
                rowRefs.current[index] = el;
              }}
            >
              <div className="xray-base">
                <span className="xray-idx">{num}</span>
                <div>
                  <h3>
                    <button
                      type="button"
                      className="xray-hit"
                      aria-expanded={isOpen}
                      onClick={(e) => handleToggle(index, e)}
                    >
                      {item.question}
                    </button>
                  </h3>
                  <span className="xray-prompt">
                    <span className="m">[ HOVER LENS OR CLICK TO INSPECT ]</span>
                    <span className="t">[ TAP TO INSPECT ]</span>
                  </span>
                  <div className="xray-gap" aria-hidden="true">
                    <div>
                      <p>{item.answer}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="xray-bp" aria-hidden={!isOpen}>
                <span className="xray-idx">{num}</span>
                <div>
                  <div className="xray-lab">SCAN RESULT</div>
                  <p className="xray-ans">{item.answer}</p>
                </div>
                <i className="xray-scan" aria-hidden="true" />
              </div>
            </div>
          );
        })}

        <div className="xray-lens" ref={lensRef} aria-hidden="true" />
      </div>
    </section>
  );
}
