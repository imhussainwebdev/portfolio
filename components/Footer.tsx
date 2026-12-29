"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRightIcon, ChevronUpIcon } from "@/components/Icons";
import { smoothScrollTo } from "@/lib/scroll";

export default function Footer() {
  const [year, setYear] = useState(2026);

  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);

  const handleBackToTop = (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    smoothScrollTo(0, 1200);
  };

  return (
    <footer className="footer">
      <div className="footer__container">
        <div className="footer__col footer__brand">
          <Link href="/" className="footer__logo">
            HUSSAIN
          </Link>
          <p className="footer__tagline">Full Stack Developer</p>
          <p className="footer__desc">
            Interactive web experiences, thoughtful design and practical
            development.
          </p>
        </div>

        <div className="footer__col">
          <h4 className="footer__heading">Explore</h4>
          <ul className="footer__links">
            <li>
              <Link href="/">Home</Link>
            </li>
            <li>
              <Link href="/portfolio">Portfolio</Link>
            </li>
            <li>
              <Link href="/about">About Me</Link>
            </li>
          </ul>
        </div>

        <div className="footer__col">
          <h4 className="footer__heading">Learn More</h4>
          <ul className="footer__links">
            <li>
              <Link href="/#services">Services</Link>
            </li>
            <li>
              <Link href="/#faq">Common Questions</Link>
            </li>
            <li>
              <Link href="/contact">Contact</Link>
            </li>
          </ul>
        </div>

        <div className="footer__col">
          <h4 className="footer__heading">Have a project in mind?</h4>
          <p className="footer__desc">
            Share your ideas and requirements through the contact form.
          </p>
          <Link
            href="/contact"
            className="footer__btn btn btn-primary public-motion-button"
          >
            <span className="fill cursor-fill-layer" aria-hidden="true" />
            <span className="public-button__content">
              Let&apos;s Talk
              <ArrowRightIcon />
            </span>
          </Link>
        </div>
      </div>

      <div className="footer__bottom">
        <p className="footer__copyright">
          &copy; {year} Hussain. All rights reserved.
        </p>
        <a
          href="#top"
          className="footer__scroll-top public-motion-button"
          aria-label="Back to top"
          onClick={handleBackToTop}
        >
          <span className="fill cursor-fill-layer" aria-hidden="true" />
          <span className="public-button__content">
            <ChevronUpIcon />
          </span>
        </a>
      </div>
    </footer>
  );
}
