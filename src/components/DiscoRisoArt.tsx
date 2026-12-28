import React from 'react';

export interface RisoPalette {
  pageFill: string;
  inkPrimary: string;
  inkSecondary: string;
  inkSoft: string;
  highlightFill: string;
  mutedMetaFill: string;
  cutLineStroke: string;
  headlineFont: string;
  metaFont: string;
}

interface StippleDot {
  x: number;
  y: number;
  r: number;
  tone: 'primary' | 'secondary' | 'soft';
}

interface DiscoFacet {
  points: string;
  fillKind: 'dark' | 'mid' | 'light';
  stipplePoints: Array<{ x: number; y: number; r: number }>;
}

/** Deterministic seeded PRNG so vector stipple artwork is 100% identical across renders and PDF exports. */
function createSeededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

/** Point-in-polygon check for deterministic stipple filling inside organic vector silhouettes. */
function isPointInPolygon(
  px: number,
  py: number,
  polygon: ReadonlyArray<[number, number]>
): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i][0];
    const yi = polygon[i][1];
    const xj = polygon[j][0];
    const yj = polygon[j][1];
    const intersect =
      yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/** Compute shortest distance from a point to polygon edges for edge-concentrated risograph shading. */
function distanceToPolygonEdge(
  px: number,
  py: number,
  polygon: ReadonlyArray<[number, number]>
): number {
  let minSq = Infinity;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const ax = polygon[j][0];
    const ay = polygon[j][1];
    const bx = polygon[i][0];
    const by = polygon[i][1];
    const dx = bx - ax;
    const dy = by - ay;
    const lenSq = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
    const cx = ax + t * dx;
    const cy = ay + t * dy;
    const dSq = (px - cx) * (px - cx) + (py - cy) * (py - cy);
    if (dSq < minSq) minSq = dSq;
  }
  return Math.sqrt(minSq);
}

/** Generate organic stipple grain inside an arbitrary polygon with optional directional shadow bias. */
function buildPolygonStipple(
  polygon: ReadonlyArray<[number, number]>,
  options: {
    seed: number;
    count: number;
    shadowFocus?: [number, number];
    shadowRadius?: number;
    edgeBias?: number;
    minR?: number;
    maxR?: number;
  }
): StippleDot[] {
  const rand = createSeededRandom(options.seed);
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [x, y] of polygon) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }

  const dots: StippleDot[] = [];
  const edgeBias = options.edgeBias ?? 12;
  const minR = options.minR ?? 0.9;
  const maxR = options.maxR ?? 2.1;
  let attempts = 0;
  const maxAttempts = options.count * 18;

  while (dots.length < options.count && attempts < maxAttempts) {
    attempts += 1;
    const x = minX + rand() * (maxX - minX);
    const y = minY + rand() * (maxY - minY);
    if (!isPointInPolygon(x, y, polygon)) continue;

    const edgeDist = distanceToPolygonEdge(x, y, polygon);
    let weight = edgeDist < edgeBias ? 0.95 : 0.28;

    if (options.shadowFocus) {
      const sdx = x - options.shadowFocus[0];
      const sdy = y - options.shadowFocus[1];
      const sDist = Math.sqrt(sdx * sdx + sdy * sdy);
      const sRad = options.shadowRadius ?? 90;
      const focusFactor = Math.max(0, 1 - sDist / sRad);
      weight = Math.min(1, weight + focusFactor * 0.85);
    }

    if (rand() > weight) continue;

    const r = round1(minR + rand() * (maxR - minR) * (0.55 + weight * 0.45));
    const toneRoll = rand();
    const tone: StippleDot['tone'] =
      toneRoll < 0.62 ? 'primary' : toneRoll < 0.88 ? 'secondary' : 'soft';

    dots.push({ x: round1(x), y: round1(y), r, tone });
  }

  return dots;
}

/**
 * 3D spherical mirror facet projection for the disco ball.
 * Tilts the sphere slightly forward/sideways for an authentic editorial disco silhouette.
 */
