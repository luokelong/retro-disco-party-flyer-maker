import React from 'react';
import type {
  FlyerLayoutMode,
  HostTier,
  PaperConfig,
  ThemeId,
  ThemeOption,
} from '../types/print';
import {
  DiscoRisoCenterpiece,
  RisoStarburst,
  type RisoPalette,
} from './DiscoRisoArt';

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'ink-saver',
    name: 'Ink Saver',
    description: 'Crisp black riso stipple on white paper',
    isPro: false,
    swatchClasses: ['bg-[#FFFFFF]', 'bg-[#111111]', 'bg-[#666666]'],
  },
  {
    id: 'cobalt-riso',
    name: 'Cobalt Riso',
    description: 'Signature cobalt blue ink on archival stock',
    isPro: true,
    swatchClasses: ['bg-[#F7F7F4]', 'bg-[#0D47A1]', 'bg-[#4C7FD1]'],
  },
  {
    id: 'crimson-velvet',
    name: 'Crimson Velvet',
    description: 'Cherry crimson stipple ink on warm cream',
    isPro: true,
    swatchClasses: ['bg-[#FBF5EE]', 'bg-[#B41E3A]', 'bg-[#DC6A7F]'],
  },
  {
    id: 'midnight-gold',
    name: 'Midnight Gold',
    description: 'Deep midnight stock with warm metallic gold',
    isPro: true,
    swatchClasses: ['bg-[#111626]', 'bg-[#E5B84B]', 'bg-[#F4E8C8]'],
  },
];

export interface LayoutOption {
  id: FlyerLayoutMode;
  label: string;
  shortNote: string;
}

export const LAYOUT_OPTIONS: LayoutOption[] = [
  { id: 'poster-1up', label: '1-Up Poster', shortNote: 'Full page' },
  { id: 'flyer-2up', label: '2-Up Flyers', shortNote: 'Half-page' },
  { id: 'cards-4up', label: '4-Up Cards', shortNote: 'Mini invites' },
];

const THEME_PALETTES: Record<ThemeId, RisoPalette> = {
  'ink-saver': {
    pageFill: '#FFFFFF',
    inkPrimary: '#111111',
    inkSecondary: '#4A4A4A',
    inkSoft: '#8A8A8A',
    highlightFill: '#FFFFFF',
    mutedMetaFill: '#4A4A4A',
    cutLineStroke: '#94A3B8',
    headlineFont: '"Helvetica", Arial, sans-serif',
    metaFont: '"Helvetica", Arial, sans-serif',
  },
  'cobalt-riso': {
    pageFill: '#F7F7F4',
    inkPrimary: '#0D47A1',
    inkSecondary: '#3B6FC2',
    inkSoft: '#7FA4DE',
    highlightFill: '#F7F7F4',
    mutedMetaFill: '#1B52A8',
    cutLineStroke: '#7FA4DE',
    headlineFont: '"Helvetica", Arial, sans-serif',
    metaFont: '"Helvetica", Arial, sans-serif',
  },
  'crimson-velvet': {
    pageFill: '#FBF5EE',
    inkPrimary: '#B41E3A',
    inkSecondary: '#D1556C',
    inkSoft: '#E796A5',
    highlightFill: '#FBF5EE',
    mutedMetaFill: '#9B2239',
    cutLineStroke: '#DF8B9B',
    headlineFont: '"Times", Georgia, serif',
    metaFont: '"Helvetica", Arial, sans-serif',
  },
  'midnight-gold': {
    pageFill: '#111626',
    inkPrimary: '#E5B84B',
    inkSecondary: '#BA9033',
    inkSoft: '#6E5A2F',
    highlightFill: '#111626',
    mutedMetaFill: '#F4E8C8',
    cutLineStroke: '#525E7A',
    headlineFont: '"Helvetica", Arial, sans-serif',
    metaFont: '"Helvetica", Arial, sans-serif',
  },
};

export interface FlyerCopyData {
  taglineLine1: string;
  taglineLine2: string;
  dateLine: string;
  timeLine: string;
  headlineLine1: string;
  headlineLine2: string;
  venueDetails: string;
}

export interface DiscoFlyerCanvasProps {
  copy: FlyerCopyData;
  paper: PaperConfig;
  layoutMode: FlyerLayoutMode;
  showCutLines: boolean;
  themeId: ThemeId;
  hostTier?: HostTier;
  sheetWidthClass?: string;
  onRegisterSvg: (pageIndex: number, el: SVGSVGElement | null) => void;
}

