"use client";

import { FormEvent, useEffect, useRef, useState } from "react";

const GOOGLE_FORM_URL =
  "https://docs.google.com/forms/d/e/1FAIpQLSdPlLD97UIUJbJ0_Z-AtyozWGgs-Gc5PqjAQBHhkltXtwM9mQ/viewform?usp=publish-editor";

export default function Home() {
  const ditherCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const symCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const heroCenterRef = useRef<HTMLDivElement | null>(null);
  const [anomaly, setAnomaly] = useState(false);
  const [email, setEmail] = useState("");
  const [logoSrc, setLogoSrc] = useState("/logo.png");
  const [footerLogoSrc, setFooterLogoSrc] = useState("/logo.png");

  function handleWaitlistSubmit(e: FormEvent) {
    e.preventDefault();
    const url = new URL(GOOGLE_FORM_URL);
    if (email.trim()) {
      url.searchParams.set("emailAddress", email.trim());
    }
    window.open(url.toString(), "_blank", "noopener,noreferrer");
    setEmail("");
  }

  useEffect(() => {
    const canvas = ditherCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const bayer4 = [
      [0, 8, 2, 10],
      [12, 4, 14, 6],
      [3, 11, 1, 9],
      [15, 7, 13, 5],
    ];

    let cols = 0;
    let rows = 0;
    const cell = 5;

    function resize() {
      if (!canvas) return;
      cols = canvas.width = Math.ceil(window.innerWidth / cell);
      rows = canvas.height = Math.ceil(window.innerHeight / cell);
      canvas.style.imageRendering = "pixelated";
    }

    resize();
    window.addEventListener("resize", resize);

    let t = 0;
    let rafId = 0;

    function render() {
      if (!ctx) return;
      t += 0.008;
      const img = ctx.createImageData(cols, rows);
      const data = img.data;

      for (let y = 0; y < rows; y++) {
        const ny = y / rows;
        for (let x = 0; x < cols; x++) {
          const nx = x / cols;
          const v1 = Math.sin(nx * 3.4 + t * 0.9 + Math.cos(ny * 2.6 - t * 0.4));
          const v2 = Math.cos(ny * 4.2 - nx * 1.8 + t * 0.5) * 0.6;
          const v3 = Math.sin(nx * 5.2 + ny * 3.1 - t * 0.7) * 0.35;
          const ridge = Math.exp(
            -Math.pow(ny - 0.38 - 0.14 * Math.sin(nx * 3.0 + t * 0.4), 2) * 8.0
          );
          const raw = (v1 + v2 + v3) * 0.25 + ridge * 0.65;

          const threshold = (bayer4[y & 3][x & 3] + 0.5) / 16.0;
          const idx = (y * cols + x) * 4;

          if (raw > threshold * 0.95 + 0.12) {
            const shade = Math.min(1, Math.max(0, (raw - 0.18) * 1.35));
            let r = 0,
              g = 0,
              b = 0;
            if (shade < 0.45) {
              const k = shade / 0.45;
              r = 26 + k * 48;
              g = 14 + k * 6;
              b = 56 + k * 48;
            } else if (shade < 0.78) {
              const k = (shade - 0.45) / 0.33;
              r = 74 + k * 94;
              g = 20 + k * 16;
              b = 104 - k * 38;
            } else {
              const k = (shade - 0.78) / 0.22;
              r = 168 + k * 49;
              g = 36 + k * 83;
              b = 66 - k * 30;
            }
            data[idx] = Math.round(r);
            data[idx + 1] = Math.round(g);
            data[idx + 2] = Math.round(b);
            data[idx + 3] = 255;
          } else {
            data[idx] = 0;
            data[idx + 1] = 0;
            data[idx + 2] = 0;
            data[idx + 3] = 255;
          }
        }
      }

      ctx.putImageData(img, 0, 0);
      rafId = requestAnimationFrame(render);
    }

    render();

    return () => {
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    const canvas = symCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    ctx.fillStyle = "#0D1117";
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(W / 2, 16);
    ctx.lineTo(W / 2, H - 16);
    ctx.stroke();
    ctx.setLineDash([]);

    function drawLobe(cx: number, cy: number, hot: boolean) {
      if (!ctx) return;
      const rings = 5;
      for (let r = rings; r >= 1; r--) {
        const rad = r * 14;
        const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, rad);
        if (hot) {
          grad.addColorStop(0, "rgba(255, 196, 61, 0.72)");
          grad.addColorStop(0.55, "rgba(239, 98, 45, 0.32)");
          grad.addColorStop(1, "rgba(92, 18, 130, 0.0)");
        } else {
          grad.addColorStop(0, "rgba(104, 152, 214, 0.35)");
          grad.addColorStop(0.65, "rgba(62, 92, 148, 0.18)");
          grad.addColorStop(1, "rgba(20, 30, 56, 0.0)");
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = hot
          ? "rgba(255, 180, 70, 0.45)"
          : "rgba(149, 217, 245, 0.25)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    drawLobe(W * 0.28, H * 0.52, false);
    drawLobe(W * 0.72, H * 0.52, false);

    if (anomaly) {
      drawLobe(W * 0.76, H * 0.44, true);
    }
  }, [anomaly]);

  useEffect(() => {
    const scrubBlocks: { el: Element; words: HTMLSpanElement[] }[] = [];

    function wrapWords(el: Element) {
      if (el.getAttribute("data-scrub-ready") === "true") {
        return Array.from(el.querySelectorAll<HTMLSpanElement>(".scrub-word"));
      }
      const words: HTMLSpanElement[] = [];
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const textNodes: Text[] = [];
      let current = walker.nextNode();
      while (current) {
        if (current.nodeValue && current.nodeValue.trim().length > 0) {
          textNodes.push(current as Text);
        }
        current = walker.nextNode();
      }
      textNodes.forEach((tn) => {
        const frag = document.createDocumentFragment();
        (tn.nodeValue || "").split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) {
            frag.appendChild(document.createTextNode(part));
          } else {
            const span = document.createElement("span");
            span.className = "scrub-word";
            span.textContent = part;
            frag.appendChild(span);
            words.push(span);
          }
        });
        tn.parentNode?.replaceChild(frag, tn);
      });
      el.setAttribute("data-scrub-ready", "true");
      return words;
    }

    document.querySelectorAll('[data-scrub="true"]').forEach((el) => {
      const words = wrapWords(el);
      if (words.length) scrubBlocks.push({ el, words });
    });

    const revealEls = Array.from(document.querySelectorAll(".reveal-block"));

    function onScroll() {
      const vh = window.innerHeight;
      const progressHero = Math.min(1, Math.max(0, window.scrollY / vh));
      if (heroCenterRef.current) {
        heroCenterRef.current.style.transform = `translateY(${-progressHero * 48}px)`;
        heroCenterRef.current.style.opacity = String(1 - progressHero * 0.75);
      }

      scrubBlocks.forEach(({ el, words }) => {
        const rect = el.getBoundingClientRect();
        const start = vh * 0.88;
        const end = vh * 0.28;
        const p = Math.min(1, Math.max(0, (start - rect.top) / (start - end)));
        const litCount = Math.floor(p * (words.length + 1));
        words.forEach((w, i) => w.classList.toggle("lit", i < litCount));
      });

      revealEls.forEach((el) => {
        if (el.getBoundingClientRect().top < vh * 0.86) {
          el.classList.add("in-view");
        }
      });
    }

    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          onScroll();
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <>
      <section className="hero">
        <canvas id="dither-canvas" ref={ditherCanvasRef} aria-hidden="true" />

        <header className="hero-header">
          <a href="#" className="brand-link" aria-label="Lemmings Biogen Home">
            <img
              className="brand-logo"
              src={logoSrc}
              onError={() => setLogoSrc("/logo.jpg")}
              alt="Lemmings Biogen"
            />
          </a>
          <a
            href={GOOGLE_FORM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="pill-btn"
          >
            Join Us
          </a>
        </header>

        <div className="hero-center" ref={heroCenterRef}>
          <h1
            className="hero-title"
            style={{ fontSize: "clamp(2rem, 3.8vw, 3.25rem)", lineHeight: 1.08 }}
          >
            Catch cancer at stage zero.
          </h1>
          <p
            className="hero-sub"
            style={{ fontSize: "clamp(0.9rem, 1.3vw, 1.1rem)", lineHeight: 1.45 }}
          >
            Non-contact thermal breast screening. Zero touch. Zero radiation.
          </p>

          <form className="waitlist-form" onSubmit={handleWaitlistSubmit}>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              required
            />
            <button type="submit">Book Screening</button>
          </form>
        </div>

        <div className="hero-scroll">
          <a href="#platform" className="scroll-link" aria-label="Scroll to platform">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </a>
        </div>
      </section>

      <main className="monograph" id="platform">
        <div className="container">
          <div className="section-kicker">The Peltier · Direct Screening</div>
          <h2
            className="thesis-headline"
            data-scrub="true"
            style={{ fontSize: "clamp(1.45rem, 2.5vw, 2.2rem)", lineHeight: 1.2 }}
          >
            Human eyes may miss. Technology must not. We are building screening
            women can <em>say yes to</em>.
          </h2>

          <div className="metrics-strip reveal-block">
            <div className="metric-item">
              <div className="metric-num">0.9%</div>
              <p className="metric-desc">
                of Indian women aged 30–49 have ever had a breast examination
                (NFHS-5).
              </p>
            </div>
            <div className="metric-item">
              <div className="metric-num">98,337</div>
              <p className="metric-desc">
                breast cancer deaths in India in 2022 out of 192,020 new cases
                (GLOBOCAN 2022).
              </p>
            </div>
            <div className="metric-item">
              <div className="metric-num">&gt;99% vs 32%</div>
              <p className="metric-desc">
                5-year survival when found localized early versus distant
                late-stage (US SEER).
              </p>
            </div>
          </div>

          <div className="platform-grid">
            <div>
              <div className="stage-block" data-scrub="true">
                <div className="stage-num">STAGE 01 · FOR THE MASSES</div>
                <h3>Non-Contact Thermal Pre-Screening</h3>
                <p>
                  A painless, radiation-free infrared scan compares left-vs-right
                  thermal symmetry to flag early risk signals before a lump is
                  felt.
                </p>
              </div>
              <div className="stage-block" data-scrub="true">
                <div className="stage-num">STAGE 02 · FOR POSITIVE SIGNALS</div>
                <h3>AI Mammography Second Opinion</h3>
                <p>
                  Our second trained model reviews the follow-up mammogram
                  alongside the clinician to reduce missed diagnoses.
                </p>
              </div>
              <p className="boundary-line">We screen. Doctors diagnose.</p>
            </div>

            <div className="symmetry-panel reveal-block">
              <div className="symmetry-top">
                <span className="symmetry-label">
                  Thermal Symmetry · Illustrative Model
                </span>
                <div className="toggle-group">
                  <button
                    type="button"
                    className={`toggle-btn ${!anomaly ? "active" : ""}`}
                    onClick={() => setAnomaly(false)}
                  >
                    Matched
                  </button>
                  <button
                    type="button"
                    className={`toggle-btn ${anomaly ? "active" : ""}`}
                    onClick={() => setAnomaly(true)}
                  >
                    Asymmetry
                  </button>
                </div>
              </div>
              <canvas
                id="symmetry-canvas"
                ref={symCanvasRef}
                width={440}
                height={220}
              />
              <div className="symmetry-caption">
                <span className="symmetry-status">
                  {anomaly
                    ? "Asymmetry flagged · ΔT +1.9°C"
                    : "Bilateral match · ΔT 0.2°C"}
                </span>
                <span>28°C — 36°C</span>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <div className="footer-top">
            <div className="footer-brand">
              <img
                src={footerLogoSrc}
                onError={() => setFooterLogoSrc("/logo.jpg")}
                alt="Lemmings Biogen"
              />
              <p>
                Pre-clinical thermal AI breast screening. Currently in research
                and prototype testing—not yet certified as a standalone clinical
                diagnostic device.
              </p>
            </div>
            <div className="footer-cols">
              <div className="footer-col">
                <h4>Contact</h4>
                <a href="mailto:Lemmingsbiogen@gmail.com">
                  Lemmingsbiogen@gmail.com
                </a>
                <a href="tel:+917091661901">+91 70916 61901</a>
                <a href="tel:+918372910036">+91 83729 10036</a>
              </div>
              <div className="footer-col">
                <h4>Get Involved</h4>
                <a
                  href={GOOGLE_FORM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Join Us
                </a>
                <a
                  href={GOOGLE_FORM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Join Waitlist
                </a>
              </div>
            </div>
          </div>
          <div className="footer-bottom">
            <span>© 2026 Lemmings Biogen. All rights reserved.</span>
            <span>We screen. Doctors diagnose.</span>
          </div>
        </div>
      </footer>
    </>
  );
}