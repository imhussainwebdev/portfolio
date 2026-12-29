"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SKILL_MODES } from "@/data/portfolio";
import {
  ensureAudio,
  playMechanicalClick,
  playPowerClick,
} from "@/lib/audio";

const DIAL_STOPS = SKILL_MODES.map((m) => m.angle);

export default function SkillsConsole() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [displayedIndex, setDisplayedIndex] = useState(0);
  const [isSwitching, setIsSwitching] = useState(false);
  const [powered, setPowered] = useState(true);

  const switchTimerRef = useRef<number | null>(null);
  const dragStateRef = useRef({
    isDragging: false,
    startY: 0,
    startIndex: 0,
  });
  const activeIndexRef = useRef(0);
  const poweredRef = useRef(true);
  const dialCollarRef = useRef<HTMLDivElement | null>(null);

  const ticks = useMemo(() => {
    const items: Array<{ angle: number; stopIndex: number }> = [];
    for (let a = 45; a <= 140; a += 5) {
      items.push({ angle: a, stopIndex: DIAL_STOPS.indexOf(a) });
    }
    return items;
  }, []);

  useEffect(() => {
    activeIndexRef.current = activeIndex;
  }, [activeIndex]);

  useEffect(() => {
    poweredRef.current = powered;
  }, [powered]);

  const scheduleReadout = useCallback((index: number) => {
    setIsSwitching(true);
    if (switchTimerRef.current !== null) {
      window.clearTimeout(switchTimerRef.current);
    }
    switchTimerRef.current = window.setTimeout(() => {
      setDisplayedIndex(index);
      setIsSwitching(false);
      switchTimerRef.current = null;
    }, 110);
  }, []);

  const setMode = useCallback(
    (index: number, playSound = true) => {
      const clamped = Math.max(0, Math.min(SKILL_MODES.length - 1, index));
      if (clamped === activeIndexRef.current && playSound) return;

      activeIndexRef.current = clamped;
      setActiveIndex(clamped);

      if (playSound && poweredRef.current) {
        playMechanicalClick(2200, 165);
      }

      if (poweredRef.current) {
        scheduleReadout(clamped);
      }
    },
    [scheduleReadout]
  );

  const handleTogglePower = useCallback(() => {
    const next = !poweredRef.current;
    poweredRef.current = next;
    setPowered(next);
    playPowerClick(next);

    if (next) {
      scheduleReadout(activeIndexRef.current);
    }
  }, [scheduleReadout]);

  useEffect(() => {
    const collar = dialCollarRef.current;
    if (!collar) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      setMode(activeIndexRef.current + (e.deltaY > 0 ? 1 : -1), true);
    };
    collar.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      collar.removeEventListener("wheel", onWheel);
    };
  }, [setMode]);

  useEffect(() => {
    return () => {
      if (switchTimerRef.current !== null) {
        window.clearTimeout(switchTimerRef.current);
      }
    };
  }, []);

  const currentMode = SKILL_MODES[activeIndex];
  const displayedMode = SKILL_MODES[displayedIndex];

  return (
    <section className="section-shell" id="skills">
      <div className="console-wrapper">
        <h2 className="section-title skills-section-title">OUR SKILLS</h2>

        <div className="skills-panel">
          <span className="screw tl" aria-hidden="true" />
          <span className="screw tr" aria-hidden="true" />
          <span className="screw bl" aria-hidden="true" />
          <span className="screw br" aria-hidden="true" />

          <div className="dial-section">
            <div className="dial-col">
              <div className="dial-container" id="dialContainer">
                {ticks.map((tick) => {
                  const isMajor = tick.stopIndex > -1;
                  const isLit = isMajor && tick.stopIndex === activeIndex;
                  const tickClass = [
                    "tick",
                    isMajor ? "major" : "",
                    isLit ? "lit" : "",
                  ]
                    .filter(Boolean)
                    .join(" ");
                  return (
                    <span
                      key={tick.angle}
                      className={tickClass}
                      style={{ transform: `rotate(${tick.angle}deg)` }}
                      aria-hidden="true"
                    />
                  );
                })}

                <div className="dial-well">
                  <div
                    ref={dialCollarRef}
                    className="dial-collar"
                    title="Drag or scroll to rotate"
                    onPointerDown={(e) => {
                      dragStateRef.current = {
                        isDragging: true,
                        startY: e.clientY,
                        startIndex: activeIndexRef.current,
                      };
                      e.currentTarget.setPointerCapture(e.pointerId);
                      ensureAudio();
                    }}
                    onPointerMove={(e) => {
                      if (!dragStateRef.current.isDragging) return;
                      const step = Math.round(
                        (e.clientY - dragStateRef.current.startY) / 34
                      );
                      setMode(dragStateRef.current.startIndex + step, true);
                    }}
                    onPointerUp={() => {
                      dragStateRef.current.isDragging = false;
                    }}
                    onPointerCancel={() => {
                      dragStateRef.current.isDragging = false;
                    }}
                  >
                    <div
                      className="dial-knob"
                      style={{ transform: `rotate(${currentMode.angle}deg)` }}
                    >
                      <span className="dial-indicator" aria-hidden="true" />
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="button"
                className="power"
                role="switch"
                aria-checked={powered}
                aria-label="Power"
                onClick={handleTogglePower}
              >
                <span className="led" aria-hidden="true" />
                <span className="switch" aria-hidden="true" />
                <span>Power</span>
              </button>
            </div>

            <div
              className={`mode-list${powered ? "" : " off"}`}
              role="radiogroup"
              aria-label="Skill categories"
            >
              {SKILL_MODES.map((mode, i) => {
                const sel = i === activeIndex;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    role="radio"
                    aria-checked={sel}
                    className={`mode-btn ${sel ? "active" : ""}`}
                    onClick={() => setMode(i, true)}
                  >
                    <span className="radio-ring" aria-hidden="true">
                      <span className="radio-dot" />
                    </span>
                    <span className="num">{mode.num}</span> {mode.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className={`readout-screen${powered ? "" : " off"}`}>
            <div className="standby" aria-hidden={powered}>
              Standby
            </div>

            <div className="readout-top">
              <div className="readout-header">
                <span className="readout-title">{displayedMode.title}</span>
                <span className="readout-meta">
                  {String(displayedMode.skills.length).padStart(2, "0")} Modules
                </span>
              </div>
              <div className={`skills-list ${isSwitching ? "switching" : ""}`}>
                {displayedMode.skills.map((skill) => (
                  <div key={skill.name} className="skill-row">
                    <span className="skill-name">{skill.name}</span>
                    <span className="skill-tag">{skill.tag}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="readout-footer">
              <span>Drag / Scroll Dial</span>
              <span>{powered ? `${currentMode.angle} deg` : "-- deg"}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