function cleanUpper(value: string, fallback: string, maxChars: number): string {
  const trimmed = value.trim();
  const base = trimmed.length > 0 ? trimmed : fallback;
  return base.slice(0, maxChars).toUpperCase();
}

/**
 * Compute horizontal compression scale for condensed poster display typography
 * so user headlines of any length stay tall, bold, and safely contained.
 */
function computeCondensedScale(
  text: string,
  fontSize: number,
  maxWidth: number,
  targetScaleX: number
): number {
  if (!text.length) return targetScaleX;
  const approxNaturalWidth = text.length * fontSize * 0.67;
  const maxAllowedScale = maxWidth / Math.max(1, approxNaturalWidth);
  return Math.max(0.28, Math.min(targetScaleX, maxAllowedScale));
}

interface PortraitPosterProps {
  copy: FlyerCopyData;
  palette: RisoPalette;
}

/**
 * Full 540 × 720 portrait poster artboard honoring the reference risograph layout.
 * Reused directly at 1:1 in 1-Up Poster mode and scaled cleanly into 4-Up Mini Cards.
 */
function PortraitPosterArtboard({ copy, palette }: PortraitPosterProps) {
  const tag1 = cleanUpper(copy.taglineLine1, 'GREAT MUSIC', 28);
  const tag2 = cleanUpper(copy.taglineLine2, 'LOVELY DRINKS', 28);
  const dateTxt = cleanUpper(copy.dateLine, '5 SEPT', 24);
  const timeTxt = cleanUpper(copy.timeLine, 'START 8PM', 24);
  const head1 = cleanUpper(copy.headlineLine1, 'DISCO', 16);
  const head2 = cleanUpper(copy.headlineLine2, '& DRINKS', 16);
  const venueTxt = copy.venueDetails.trim().slice(0, 72).toUpperCase();
  const hasVenue = venueTxt.length > 0;

  const head1Size = hasVenue ? 136 : 146;
  const head2Size = hasVenue ? 132 : 142;
  const head1ScaleX = computeCondensedScale(head1, head1Size, 368, 0.56);
  const head2ScaleX = computeCondensedScale(head2, head2Size, 412, 0.54);

  const head1Y = hasVenue ? 526 : 542;
  const head2Y = hasVenue ? 650 : 676;

  return (
    <g>
      {/* Top-Left Vibe Tagline */}
      <text
        x={12}
        y={24}
        fill={palette.inkPrimary}
        fontFamily={palette.metaFont}
        fontSize={16.5}
        fontWeight={500}
        letterSpacing={0.35}
        textAnchor="start"
        dominantBaseline="alphabetic"
      >
        {tag1}
      </text>
      <text
        x={12}
        y={44}
        fill={palette.inkPrimary}
        fontFamily={palette.metaFont}
        fontSize={16.5}
        fontWeight={500}
        letterSpacing={0.35}
        textAnchor="start"
        dominantBaseline="alphabetic"
      >
        {tag2}
      </text>

      {/* Top-Right Date & Start Time */}
      <text
        x={528}
        y={24}
        fill={palette.inkPrimary}
        fontFamily={palette.metaFont}
        fontSize={16.5}
        fontWeight={500}
        letterSpacing={0.35}
        textAnchor="end"
        dominantBaseline="alphabetic"
      >
        {dateTxt}
      </text>
      <text
        x={528}
        y={44}
        fill={palette.inkPrimary}
        fontFamily={palette.metaFont}
        fontSize={16.5}
        fontWeight={500}
        letterSpacing={0.35}
        textAnchor="end"
        dominantBaseline="alphabetic"
      >
        {timeTxt}
      </text>

      {/* Centerpiece Riso Stipple Illustration */}
      <DiscoRisoCenterpiece palette={palette} showBottomStarbursts={true} />

      {/* Bottom Hero Condensed Two-Line Headline */}
      <g transform={`translate(10, ${head1Y}) scale(${head1ScaleX}, 1)`}>
        <text
          x={0}
          y={0}
          fill={palette.inkPrimary}
          fontFamily={palette.headlineFont}
          fontSize={head1Size}
          fontWeight={700}
          letterSpacing={-2.5}
          textAnchor="start"
          dominantBaseline="alphabetic"
        >
          {head1}
        </text>
      </g>

      <g transform={`translate(10, ${head2Y}) scale(${head2ScaleX}, 1)`}>
        <text
          x={0}
          y={0}
          fill={palette.inkPrimary}
          fontFamily={palette.headlineFont}
          fontSize={head2Size}
          fontWeight={700}
          letterSpacing={-2.5}
          textAnchor="start"
          dominantBaseline="alphabetic"
        >
          {head2}
        </text>
      </g>

      {/* Optional Venue & Admission Footer Bar (cleanly omitted when blank) */}
      {hasVenue ? (
        <g>
          <line
            x1={12}
            y1={676}
            x2={528}
            y2={676}
            stroke={palette.inkSecondary}
            strokeWidth={0.85}
          />
          <text
            x={270}
            y={698}
            fill={palette.mutedMetaFill}
            fontFamily={palette.metaFont}
            fontSize={venueTxt.length > 52 ? 8.8 : 10}
            fontWeight={600}
            letterSpacing={1.0}
            textAnchor="middle"
            dominantBaseline="alphabetic"
          >
            {venueTxt}
          </text>
        </g>
      ) : null}
    </g>
  );
}

