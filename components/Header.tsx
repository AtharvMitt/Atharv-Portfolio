"use client";

import { type MouseEvent, useEffect, useRef, useState } from "react";
import { Brand } from "./Marks";

function applyNextTheme() {
  const root = document.documentElement;
  const theme = root.dataset.theme === "dark" ? "light" : "dark";
  root.dataset.theme = theme;
  try {
    localStorage.setItem("theme", theme);
  } catch {
    // Theme switching still works when the browser blocks storage.
  }
}

function toggleTheme({ currentTarget }: MouseEvent<HTMLButtonElement>) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return applyNextTheme();

  const root = document.documentElement;
  if (!document.startViewTransition) {
    root.classList.add("theme-fade");
    return applyNextTheme();
  }

  const { left, top, width, height } = currentTarget.getBoundingClientRect();
  root.style.setProperty("--theme-origin", `${left + width / 2}px ${top + height / 2}px`);
  document.startViewTransition(applyNextTheme);
}

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const header = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function closeOutside(event: Event) {
      if (!header.current?.contains(event.target as Node)) setMenuOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        toggle.current?.focus();
      }
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  return (
    <header className="site-header" ref={header}>
      <div className="wrap header-row" onClick={(event) => {
        if ((event.target as Element).closest("a")) setMenuOpen(false);
      }}>
        <Brand />
        <div className="header-tools">
          <a className="availability" href="#contact">
            <span aria-hidden="true" /> Open to work
          </a>
          <ThemeButton />
          <button type="button" className="menu-button" aria-controls="navigation" ref={toggle}
            onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen}
            aria-label={menuOpen ? "Close menu" : "Open menu"}>
            <span /><span />
          </button>
        </div>
        <nav id="navigation" aria-label="Main" className={menuOpen ? "open" : ""}>
          <a href="#work">Work</a>
          <a href="#experience">Experience</a>
          <a href="#about">About</a>
          <a href="#contact">Contact</a>
        </nav>
      </div>
    </header>
  );
}

export function ThemeButton() {
  return (
    <button className="theme-button" type="button" onClick={toggleTheme} aria-label="Switch light and dark mode">
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path className="moon" d="M20.8 13.2A9 9 0 0 1 10.7 3.1a9 9 0 1 0 10.1 10.1Z" />
        <g className="sun">
          <circle cx="12" cy="12" r="4.4" />
          <path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4" />
        </g>
      </svg>
    </button>
  );
}
