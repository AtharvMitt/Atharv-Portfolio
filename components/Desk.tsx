"use client";

import Image from "next/image";
import { useState } from "react";

const displays = ["Trading chart", "Profile terminal", "Coffee break"];
const volumes = [10, 15, 11, 23, 16, 8, 14, 21, 13, 28, 19, 9, 14, 18, 30, 25, 10, 15, 12, 21, 32, 25, 14, 17, 26, 16, 11, 23, 33, 20, 27];

function Chart() {
  return (
    <g>
      <path stroke="#504e47" strokeWidth="1.2" strokeDasharray="2 4"
        d="M53 97H274M53 123H274M53 149H274M53 175H274M83 78V207M124 78V207M165 78V207M206 78V207M247 78V207" />
      <path d="m58 58 9 7-9 7m15-1h13" stroke="#fff9e9" fill="none" strokeWidth="4" />
      <g fill="#fff9e9">
        <circle cx="243" cy="62" r="2.7" /><circle cx="255" cy="62" r="2.7" /><circle cx="267" cy="62" r="2.7" />
      </g>
      {volumes.map((height, i) => (
        <rect key={i} x={55 + i * 7.15} y={207 - height} width="4.3" height={height}
          rx=".8" fill={i % 3 === 1 || height > 25 ? "var(--lime)" : "#fff5df"} />
      ))}
      <path className="plot" pathLength="1" fill="none" stroke="var(--lime)" strokeWidth="5.5"
        d="m55 160 15-16 8 7 20-25 9 10 14-13 11 14 22-32 12 7 9-11 15 22 10-9 12 5 18-26 12 7 23-25" />
      <circle className="plot-end" cx="265" cy="75" r="5.8" fill="var(--lime)" />
    </g>
  );
}

function Terminal() {
  return (
    <g fontFamily="monospace" fontSize="21" fontWeight="bold" fill="#fff9e9">
      <text x="55" y="81" fill="var(--lime)">&gt; whoami</text>
      <text x="55" y="110">Atharv Mittal</text>
      <text x="55" y="158" fill="var(--lime)">&gt; cat status</text>
      <text x="55" y="187">Open to work</text>
      <rect className="cursor" x="215" y="169" width="12" height="22" />
    </g>
  );
}

function Coffee() {
  return (
    <g transform="translate(83 55)" fill="var(--lime)">
      <path d="M22 59h103v8h26v9h8v31h-9v9h-25v9h-10v9H33v-9H22Zm103 19v27h16v-6h6V84h-6v-6Z" fillRule="evenodd" />
      <path fill="#fff9e9" d="M12 142h124v7H12Zm29-67h9v33h-9Zm0 34h18v9H41Z" />
      <path className="steam" fill="none" stroke="#fff9e9" strokeWidth="7" strokeLinecap="square"
        d="M49 42V30h-8V20h8V9m26 31V30h-8V16h8V4m25 38V31h-8V20h8v-9" />
    </g>
  );
}

export function Desk() {
  const [screen, setScreen] = useState(0);

  return (
    <div className="desk">
      <button type="button" onClick={() => setScreen((screen + 1) % displays.length)}
        aria-label="Change the computer display" aria-describedby="screen-status">
        <Image src="/desk.svg" alt="Illustrated retro computer, steaming coffee mug and houseplant"
          width={720} height={598} preload unoptimized draggable={false} />
        <svg viewBox="0 0 720 598" aria-hidden="true" strokeLinecap="round" strokeLinejoin="round">
          <g key={screen} className="screen" transform="matrix(1 .09 -.025 1 144 86)">
            {screen === 0 ? <Chart /> : screen === 1 ? <Terminal /> : <Coffee />}
          </g>
          <g fill="none">
            <path d="M92 152 48 199l24-3-13 35 48-54-27 5Z" fill="var(--accent)" stroke="currentColor" strokeWidth="3.8" />
            <path d="M493 37q11-20 21-3t21-2q10-17 21-2" stroke="currentColor" strokeWidth="5" />
            <path className="desk-rays" d="M77 43q16 9 40 32M123 13q7 15 12 40M65 95l38 3" stroke="var(--accent)" strokeWidth="7" />
          </g>
          <g className="desk-hint">
            <text x="585" y="130" transform="rotate(7 585 130)" fill="currentColor">
              <tspan className="click-hint">click me!</tspan><tspan className="tap-hint">tap me!</tspan>
            </text>
            <path d="M666 159q-8 45-76 37m16-12-18 12 15 15" stroke="currentColor" fill="none" strokeWidth="3.6" />
          </g>
        </svg>
      </button>
      <span id="screen-status" role="status" className="sr-only">{displays[screen]}</span>
    </div>
  );
}
