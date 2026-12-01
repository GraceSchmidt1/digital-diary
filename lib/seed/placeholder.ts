/** A simple landscape illustration used as a stand-in photo until real sample photos are added. */
export function placeholderSvg({
  label,
  sky,
  ground,
  sun,
  width = 800,
  height = 600,
}: {
  label: string;
  sky: string;
  ground: string;
  sun: string;
  width?: number;
  height?: number;
}): string {
  const w = width;
  const h = height;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
  <defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${sky}"/><stop offset="1" stop-color="#fff8e7"/>
  </linearGradient></defs>
  <rect width="${w}" height="${h}" fill="url(#s)"/>
  <circle cx="${w * 0.72}" cy="${h * 0.32}" r="${h * 0.12}" fill="${sun}"/>
  <path d="M0 ${h * 0.7} Q ${w * 0.25} ${h * 0.45} ${w * 0.5} ${h * 0.65} T ${w} ${h * 0.6} V ${h} H 0 Z" fill="${ground}" opacity="0.75"/>
  <path d="M0 ${h * 0.82} Q ${w * 0.35} ${h * 0.68} ${w * 0.7} ${h * 0.8} T ${w} ${h * 0.78} V ${h} H 0 Z" fill="${ground}"/>
  <text x="${w / 2}" y="${h * 0.94}" text-anchor="middle" font-family="sans-serif" font-size="${h * 0.06}" fill="#ffffff" opacity="0.9">${label}</text>
</svg>`;
}

export function placeholderBlob(svg: string): Blob {
  return new Blob([svg], { type: "image/svg+xml" });
}
