"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useTheme } from "@/components/ThemeProvider";
import { GearIcon, MoonIcon, SunIcon } from "@/components/Icons";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/portfolio", label: "Portfolio" },
  { href: "/about", label: "About Me" },
  { href: "/contact", label: "Contact Us" },
];

export default function Navbar() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const { theme, toggleTheme } = useTheme();

  const [scrolled, setScrolled] = useState(!isHome);
  const [overSheet, setOverSheet] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const navRef = useRef<HTMLElement | null>(null);
  const toggleBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const updateNav = () => {
      if (!isHome) {
        setScrolled(true);
        setOverSheet(true);
        return;
      }
      const sheet = document.getElementById("contentSheet");
      const sheetTop = sheet ? sheet.getBoundingClientRect().top : 9999;
      setScrolled(window.scrollY > 80 || sheetTop <= 96);
      setOverSheet(sheetTop <= 64);
    };

    updateNav();
    window.addEventListener("scroll", updateNav, { passive: true });
    window.addEventListener("resize", updateNav, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateNav);
      window.removeEventListener("resize", updateNav);
    };
  }, [isHome, pathname]);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onClickOutside = (event: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && menuOpen) {
        setMenuOpen(false);
        toggleBtnRef.current?.focus();
      }
    };
    const onResize = () => {
      if (window.innerWidth > 768) setMenuOpen(false);
    };

    document.addEventListener("click", onClickOutside);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      document.removeEventListener("click", onClickOutside);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
    };
  }, [menuOpen]);

  const navClass = [
    "navbar",
    scrolled || !isHome ? "scrolled" : "",
    overSheet || !isHome ? "over-sheet" : "over-hero",
  ]
    .filter(Boolean)
    .join(" ");

  if (pathname.startsWith("/admin")) {
    return null;
  }

  return (
    <nav className={navClass} id="navbar" ref={navRef} aria-label="Main navigation">
      <Link href="/" className="navbar__logo" aria-label="Hussain Home">
        HUSSA
        <span className="soccer-wrapper">
          <span className="letter-i">I</span>
          <span className="soccer" aria-hidden="true">
            <GearIcon className="soccer-gear" />
          </span>
        </span>
        N
      </Link>

      <div
        className={`navbar__links ${menuOpen ? "active" : ""}`}
        id="navbarLinks"
      >
        {NAV_LINKS.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch={true}
              className={isActive ? "active" : ""}
              onClick={() => setMenuOpen(false)}
            >
              {item.label}
            </Link>
          );
        })}

        <button
          id="themeToggle"
          type="button"
          className="theme-toggle"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
          title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
        >
          {theme === "light" ? <MoonIcon /> : <SunIcon />}
        </button>
      </div>

      <button
        ref={toggleBtnRef}
        type="button"
        className="navbar__toggle"
        id="navbarToggle"
        aria-label={menuOpen ? "Close menu" : "Open menu"}
        aria-expanded={menuOpen}
        aria-controls="navbarLinks"
        onClick={() => setMenuOpen((prev) => !prev)}
      >
        <span aria-hidden="true">{menuOpen ? "×" : "☰"}</span>
      </button>
    </nav>
  );
}