function buildDiscoBallData(cx: number, cy: number, radius: number) {
  const rand = createSeededRandom(1978);
  const latBands = 13;
  const lonBands = 22;
  const tiltX = 0.24;
  const tiltZ = -0.22;

  const project = (lat: number, lon: number) => {
    const cosLat = Math.cos(lat);
    let x = cosLat * Math.sin(lon);
    let y = Math.sin(lat);
    let z = cosLat * Math.cos(lon);

    // Rotate around X axis (slight downward tilt)
    const y1 = y * Math.cos(tiltX) - z * Math.sin(tiltX);
    const z1 = y * Math.sin(tiltX) + z * Math.cos(tiltX);
    y = y1;
    z = z1;

    // Rotate around Z axis (jaunty retro tilt matching reference)
    const x2 = x * Math.cos(tiltZ) - y * Math.sin(tiltZ);
    const y2 = x * Math.sin(tiltZ) + y * Math.cos(tiltZ);
    x = x2;
    y = y2;

    return {
      x: round1(cx + x * radius),
      y: round1(cy + y * radius),
      nx: x,
      ny: y,
      nz: z,
    };
  };

  const facets: DiscoFacet[] = [];

  for (let i = 0; i < latBands; i++) {
    const lat0 = -Math.PI / 2 + (i / latBands) * Math.PI;
    const lat1 = -Math.PI / 2 + ((i + 1) / latBands) * Math.PI;
    const latMid = (lat0 + lat1) / 2;

    for (let j = 0; j < lonBands; j++) {
      const lon0 = -Math.PI / 2 + (j / lonBands) * Math.PI;
      const lon1 = -Math.PI / 2 + ((j + 1) / lonBands) * Math.PI;
      const lonMid = (lon0 + lon1) / 2;

      const center = project(latMid, lonMid);
      if (center.nz <= 0.06) continue;

      const p00 = project(lat0, lon0);
      const p10 = project(lat0, lon1);
      const p11 = project(lat1, lon1);
      const p01 = project(lat1, lon0);

      if (p00.nz < -0.15 || p10.nz < -0.15 || p11.nz < -0.15 || p01.nz < -0.15) {
        continue;
      }

      // Sculpt the bold diagonal reflection band & specular disco highlights from the reference poster
      const diagBand = Math.abs(center.nx * 0.72 - center.ny * 0.92 + 0.08);
      const lowerShadow = center.ny > 0.28 ? (center.ny - 0.28) * 1.4 : 0;
      const upperHighlight =
        center.nx < -0.15 && center.ny < -0.12
          ? 0.45
          : center.nx > 0.25 && center.ny < -0.22
            ? 0.35
            : 0;

      const checkerNoise = ((i * 7 + j * 13) % 5) * 0.08 + rand() * 0.34;
      const darknessScore =
        (diagBand < 0.34 ? 0.62 : 0.12) + lowerShadow + checkerNoise - upperHighlight;

      const fillKind: DiscoFacet['fillKind'] =
        darknessScore > 0.72 ? 'dark' : darknessScore > 0.45 ? 'mid' : 'light';

      const stipplePoints: Array<{ x: number; y: number; r: number }> = [];
      if (fillKind === 'mid' || (fillKind === 'light' && rand() > 0.68)) {
        const dotCount = fillKind === 'mid' ? 3 : 1;
        for (let d = 0; d < dotCount; d++) {
          const u = 0.22 + rand() * 0.56;
          const v = 0.22 + rand() * 0.56;
          const sx =
            (1 - u) * (1 - v) * p00.x +
            u * (1 - v) * p10.x +
            u * v * p11.x +
            (1 - u) * v * p01.x;
          const sy =
            (1 - u) * (1 - v) * p00.y +
            u * (1 - v) * p10.y +
            u * v * p11.y +
            (1 - u) * v * p01.y;
          stipplePoints.push({
            x: round1(sx),
            y: round1(sy),
            r: round1(0.8 + rand() * 1.1),
          });
        }
      }

      facets.push({
        points: `${p00.x},${p00.y} ${p10.x},${p10.y} ${p11.x},${p11.y} ${p01.x},${p01.y}`,
        fillKind,
        stipplePoints,
      });
    }
  }

  // Rim stipple specks around the outer edge of the disco ball
  const rimDots: StippleDot[] = [];
  for (let k = 0; k < 78; k++) {
    const angle = (k / 78) * Math.PI * 2 + (rand() - 0.5) * 0.06;
    const radJitter = radius - 3 + rand() * 5.2;
    rimDots.push({
      x: round1(cx + Math.cos(angle) * radJitter),
      y: round1(cy + Math.sin(angle) * radJitter),
      r: round1(0.8 + rand() * 1.25),
      tone: rand() > 0.35 ? 'primary' : 'secondary',
    });
  }

  return { facets, rimDots };
}

