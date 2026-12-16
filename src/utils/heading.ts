export function normalizeHeading(deg: number): number {
  const n = Math.round(deg) % 360;
  return n < 0 ? n + 360 : n;
}

export function formatHeading(deg: number): string {
  const d = normalizeHeading(deg);
  const dirs = ['正北', '东北', '正东', '东南', '正南', '西南', '正西', '西北'];
  const idx = Math.round(d / 45) % 8;
  return `${dirs[idx]} ${d}°`;
}

/**
 * Creates a clean camera FOV cone SVG centered at (0, 0).
 * 0 deg points straight North (up), rotating clockwise.
 */
export function createHeadingConeElement(heading: number, visible = true): HTMLDivElement {
  const wrap = document.createElement('div');
  wrap.dataset.headingCone = 'true';
  wrap.className =
    'pointer-events-none absolute left-0 top-0 -translate-x-1/2 -translate-y-1/2 w-28 h-28 transition-opacity duration-200';
  wrap.style.opacity = visible ? '1' : '0';

  const deg = normalizeHeading(heading);
  const gradId = `fov-${deg}-${Math.random().toString(36).slice(2, 7)}`;

  // 64-degree cone centered around North (up): from -32deg to +32deg, radius 52 around (56, 56)
  // x1 = 56 - 52*sin(32°) = 28.44, y1 = 56 - 52*cos(32°) = 11.90
  // x2 = 56 + 52*sin(32°) = 83.56, y2 = 11.90
  wrap.innerHTML = `
    <svg viewBox="0 0 112 112" class="w-full h-full overflow-visible" style="transform: rotate(${deg}deg);">
      <defs>
        <radialGradient id="${gradId}" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#0d9488" stop-opacity="0.52" />
          <stop offset="65%" stop-color="#0d9488" stop-opacity="0.22" />
          <stop offset="100%" stop-color="#0d9488" stop-opacity="0.02" />
        </radialGradient>
      </defs>
      <path d="M56 56 L28.44 11.90 A52 52 0 0 1 83.56 11.90 Z" fill="url(#${gradId})" />
      <line x1="56" y1="56" x2="56" y2="10" stroke="#0f766e" stroke-width="1.6" stroke-dasharray="3 2.5" stroke-opacity="0.85" />
      <polygon points="56,5 52.2,13 59.8,13" fill="#0f766e" />
    </svg>
  `;

  return wrap;
}
