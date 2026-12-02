import type { ReactNode } from "react";

/**
 * Original sticker artwork: simple shapes on a 24×24 grid, drawn in one colour
 * (`currentColor`) with white details, so any colour works.
 */

export interface StickerDef {
  id: string;
  name: string;
  art: ReactNode;
}

const WHITE = "#ffffff";

export const STICKERS: StickerDef[] = [
  {
    id: "star",
    name: "Star",
    art: (
      <path d="M12 2l2.9 6.9 7.1.6-5.4 4.7 1.7 7.3L12 17.8 5.7 21.5l1.7-7.3L2 9.5l7.1-.6z" />
    ),
  },
  {
    id: "heart",
    name: "Heart",
    art: (
      <path d="M12 21 3.6 12.4A4.9 4.9 0 0 1 12 6.6a4.9 4.9 0 0 1 8.4 5.8z" />
    ),
  },
  {
    id: "arrow",
    name: "Arrow",
    art: (
      <>
        <path
          d="M3 17c4-7 9-9 14-8"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.4}
          strokeLinecap="round"
        />
        <path d="M15 4.5 21.5 9 15 13.5z" />
      </>
    ),
  },
  {
    id: "plane",
    name: "Paper plane",
    art: (
      <>
        <path d="M2 11.5 22 3l-5.5 18-5-6.5z" />
        <path d="M11.5 14.5 22 3l-12 10.5z" fill={WHITE} opacity={0.45} />
      </>
    ),
  },
  {
    id: "sun",
    name: "Sun",
    art: (
      <>
        <circle cx={12} cy={12} r={4.5} />
        <g stroke="currentColor" strokeWidth={2} strokeLinecap="round">
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <line
              key={deg}
              x1={12}
              y1={2.5}
              x2={12}
              y2={5}
              transform={`rotate(${deg} 12 12)`}
            />
          ))}
        </g>
      </>
    ),
  },
  {
    id: "pin",
    name: "Map pin",
    art: (
      <>
        <path d="M12 22.5s7-7.3 7-12.8a7 7 0 0 0-14 0c0 5.5 7 12.8 7 12.8z" />
        <circle cx={12} cy={9.7} r={2.6} fill={WHITE} />
      </>
    ),
  },
  {
    id: "camera",
    name: "Camera",
    art: (
      <>
        <rect x={2} y={7} width={20} height={14} rx={2.5} />
        <rect x={8} y={4} width={8} height={4} rx={1} />
        <circle
          cx={12}
          cy={14}
          r={4}
          fill="none"
          stroke={WHITE}
          strokeWidth={1.8}
        />
        <circle cx={18.5} cy={10} r={1} fill={WHITE} />
      </>
    ),
  },
  {
    id: "leaf",
    name: "Leaf",
    art: (
      <>
        <path d="M20.5 3.5C9 3.5 3.5 9.5 3.5 17.5c0 1 .2 2 .5 3 6.5 0 16.5-3 16.5-17z" />
        <path
          d="M4.5 20 15 9"
          stroke={WHITE}
          strokeWidth={1.3}
          strokeLinecap="round"
          opacity={0.7}
        />
      </>
    ),
  },
  {
    id: "ticket",
    name: "Ticket stub",
    art: (
      <>
        <path d="M2 6.5h20v3.8a1.9 1.9 0 0 0 0 3.4v3.8H2v-3.8a1.9 1.9 0 0 0 0-3.4z" />
        <path
          d="M16 7.5v9"
          stroke={WHITE}
          strokeWidth={1.2}
          strokeDasharray="1.5 1.5"
        />
      </>
    ),
  },
  {
    id: "flower",
    name: "Flower",
    art: (
      <>
        {[0, 72, 144, 216, 288].map((deg) => (
          <circle
            key={deg}
            cx={12}
            cy={6.5}
            r={4}
            transform={`rotate(${deg} 12 12)`}
          />
        ))}
        <circle cx={12} cy={12} r={3} fill={WHITE} opacity={0.85} />
      </>
    ),
  },
  {
    id: "cloud",
    name: "Cloud",
    art: (
      <path d="M7 19a5 5 0 0 1-.6-10A6.5 6.5 0 0 1 19 9.5 4.8 4.8 0 0 1 18.2 19z" />
    ),
  },
  {
    id: "moon",
    name: "Moon",
    art: <path d="M20 15.5A8.5 8.5 0 1 1 9.5 3a7 7 0 0 0 10.5 12.5z" />,
  },
];

const byId = new Map(STICKERS.map((s) => [s.id, s]));

/** Unknown ids fall back to the star. */
export function getSticker(id: string): StickerDef {
  return byId.get(id) ?? STICKERS[0]!;
}

export function StickerArt({
  id,
  color,
  label,
}: {
  id: string;
  color: string;
  label?: string;
}) {
  const sticker = getSticker(id);
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-full w-full drop-shadow"
      fill="currentColor"
      style={{ color }}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {sticker.art}
    </svg>
  );
}