/**
 * Upright 540 × 318 horizontal half-page handbill adaptation for 2-Up Flyers mode.
 * Places the iconic riso artwork on the left and stacked bold display copy on the right
 * so users can proof upright on screen and cut a single horizontal line after printing.
 */
function HorizontalHandbillArtboard({ copy, palette }: PortraitPosterProps) {
  const tag1 = cleanUpper(copy.taglineLine1, 'GREAT MUSIC', 28);
  const tag2 = cleanUpper(copy.taglineLine2, 'LOVELY DRINKS', 28);
  const dateTxt = cleanUpper(copy.dateLine, '5 SEPT', 24);
  const timeTxt = cleanUpper(copy.timeLine, 'START 8PM', 24);
  const head1 = cleanUpper(copy.headlineLine1, 'DISCO', 16);
  const head2 = cleanUpper(copy.headlineLine2, '& DRINKS', 16);
  const venueTxt = copy.venueDetails.trim().slice(0, 72).toUpperCase();
  const hasVenue = venueTxt.length > 0;

  const headSize = hasVenue ? 78 : 84;
  const head1ScaleX = computeCondensedScale(head1, headSize, 242, 0.54);
  const head2ScaleX = computeCondensedScale(head2, headSize, 242, 0.52);

  return (
    <g>
      {/* Left Half: Scaled Riso Disco Ball + Champagne Flute Illustration */}
      <g transform="translate(-2, 26) scale(0.5)">
        <DiscoRisoCenterpiece palette={palette} showBottomStarbursts={false} />
      </g>

      {/* Right Half: Editorial Header, Stacked Hero Display Type, Accents & Optional Venue */}
      <g transform="translate(278, 0)">
        {/* Top Row: Tagline left, Date/Time right */}
        <text
          x={0}
          y={20}
          fill={palette.inkPrimary}
          fontFamily={palette.metaFont}
          fontSize={10.5}
          fontWeight={600}
          letterSpacing={0.3}
          textAnchor="start"
          dominantBaseline="alphabetic"
        >
          {tag1}
        </text>
        <text
          x={0}
          y={34}
          fill={palette.inkPrimary}
          fontFamily={palette.metaFont}
          fontSize={10.5}
          fontWeight={600}
          letterSpacing={0.3}
          textAnchor="start"
          dominantBaseline="alphabetic"
        >
          {tag2}
        </text>

        <text
          x={256}
          y={20}
          fill={palette.inkPrimary}
          fontFamily={palette.metaFont}
          fontSize={10.5}
          fontWeight={600}
          letterSpacing={0.3}
          textAnchor="end"
          dominantBaseline="alphabetic"
        >
          {dateTxt}
        </text>
        <text
          x={256}
          y={34}
          fill={palette.inkPrimary}
          fontFamily={palette.metaFont}
          fontSize={10.5}
          fontWeight={600}
          letterSpacing={0.3}
          textAnchor="end"
          dominantBaseline="alphabetic"
        >
          {timeTxt}
        </text>

        {/* Accent starbursts framing the right headline */}
        <RisoStarburst cx={236} cy={92} size="sm" palette={palette} scale={1.15} />
        <RisoStarburst cx={240} cy={244} size="sm" palette={palette} scale={0.85} />

        {/* Stacked Hero Headline */}
        <g transform={`translate(0, ${hasVenue ? 158 : 170}) scale(${head1ScaleX}, 1)`}>
          <text
            x={0}
            y={0}
            fill={palette.inkPrimary}
            fontFamily={palette.headlineFont}
            fontSize={headSize}
            fontWeight={700}
            letterSpacing={-1.8}
            textAnchor="start"
            dominantBaseline="alphabetic"
          >
            {head1}
          </text>
        </g>

        <g transform={`translate(0, ${hasVenue ? 236 : 254}) scale(${head2ScaleX}, 1)`}>
          <text
            x={0}
            y={0}
            fill={palette.inkPrimary}
            fontFamily={palette.headlineFont}
            fontSize={headSize}
            fontWeight={700}
            letterSpacing={-1.8}
            textAnchor="start"
            dominantBaseline="alphabetic"
          >
            {head2}
          </text>
        </g>

        {/* Optional Venue & Admission Bar */}
        {hasVenue ? (
          <g>
            <line
              x1={0}
              y1={264}
              x2={256}
              y2={264}
              stroke={palette.inkSecondary}
              strokeWidth={0.75}
            />
            <text
              x={0}
              y={282}
              fill={palette.mutedMetaFill}
              fontFamily={palette.metaFont}
              fontSize={venueTxt.length > 44 ? 6.8 : 7.8}
              fontWeight={600}
              letterSpacing={0.6}
              textAnchor="start"
              dominantBaseline="alphabetic"
            >
              {venueTxt}
            </text>
          </g>
        ) : null}
      </g>
    </g>
  );
}