/** Build deterministic pure-vector starburst geometry + radiating riso halftone stipple halo. */
function buildStarburstData(radius: number, seed: number) {
  const rand = createSeededRandom(seed);
  const points = 8;

  const makeStarPoly = (outerR: number, innerR: number, rotOffset = 0) => {
    const coords: string[] = [];
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const angle = (i * Math.PI) / points - Math.PI / 2 + rotOffset;
      coords.push(`${round1(Math.cos(angle) * r)},${round1(Math.sin(angle) * r)}`);
    }
    return coords.join(' ');
  };

  const primaryPoly = makeStarPoly(radius * 0.72, radius * 0.21);
  const secondaryPoly = makeStarPoly(radius * 0.54, radius * 0.29, Math.PI / 8);

  const haloDots: StippleDot[] = [];
  const dotsPerRay = Math.max(4, Math.round(radius / 5.5));

  for (let ray = 0; ray < points; ray++) {
    const baseAngle = (ray * Math.PI * 2) / points - Math.PI / 2;
    for (let step = 0; step < dotsPerRay; step++) {
      const t = (step + 0.4) / dotsPerRay;
      const dist = radius * (0.45 + t * 0.68);
      const spread = (1 - t * 0.55) * 0.18;
      const a = baseAngle + (rand() - 0.5) * spread;
      const dotR = round1(Math.max(0.65, (1 - t * 0.65) * Math.min(2.1, radius * 0.048)));
      haloDots.push({
        x: round1(Math.cos(a) * dist),
        y: round1(Math.sin(a) * dist),
        r: dotR,
        tone: t < 0.45 ? 'primary' : t < 0.78 ? 'secondary' : 'soft',
      });
    }
  }

  // Soft scattered aura ring around the center
  const auraCount = Math.max(8, Math.round(radius * 0.55));
  for (let i = 0; i < auraCount; i++) {
    const a = rand() * Math.PI * 2;
    const dist = radius * (0.28 + rand() * 0.48);
    haloDots.push({
      x: round1(Math.cos(a) * dist),
      y: round1(Math.sin(a) * dist),
      r: round1(0.65 + rand() * Math.min(1.4, radius * 0.036)),
      tone: rand() > 0.45 ? 'secondary' : 'soft',
    });
  }

  return { primaryPoly, secondaryPoly, haloDots };
}

// Precomputed pure-vector geometry for the 540 × 720 poster artboard
const DISCO_BALL_CX = 172;
const DISCO_BALL_CY = 205;
const DISCO_BALL_R = 108;
const DISCO_BALL_DATA = buildDiscoBallData(DISCO_BALL_CX, DISCO_BALL_CY, DISCO_BALL_R);

// Left hand silhouette cradling the disco ball from below/left (kept strictly inside x >= 2)
const LEFT_HAND_POLYGON: ReadonlyArray<[number, number]> = [
  [2, 344],
  [18, 304],
  [28, 258],
  [35, 212],
  [44, 184],
  [54, 192],
  [56, 224],
  [58, 260],
  [76, 294],
  [116, 314],
  [164, 318],
  [208, 304],
  [244, 282],
  [264, 276],
  [266, 290],
  [246, 314],
  [222, 336],
  [188, 354],
  [142, 368],
  [86, 376],
  [42, 398],
  [2, 434],
];

const LEFT_HAND_STIPPLE = buildPolygonStipple(LEFT_HAND_POLYGON, {
  seed: 3104,
  count: 240,
  shadowFocus: [122, 332],
  shadowRadius: 120,
  edgeBias: 15,
  minR: 0.9,
  maxR: 2.25,
});

// Champagne flute liquid & glass wall stipple (in local flute coordinates before -9deg rotation)
const FLUTE_LIQUID_POLYGON: ReadonlyArray<[number, number]> = [
  [-45, -108],
  [45, -108],
  [42, -55],
  [36, 4],
  [25, 56],
  [12, 86],
  [-12, 86],
  [-25, 56],
  [-36, 4],
  [-42, -55],
];

