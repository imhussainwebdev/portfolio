"use client";

import Link from "next/link";
import { PRICING_CARDS, SERVICES } from "@/data/portfolio";
import { ArrowRightIcon } from "@/components/Icons";
import XRayFaq from "@/components/XRayFaq";

export default function HomeSections() {
  return (
    <>
      {/* SERVICES LIST SECTION */}
      <section id="services" className="services-list-section">
        <div className="services-list-container">
          <div className="services-list-header">
            <span className="section-tag">Our Services</span>
            <h2>OUR DESIGNS</h2>
          </div>

          <div className="services-grid">
            {SERVICES.map((service) => (
              <Link
                key={service.num}
                href={service.href}
                className="service-link public-motion-button"
              >
                <span className="fill cursor-fill-layer" aria-hidden="true" />
                <span className="public-button__content">
                  <span>
                    {service.num} {service.title}
                  </span>
                  <ArrowRightIcon />
                </span>
              </Link>
            ))}

            <div className="services-all-wrap">
              <Link
                href="/contact"
                className="btn btn-primary public-motion-button"
              >
                <span className="fill cursor-fill-layer" aria-hidden="true" />
                <span className="public-button__content">All Services</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* PRICING / START A PROJECT */}
      <section className="pricing" id="pricing">
        <div className="section-header">
          <h2 className="section-title section-title--centered">START A PROJECT</h2>
        </div>

        <div className="pricing__grid">
          {PRICING_CARDS.map((card) => (
            <div key={card.title} className="price-card">
              <h3>{card.title}</h3>
              <div className="price-list">
                {card.lines.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </div>
              <Link
                href={card.href}
                className={`btn ${
                  card.variant === "primary" ? "btn-primary" : "btn-outline"
                } public-motion-button`}
              >
                <span className="fill cursor-fill-layer" aria-hidden="true" />
                <span className="public-button__content">{card.ctaLabel}</span>
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* X-RAY DIAGNOSTIC FAQ */}
      <XRayFaq />
    </>
  );
}