export function DiscoFlyerCanvas({
  copy,
  paper,
  layoutMode,
  showCutLines,
  themeId,
  hostTier = 'free',
  sheetWidthClass = 'sheet-fit-letter',
  onRegisterSvg,
}: DiscoFlyerCanvasProps) {
  const palette = THEME_PALETTES[themeId];
  const activeTheme =
    THEME_OPTIONS.find((option) => option.id === themeId) ?? THEME_OPTIONS[0];
  const showFreeWatermark = hostTier !== 'pro' && !activeTheme.isPro;

  const { widthPt, heightPt, marginPt } = paper;
  const innerX = marginPt;
  const innerY = marginPt;
  const innerW = widthPt - marginPt * 2;
  const innerH = heightPt - marginPt * 2;
  const centerX = widthPt / 2;
  const centerY = heightPt / 2;

  const aspectClass =
    paper.id === 'a4' ? 'aspect-[595.28/841.89]' : 'aspect-[612/792]';

  const ariaTitle = `${copy.headlineLine1.trim() || 'DISCO'} ${copy.headlineLine2.trim() || '& DRINKS'}`;

  // Layout geometry calculations (uniform scaling to prevent distortion between US Letter & A4)
  const posterScale = Math.min(innerW / 540, innerH / 720);
  const posterOffsetX = innerX + (innerW - 540 * posterScale) / 2;
  const posterOffsetY = innerY + (innerH - 720 * posterScale) / 2;

  // 2-Up Half-Page horizontal slots
  const halfGap = 24;
  const halfCellH = (innerH - halfGap) / 2;
  const handbillScale = Math.min(innerW / 540, halfCellH / 318);
  const handbillOffsetX = innerX + (innerW - 540 * handbillScale) / 2;
  const handbillTopY = innerY + (halfCellH - 318 * handbillScale) / 2;
  const handbillBottomY =
    innerY + halfCellH + halfGap + (halfCellH - 318 * handbillScale) / 2;

  // 4-Up Mini Invite 2×2 grid slots
  const quadGap = 22;
  const quadCellW = (innerW - quadGap) / 2;
  const quadCellH = (innerH - quadGap) / 2;
  const quadScale = Math.min(quadCellW / 540, quadCellH / 720);
  const quadPadX = (quadCellW - 540 * quadScale) / 2;
  const quadPadY = (quadCellH - 720 * quadScale) / 2;

  const quadSlots = [
    { x: innerX + quadPadX, y: innerY + quadPadY },
    { x: innerX + quadCellW + quadGap + quadPadX, y: innerY + quadPadY },
    { x: innerX + quadPadX, y: innerY + quadCellH + quadGap + quadPadY },
    {
      x: innerX + quadCellW + quadGap + quadPadX,
      y: innerY + quadCellH + quadGap + quadPadY,
    },
  ];

  return (
    <div
      className={`print-sheet-frame mx-auto shrink-0 overflow-hidden ${aspectClass} ${sheetWidthClass} bg-white shadow-[0_12px_32px_rgba(15,23,42,0.12),0_2px_6px_rgba(15,23,42,0.06)] ring-1 ring-slate-900/8`}
    >
      <svg
        ref={(el) => onRegisterSvg(0, el)}
        xmlns="http://www.w3.org/2000/svg"
        width={widthPt}
        height={heightPt}
        viewBox={`0 0 ${widthPt} ${heightPt}`}
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-auto block"
        role="img"
        aria-label={`Retro Disco Party Flyer - ${ariaTitle}`}
      >
        {/* Full-bleed flat sheet paper fill */}
        <rect x={0} y={0} width={widthPt} height={heightPt} fill={palette.pageFill} />

        {/* === 1-UP FULL POSTER === */}
        {layoutMode === 'poster-1up' ? (
          <g
            transform={`translate(${posterOffsetX}, ${posterOffsetY}) scale(${posterScale})`}
          >
            <PortraitPosterArtboard copy={copy} palette={palette} />
          </g>
        ) : null}

        {/* === 2-UP HALF-PAGE FLYERS === */}
        {layoutMode === 'flyer-2up' ? (
          <g>
            <g
              transform={`translate(${handbillOffsetX}, ${handbillTopY}) scale(${handbillScale})`}
            >
              <HorizontalHandbillArtboard copy={copy} palette={palette} />
            </g>

            {showCutLines ? (
              <g>
                <line
                  x1={innerX}
                  y1={centerY}
                  x2={widthPt - innerX}
                  y2={centerY}
                  stroke={palette.cutLineStroke}
                  strokeWidth={0.75}
                  strokeDasharray="4 4"
                />
                {/* Crisp trim tick marks on outer margin */}
                <line
                  x1={14}
                  y1={centerY}
                  x2={28}
                  y2={centerY}
                  stroke={palette.cutLineStroke}
                  strokeWidth={0.75}
                />
                <line
                  x1={widthPt - 28}
                  y1={centerY}
                  x2={widthPt - 14}
                  y2={centerY}
                  stroke={palette.cutLineStroke}
                  strokeWidth={0.75}
                />
              </g>
            ) : null}

            <g
              transform={`translate(${handbillOffsetX}, ${handbillBottomY}) scale(${handbillScale})`}
            >
              <HorizontalHandbillArtboard copy={copy} palette={palette} />
            </g>
          </g>
        ) : null}

        {/* === 4-UP MINI INVITE CARDS === */}
        {layoutMode === 'cards-4up' ? (
          <g>
            {quadSlots.map((slot, index) => (
              <g
                key={index}
                transform={`translate(${slot.x}, ${slot.y}) scale(${quadScale})`}
              >
                <PortraitPosterArtboard copy={copy} palette={palette} />
              </g>
            ))}

            {showCutLines ? (
              <g>
                <line
                  x1={centerX}
                  y1={innerY}
                  x2={centerX}
                  y2={heightPt - innerY}
                  stroke={palette.cutLineStroke}
                  strokeWidth={0.7}
                  strokeDasharray="4 4"
                />
                <line
                  x1={innerX}
                  y1={centerY}
                  x2={widthPt - innerX}
                  y2={centerY}
                  stroke={palette.cutLineStroke}
                  strokeWidth={0.7}
                  strokeDasharray="4 4"
                />
                {/* Center trim crosshair */}
                <line
                  x1={centerX - 6}
                  y1={centerY}
                  x2={centerX + 6}
                  y2={centerY}
                  stroke={palette.inkSecondary}
                  strokeWidth={0.9}
                />
                <line
                  x1={centerX}
                  y1={centerY - 6}
                  x2={centerX}
                  y2={centerY + 6}
                  stroke={palette.inkSecondary}
                  strokeWidth={0.9}
                />
              </g>
            ) : null}
          </g>
        ) : null}

        {/* Conditional Free-Tier Footer Watermark (ONLY on Free theme when hostTier !== 'pro') */}
        {showFreeWatermark ? (
          <text
            x={centerX}
            y={heightPt - 15}
            fill="#94A3B8"
            fontFamily={palette.metaFont}
            fontSize={7.5}
            fontWeight={400}
            letterSpacing={0.45}
            textAnchor="middle"
            dominantBaseline="alphabetic"
          >
            PrintReadyTool.com
          </text>
        ) : null}
      </svg>
    </div>
  );
}