const FLUTE_GLASS_STIPPLE = buildPolygonStipple(FLUTE_LIQUID_POLYGON, {
  seed: 4412,
  count: 195,
  shadowFocus: [-16, 28],
  shadowRadius: 88,
  edgeBias: 14,
  minR: 0.85,
  maxR: 2.1,
});

// Right hand holding the champagne flute stem (entering from right edge x = 538)
const RIGHT_HAND_POLYGON: ReadonlyArray<[number, number]> = [
  [352, 326],
  [378, 312],
  [416, 314],
  [468, 328],
  [538, 364],
  [538, 466],
  [486, 452],
  [436, 432],
  [390, 418],
  [354, 404],
  [346, 384],
  [352, 364],
  [348, 344],
];

const RIGHT_HAND_STIPPLE = buildPolygonStipple(RIGHT_HAND_POLYGON, {
  seed: 7821,
  count: 235,
  shadowFocus: [432, 396],
  shadowRadius: 105,
  edgeBias: 15,
  minR: 0.95,
  maxR: 2.35,
});

const STARBURST_PRESETS = {
  sm: buildStarburstData(19, 901),
  md: buildStarburstData(34, 902),
  lg: buildStarburstData(46, 903),
  xl: buildStarburstData(55, 904),
};

function resolveToneColor(tone: StippleDot['tone'], palette: RisoPalette): string {
  if (tone === 'primary') return palette.inkPrimary;
  if (tone === 'secondary') return palette.inkSecondary;
  return palette.inkSoft;
}

export interface RisoStarburstProps {
  cx: number;
  cy: number;
  size: keyof typeof STARBURST_PRESETS;
  palette: RisoPalette;
  scale?: number;
}

export function RisoStarburst({
  cx,
  cy,
  size,
  palette,
  scale = 1,
}: RisoStarburstProps) {
  const data = STARBURST_PRESETS[size];
  const transform =
    scale === 1 ? `translate(${cx}, ${cy})` : `translate(${cx}, ${cy}) scale(${scale})`;

  return (
    <g transform={transform}>
      {data.haloDots.map((dot, idx) => (
        <circle
          key={idx}
          cx={dot.x}
          cy={dot.y}
          r={dot.r}
          fill={resolveToneColor(dot.tone, palette)}
        />
      ))}
      <polygon points={data.secondaryPoly} fill={palette.inkSecondary} />
      <polygon points={data.primaryPoly} fill={palette.inkPrimary} />
    </g>
  );
}

export interface DiscoRisoCenterpieceProps {
  palette: RisoPalette;
  showBottomStarbursts?: boolean;
}

/**
 * Pure-vector Risograph disco ball + cradling left hand + champagne flute + holding right hand
 * composed for the 540 × 720 poster coordinate space. Zero SVG filters, zero raster images.
 */
