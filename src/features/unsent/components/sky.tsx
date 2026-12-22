"use client";

import { useId, type ReactNode } from "react";
import { starPlace } from "../effects/star-place";
import { useUnsent, type UnsentState } from "../model/unsent.store";

/** The longer the letter, the later it gets. Only its length is used. */
const nightfall = ({ stage, content, closingIndex }: UnsentState) =>
  stage !== "writing" || closingIndex > 0
    ? 1
    : Math.round((1 - Math.exp(-content.length / 160)) * 50) / 50;

/** The same sky on the server and in the browser. */
const STARS = (() => {
  let seed = 20261222;
  const random = () => {
    seed = (seed * 48271) % 2147483647;
    return seed / 2147483647;
  };
  return Array.from({ length: 150 }, () => ({
    x: `${(random() * 100).toFixed(1)}%`,
    // Thinner towards the horizon.
    y: `${(random() ** 1.5 * 72).toFixed(1)}%`,
    r: (0.4 + random() ** 3 * 1.1).toFixed(2),
  }));
})();

function Stars({ groups }: { groups: number[] }) {
  return (
    <svg className="stars">
      {groups.map((group) => (
        <g key={group} className="twinkle">
          {STARS.filter((_, index) => index % 3 === group).map((star, index) => (
            <circle key={index} cx={star.x} cy={star.y} r={star.r} />
          ))}
        </g>
      ))}
    </svg>
  );
}

/** Hills keep their slope on every screen: the sides are cropped instead. */
function Hills({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 1200 300" preserveAspectRatio="xMidYMax slice">
      {children}
    </svg>
  );
}

function Land() {
  const glow = useId();
  return (
    <div className="land">
      <Hills>
        <path className="ridge-far" d="M0 118C90 92 150 60 238 74S372 128 470 104 610 34 716 52 880 122 968 98 1110 58 1200 80V300H0Z" />
      </Hills>
      <div className="mist" />
      <Hills>
        <radialGradient id={glow}>
          <stop stopColor="#ffc46e" stopOpacity="0.75" />
          <stop offset="1" stopColor="#ffc46e" stopOpacity="0" />
        </radialGradient>
        <path className="ridge-mid" d="M0 150C120 168 210 116 330 122S520 176 640 160 800 104 930 118 1100 164 1200 140V300H0Z" />
        {/* Someone else is still awake. */}
        <circle cx="703.5" cy="156" r="15" fill={`url(#${glow})`} />
        <rect x="702" y="154" width="3" height="4" fill="#ffd590" />
      </Hills>
      <div className="mist mist-low" />
      <Hills>
        <path className="ridge-near" d="M0 176C160 150 300 190 460 186S740 152 900 164 1090 190 1200 172V300H0Z" />
      </Hills>
    </div>
  );
}

/** Two finished skies, one over the other, so dusk to night is only a fade. */
export function Sky() {
  const night = useUnsent(nightfall);
  const released = useUnsent((state) => state.closingIndex);

  return (
    <div className="sky" aria-hidden="true" data-night={night}>
      <div className="dusk">
        <Stars groups={[0]} />
        <Land />
      </div>
      <div className="night" style={{ opacity: night }}>
        <Stars groups={[0, 1, 2]} />
        <Land />
      </div>
      {Array.from({ length: released }, (_, index) => {
        const { x, y } = starPlace(index);
        return (
          <span
            key={index}
            data-testid="letter-star"
            className="letter-star"
            style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
          />
        );
      })}
    </div>
  );
}