export function DiscoRisoCenterpiece({
  palette,
  showBottomStarbursts = true,
}: DiscoRisoCenterpieceProps) {
  return (
    <g>
      {/* Top-Left & Right Starbursts */}
      <RisoStarburst cx={48} cy={104} size="sm" palette={palette} scale={1.08} />
      <RisoStarburst cx={466} cy={126} size="xl" palette={palette} />
      <RisoStarburst cx={464} cy={218} size="sm" palette={palette} scale={0.95} />
      <RisoStarburst cx={280} cy={354} size="md" palette={palette} scale={1.02} />
      {showBottomStarbursts ? (
        <>
          <RisoStarburst cx={482} cy={584} size="lg" palette={palette} />
          <RisoStarburst cx={482} cy={660} size="sm" palette={palette} scale={0.92} />
        </>
      ) : null}

      {/* === LEFT SIDE: FACETED 3D MIRROR DISCO BALL === */}
      <g>
        {/* Base sphere knockout */}
        <circle
          cx={DISCO_BALL_CX}
          cy={DISCO_BALL_CY}
          r={DISCO_BALL_R}
          fill={palette.highlightFill}
          stroke={palette.inkPrimary}
          strokeWidth={1.35}
        />

        {/* Projected 3D mirror tiles */}
        {DISCO_BALL_DATA.facets.map((facet, idx) => (
          <g key={idx}>
            <polygon
              points={facet.points}
              fill={
                facet.fillKind === 'dark'
                  ? palette.inkPrimary
                  : facet.fillKind === 'mid'
                    ? palette.inkSoft
                    : palette.highlightFill
              }
              stroke={palette.inkPrimary}
              strokeWidth={0.65}
              strokeLinejoin="round"
            />
            {facet.stipplePoints.map((pt, sIdx) => (
              <circle
                key={sIdx}
                cx={pt.x}
                cy={pt.y}
                r={pt.r}
                fill={palette.inkPrimary}
              />
            ))}
          </g>
        ))}

        {/* Crisp specular highlights on upper-left & center-left tiles */}
        <polygon
          points="116,136 135,129 139,145 120,151"
          fill={palette.highlightFill}
          stroke={palette.inkPrimary}
          strokeWidth={0.75}
        />
        <polygon
          points="142,126 162,122 165,137 146,141"
          fill={palette.highlightFill}
          stroke={palette.inkPrimary}
          strokeWidth={0.75}
        />
        <polygon
          points="204,132 222,139 216,154 199,147"
          fill={palette.highlightFill}
          stroke={palette.inkPrimary}
          strokeWidth={0.75}
        />

        {/* Stippled outer rim grain */}
        {DISCO_BALL_DATA.rimDots.map((dot, idx) => (
          <circle
            key={idx}
            cx={dot.x}
            cy={dot.y}
            r={dot.r}
            fill={resolveToneColor(dot.tone, palette)}
          />
        ))}
      </g>

      {/* === LEFT HAND CRADLING THE DISCO BALL === */}
      <g>
        {/* Clean silhouette knockout under the sphere */}
        <path
          d="M 2 346 C 14 316, 24 276, 30 236 C 34 206, 39 182, 46 180 C 55 178, 59 208, 59 242 C 59 266, 68 289, 86 303 C 114 322, 166 327, 206 310 C 228 300, 248 283, 260 274 C 268 269, 273 277, 265 289 C 254 306, 232 329, 206 346 C 176 365, 136 374, 92 380 C 58 386, 26 408, 2 436 Z"
          fill={palette.highlightFill}
        />

        {/* Bold curved shadow mass cupping the underside of the disco ball */}
        <path
          d="M 48 258 C 52 288, 72 310, 108 322 C 154 336, 198 328, 232 308 C 212 332, 174 348, 126 348 C 82 348, 52 330, 38 300 C 32 286, 34 268, 42 252 Z"
          fill={palette.inkPrimary}
        />

        {/* Thumb dark inner contour & palm ridge */}
        <path
          d="M 38 192 C 45 186, 51 196, 52 222 C 53 250, 58 276, 72 296 C 58 294, 44 274, 41 244 C 38 220, 34 204, 38 192 Z"
          fill={palette.inkPrimary}
        />

        {/* Wrist deep riso shadow wedge */}
        <path
          d="M 2 356 C 14 332, 24 308, 34 294 C 42 318, 54 340, 74 354 C 48 364, 22 382, 2 404 Z"
          fill={palette.inkPrimary}
        />

        {/* Fingertip curling shadow ticks */}
        <path
          d="M 226 300 C 242 291, 254 281, 264 276 C 266 283, 256 297, 240 310 Z"
          fill={palette.inkPrimary}
        />
        <path
          d="M 206 330 C 228 320, 246 307, 259 298 C 254 310, 234 328, 208 342 Z"
          fill={palette.inkSecondary}
        />

        {/* Deterministic riso stipple grain across the hand */}
        {LEFT_HAND_STIPPLE.map((dot, idx) => (
          <circle
            key={idx}
            cx={dot.x}
            cy={dot.y}
            r={dot.r}
            fill={resolveToneColor(dot.tone, palette)}
          />
        ))}

        {/* Crisp broken-style outer hand outline */}
        <path
          d="M 2 346 C 14 316, 24 276, 30 236 C 34 206, 39 182, 46 180 C 55 178, 59 208, 59 242 C 59 266, 68 289, 86 303"
          fill="none"
          stroke={palette.inkPrimary}
          strokeWidth={1.6}
          strokeLinecap="round"
        />
        <path
          d="M 2 436 C 28 408, 58 386, 94 380 C 138 373, 178 364, 210 344 C 234 328, 254 306, 266 288"
          fill="none"
          stroke={palette.inkPrimary}
          strokeWidth={1.6}
          strokeLinecap="round"
        />
      </g>

      {/* === RIGHT SIDE: TILTED CHAMPAGNE FLUTE === */}
      <g transform="translate(362, 212) rotate(-9.5)">
        {/* Glass base & foot (peeking beneath the hand) */}
        <ellipse
          cx={0}
          cy={208}
          rx={56}
          ry={12.5}
          fill={palette.highlightFill}
          stroke={palette.inkPrimary}
          strokeWidth={1.7}
        />
        <path
          d="M -46 211 C -20 218, 20 218, 46 211"
          fill="none"
          stroke={palette.inkPrimary}
          strokeWidth={2.4}
          strokeLinecap="round"
        />
        <ellipse
          cx={0}
          cy={206}
          rx={32}
          ry={5.5}
          fill="none"
          stroke={palette.inkSecondary}
          strokeWidth={1.1}
          strokeDasharray="3 3"
        />

        {/* Slender glass stem */}
        <path
          d="M -5.5 84 L -6.5 204 C -2 207, 2 207, 6.5 204 L 5.5 84 Z"
          fill={palette.highlightFill}
          stroke={palette.inkPrimary}
          strokeWidth={1.4}
        />
        <line
          x1={-2.5}
          y1={88}
          x2={-3}
          y2={201}
          stroke={palette.inkPrimary}
          strokeWidth={2.2}
        />

        {/* Flute bowl base knockout */}
        <path
          d="M -48 -164 L 48 -164 C 49 -95, 45 -22, 34 36 C 26 70, 14 86, 0 88 C -14 86, -26 70, -34 36 C -45 -22, -49 -95, -48 -164 Z"
          fill={palette.highlightFill}
        />

        {/* Left & right heavy liquid edge shading */}
        <path
          d="M -45 -108 C -45 -44, -40 16, -26 58 C -19 76, -10 86, 0 88 C -8 76, -14 54, -19 18 C -25 -26, -28 -68, -28 -108 Z"
          fill={palette.inkPrimary}
        />
        <path
          d="M 45 -108 C 45 -44, 40 16, 26 58 C 21 72, 13 82, 4 87 C 14 72, 22 44, 27 4 C 32 -36, 34 -74, 34 -108 Z"
          fill={palette.inkPrimary}
        />

        {/* Champagne liquid stipple field */}
        {FLUTE_GLASS_STIPPLE.map((dot, idx) => (
          <circle
            key={idx}
            cx={dot.x}
            cy={dot.y}
            r={dot.r}
            fill={resolveToneColor(dot.tone, palette)}
          />
        ))}

        {/* Liquid meniscus surface line */}
        <ellipse
          cx={0}
          cy={-108}
          rx={45}
          ry={7.5}
          fill={palette.highlightFill}
          stroke={palette.inkPrimary}
          strokeWidth={1.5}
        />
        <path
          d="M -43 -106 C -18 -99, 18 -99, 43 -106"
          fill="none"
          stroke={palette.inkPrimary}
          strokeWidth={2}
        />

        {/* Rising sparkling vector bubbles */}
        {[
          { x: -10, y: 54, r: 3.2 },
          { x: 6, y: 42, r: 2.5 },
          { x: -3, y: 24, r: 4.4 },
          { x: 11, y: 8, r: 3.1 },
          { x: -14, y: -6, r: 4.8 },
          { x: 4, y: -24, r: 5.4 },
          { x: -18, y: -42, r: 3.6 },
          { x: 14, y: -52, r: 4.2 },
          { x: -4, y: -68, r: 5.6 },
          { x: 16, y: -78, r: 3.2 },
          { x: -16, y: -86, r: 4.0 },
          { x: 2, y: -95, r: 3.5 },
          { x: -24, y: -98, r: 2.6 },
        ].map((b, idx) => (
          <circle
            key={idx}
            cx={b.x}
            cy={b.y}
            r={b.r}
            fill={palette.highlightFill}
            stroke={palette.inkPrimary}
            strokeWidth={0.95}
          />
        ))}

        {/* Upper glass reflections & stippled rim */}
        <line
          x1={-37}
          y1={-154}
          x2={-35}
          y2={-114}
          stroke={palette.inkSecondary}
          strokeWidth={1.5}
          strokeDasharray="3 4"
        />
        <line
          x1={35}
          y1={-154}
          x2={34}
          y2={-114}
          stroke={palette.inkPrimary}
          strokeWidth={1.8}
          strokeDasharray="4 3"
        />

        {/* Outer glass contour */}
        <path
          d="M -48 -164 C -49 -95, -45 -22, -34 36 C -26 70, -14 86, 0 88 C 14 86, 26 70, 34 36 C 45 -22, 49 -95, 48 -164"
          fill="none"
          stroke={palette.inkPrimary}
          strokeWidth={1.8}
          strokeLinecap="round"
        />

        {/* Elliptical open glass rim */}
        <ellipse
          cx={0}
          cy={-164}
          rx={48}
          ry={8.2}
          fill={palette.highlightFill}
          stroke={palette.inkPrimary}
          strokeWidth={1.8}
        />
        <path
          d="M -45 -164 C -20 -158, 20 -158, 45 -164"
          fill="none"
          stroke={palette.inkPrimary}
          strokeWidth={1.2}
          strokeDasharray="2.5 2.5"
        />
      </g>

      {/* === RIGHT HAND GRIPPING THE CHAMPAGNE FLUTE STEM === */}
      <g>
        {/* Clean paper knockout so hand overlaps stem crisply */}
        <path
          d="M 346 330 C 362 310, 392 308, 430 318 C 472 328, 508 346, 538 364 L 538 468 C 492 456, 444 438, 392 422 C 364 413, 346 402, 344 388 C 342 376, 350 368, 356 364 C 344 356, 340 342, 346 330 Z"
          fill={palette.highlightFill}
        />

        {/* Bold thumb ridge arching across the stem */}
        <path
          d="M 348 334 C 360 316, 386 312, 418 320 C 446 326, 474 338, 498 352 C 474 348, 446 340, 418 334 C 392 328, 370 330, 356 342 Z"
          fill={palette.inkPrimary}
        />

        {/* Deep riso shadow across curled lower fingers & palm */}
        <path
          d="M 358 364 C 388 358, 424 364, 464 384 C 494 398, 518 416, 538 432 L 538 462 C 494 450, 446 432, 398 416 C 372 407, 356 398, 354 388 C 352 378, 362 372, 378 372 Z"
          fill={palette.inkPrimary}
        />

        {/* Curled finger crease accents */}
        <path
          d="M 358 354 C 378 348, 404 352, 434 366"
          fill="none"
          stroke={palette.inkPrimary}
          strokeWidth={2.4}
          strokeLinecap="round"
        />
        <path
          d="M 356 376 C 378 370, 408 376, 444 394"
          fill="none"
          stroke={palette.highlightFill}
          strokeWidth={2.1}
          strokeLinecap="round"
        />
        <path
          d="M 362 396 C 386 392, 418 400, 456 418"
          fill="none"
          stroke={palette.highlightFill}
          strokeWidth={1.8}
          strokeLinecap="round"
        />

        {/* Deterministic riso stipple grain across the hand */}
        {RIGHT_HAND_STIPPLE.map((dot, idx) => (
          <circle
            key={idx}
            cx={dot.x}
            cy={dot.y}
            r={dot.r}
            fill={resolveToneColor(dot.tone, palette)}
          />
        ))}

        {/* Crisp outer contour outlines */}
        <path
          d="M 346 330 C 362 310, 392 308, 430 318 C 472 328, 508 346, 538 364"
          fill="none"
          stroke={palette.inkPrimary}
          strokeWidth={1.8}
          strokeLinecap="round"
        />
        <path
          d="M 538 468 C 492 456, 444 438, 392 422 C 364 413, 346 402, 344 388 C 343 378, 350 370, 358 366"
          fill="none"
          stroke={palette.inkPrimary}
          strokeWidth={1.8}
          strokeLinecap="round"
        />
      </g>
    </g>
  );
}
