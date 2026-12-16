import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import * as simpleIcons from 'simple-icons';
import subsetFont from 'subset-font';

const CONFIG_PATH = path.resolve('profile/config.json');
const DATA_PATH = path.resolve('profile/data/github.json');
const CARDS_DIR = path.resolve('profile/cards');
const PREVIEW_PATH = path.resolve('profile/preview.html');
const README_PATH = path.resolve('README.md');

const FONT_REGULAR_PATH = path.resolve(
  'node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2'
);
const FONT_BOLD_PATH = path.resolve(
  'node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-700-normal.woff2'
);

const THEMES = {
  light: {
    bg: '#FBF3EC',
    surface: '#F6EAE2',
    border: '#EAD3CC',
    text: '#1E0B0C',
    muted: '#7A5E5A',
    levels: ['#F1E2DD', '#F7C6BF', '#F08A80', '#E1141A', '#9A0B10'],
    faceLevels: ['#F1E2DD', '#F9DBD6', '#F7C6BF', '#F08A80', '#E1141A', '#BA0F14', '#7D070B'],
    langColors: ['#9A0B10', '#E1141A', '#F08A80', '#C95B53', '#7A5E5A']
  },
  dark: {
    bg: '#140A0B',
    surface: '#1D0E10',
    border: '#2E1A1C',
    text: '#FBF3EC',
    muted: '#A98F8B',
    levels: ['#24100F', '#5A0D12', '#9A1218', '#E1141A', '#FF5A5E'],
    faceLevels: ['#24100F', '#4A0C10', '#751015', '#A3141B', '#E1141A', '#FF5A5E', '#FF9497'],
    langColors: ['#FF5A5E', '#E1141A', '#9A1218', '#F08A80', '#A98F8B']
  }
};

// 5x7 Pixel Font for header name (supports A-Z, 0-9, space, hyphen, dot)
const PIXEL_FONT = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['10001', '10001', '10001', '11111', '00001', '00001', '00001'],
  '5': ['11111', '10000', '10000', '11110', '00001', '00001', '11110'],
  '6': ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '00110', '00110'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000']
};

const SIMPLE_ICON_MAP = {
  java: simpleIcons.siOpenjdk,
  python: simpleIcons.siPython,
  c: simpleIcons.siC,
  cplusplus: simpleIcons.siCplusplus,
  javascript: simpleIcons.siJavascript,
  typescript: simpleIcons.siTypescript,
  html5: simpleIcons.siHtml5,
  css3: simpleIcons.siCss,
  css: simpleIcons.siCss,
  mysql: simpleIcons.siMysql,
  git: simpleIcons.siGit,
  github: simpleIcons.siGithub,
  instagram: simpleIcons.siInstagram,
  gmail: simpleIcons.siGmail,
  react: simpleIcons.siReact,
  nodedotjs: simpleIcons.siNodedotjs,
  docker: simpleIcons.siDocker
};

// Simple crisp 24x24 line icons when simple-icons does not ship a brand mark
const LINE_ICONS = {
  vscode: `
    <path d="M16.5 3.5L20.5 5.3V18.7L16.5 20.5L8.2 12.8L4.7 15.5L3.3 14.3L6.6 12L3.3 9.7L4.7 8.5L8.2 11.2L16.5 3.5Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M16.5 7.5V16.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
  `,
  linkedin: `
    <rect x="3" y="3" width="18" height="18" rx="3.5" fill="none" stroke="currentColor" stroke-width="1.8"/>
    <circle cx="8" cy="8.5" r="1.2" fill="currentColor"/>
    <path d="M8 11.5V17M12 17V11.5M12 13.5C12 12 13.2 11.3 14.5 11.3C15.9 11.3 16.8 12.2 16.8 13.8V17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
  `,
  code: `
    <path d="M8.5 7.5L4 12L8.5 16.5M15.5 7.5L20 12L15.5 16.5M13.5 5.5L10.5 18.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>
  `,
  default: `
    <rect x="4" y="4" width="16" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/>
    <path d="M9 9H15M9 12H15M9 15H12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
  `
};

function escapeXml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function shortHash(text) {
  return crypto.createHash('sha1').update(text).digest('hex').slice(0, 7);
}

function wrapText(text, maxChars, maxLines = 2) {
  const words = text.split(/\s+/);
  const lines = [];
  let cur = '';
  let truncated = false;

  for (let i = 0; i < words.length; i += 1) {
    const word = words[i];
    const next = cur ? `${cur} ${word}` : word;
    if (next.length <= maxChars) {
      cur = next;
    } else if (lines.length < maxLines - 1) {
      if (cur) lines.push(cur);
      cur = word;
    } else {
      truncated = true;
      break;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  if (truncated && lines.length > 0) {
    const last = lines.length - 1;
    lines[last] = lines[last].slice(0, Math.max(0, maxChars - 1)).trimEnd() + '…';
  }
  return lines;
}

function renderIcon(iconKey, x, y, size, color) {
  const si = SIMPLE_ICON_MAP[iconKey];
  const scale = size / 24;
  if (si) {
    return `<g transform="translate(${x}, ${y}) scale(${scale.toFixed(4)})"><path d="${si.path}" fill="${color}"/></g>`;
  }
  const line = (LINE_ICONS[iconKey] || LINE_ICONS.default).replaceAll('currentColor', color);
  return `<g transform="translate(${x}, ${y}) scale(${scale.toFixed(4)})">${line}</g>`;
}

function buildSampleData(username) {
  // Deterministic sample heatmap so renders are reproducible when GITHUB_TOKEN is absent
  const weeks = [];
  const baseDate = new Date('2025-12-21T00:00:00Z');
  for (let w = 0; w < 52; w += 1) {
    const week = [];
    for (let d = 0; d < 7; d += 1) {
      const idx = w * 7 + d;
      const dateObj = new Date(baseDate.getTime() + idx * 86400000);
      const date = dateObj.toISOString().slice(0, 10);
      const inStreak = w >= 24 && w <= 26;
      const seed = (w * 17 + d * 31) % 11;
      const level = inStreak ? (seed % 3) + 2 : seed < 4 ? 0 : seed < 7 ? 1 : seed < 9 ? 2 : seed === 9 ? 3 : 4;
      week.push({ date, count: level * 2, level });
    }
    weeks.push(week);
  }

  return {
    isSample: true,
    username,
    avatarUrl: `https://github.com/${username}.png`,
    stats: {
      commits: 248,
      prs: 14,
      issues: 9,
      stars: 18,
      repos: 12,
      followers: 15
    },
    totalContributions: 312,
    streaks: {
      current: 5,
      currentRange: { start: '2026-12-12', end: '2026-12-16' },
      longest: 21,
      longestRange: { start: '2026-06-07', end: '2026-06-27' }
    },
    languages: [
      { name: 'Python', pct: 42 },
      { name: 'Java', pct: 26 },
      { name: 'JavaScript', pct: 16 },
      { name: 'C++', pct: 10 },
      { name: 'HTML/CSS', pct: 6 }
    ],
    weeks
  };
}

async function loadGitHubData(config) {
  try {
    const raw = await fs.readFile(DATA_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed && parsed.weeks?.length) {
      return parsed;
    }
  } catch {
    // Fall back to sample data when fetched data does not exist
  }
  return buildSampleData(config.username);
}

async function loadAvatarPixels(config, data) {
  let buf = null;
  const localCandidates = [config.avatarPath, 'profile/avatar.jpg', 'profile/avatar.png'].filter(Boolean);
  for (const rel of localCandidates) {
    try {
      buf = await fs.readFile(path.resolve(rel));
      break;
    } catch {
      // Try next candidate
    }
  }

  if (!buf && data.avatarUrl) {
    try {
      const res = await fetch(data.avatarUrl, { signal: AbortSignal.timeout(4000) });
      if (res.ok) {
        buf = Buffer.from(await res.arrayBuffer());
      }
    } catch {
      // Offline or blocked; use geometric portrait fallback
    }
  }

  if (!buf) {
    // Clean 40x40 stylized silhouette fallback on plain light background
    const pixels = new Uint8Array(1600).fill(245);
    for (let y = 0; y < 40; y += 1) {
      for (let x = 0; x < 40; x += 1) {
        const dxHead = (x - 19.5) / 8.5;
        const dyHead = (y - 14.5) / 10;
        const inHead = dxHead * dxHead + dyHead * dyHead <= 1;
        const dxBody = (x - 19.5) / 14;
        const dyBody = (y - 36) / 12;
        const inBody = y >= 26 && dxBody * dxBody + dyBody * dyBody <= 1;
        if (inHead) {
          const shade = 75 + Math.round((dxHead * dxHead + dyHead * dyHead) * 60);
          pixels[y * 40 + x] = shade;
        } else if (inBody) {
          pixels[y * 40 + x] = 65;
        }
      }
    }
    return { pixels, bgLuma: 245 };
  }

  let pipeline = sharp(buf);
  const meta = await pipeline.metadata();
  if (config.avatarCrop && meta.width && meta.height) {
    const c = config.avatarCrop;
    const left = Math.max(0, Math.round(meta.width * c.left));
    const top = Math.max(0, Math.round(meta.height * c.top));
    const width = Math.min(meta.width - left, Math.round(meta.width * c.width));
    const height = Math.min(meta.height - top, Math.round(meta.height * c.height));
    if (width > 20 && height > 20) {
      pipeline = pipeline.extract({ left, top, width, height });
    }
  }

  const { data: raw } = await pipeline
    .resize(40, 40, { fit: 'cover', position: 'attention' })
    .grayscale()
    .normalise()
    .raw()
    .toBuffer({ resolveWithObject: true });

  // Flood-fill background from border pixels matching edge tone
  const borderSamples = [];
  for (let i = 0; i < 40; i += 1) {
    borderSamples.push(raw[i], raw[39 * 40 + i], raw[i * 40], raw[i * 40 + 39]);
  }
  borderSamples.sort((a, b) => a - b);
  const bgLuma = borderSamples[Math.floor(borderSamples.length / 2)];
  const bgMask = new Uint8Array(1600);
  const queue = [];
  const isEdgeBg = (val) =>
    bgLuma >= 120 ? Math.abs(val - bgLuma) <= 40 : val <= bgLuma + 12;
  const trySeed = (idx) => {
    if (!bgMask[idx] && isEdgeBg(raw[idx])) {
      bgMask[idx] = 1;
      queue.push(idx);
    }
  };
  for (let i = 0; i < 40; i += 1) {
    trySeed(i);
    trySeed(39 * 40 + i);
    trySeed(i * 40);
    trySeed(i * 40 + 39);
  }
  while (queue.length > 0) {
    const idx = queue.pop();
    const x = idx % 40;
    const y = Math.floor(idx / 40);
    const cur = raw[idx];
    for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
      if (nx >= 0 && nx < 40 && ny >= 0 && ny < 40) {
        const nIdx = ny * 40 + nx;
        if (!bgMask[nIdx] && isEdgeBg(raw[nIdx]) && Math.abs(raw[nIdx] - cur) <= 14) {
          bgMask[nIdx] = 1;
          queue.push(nIdx);
        }
      }
    }
  }

  return { pixels: raw, bgLuma, bgMask };
}

function createFontSubsetBuilder(regularBuf, boldBuf) {
  return async function buildFontCss(svgBody) {
    // Strip XML tags to extract the exact characters rendered in <text>
    const plainText = svgBody
      .replace(/<[^>]+>/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'");
    const uniqueChars = Array.from(new Set((plainText + ' 0123456789.-·%').split(''))).join('');

    const [subReg, subBold] = await Promise.all([
      subsetFont(regularBuf, uniqueChars, { targetFormat: 'woff2' }),
      subsetFont(boldBuf, uniqueChars, { targetFormat: 'woff2' })
    ]);

    return `
      @font-face {
        font-family: 'JetBrains Mono';
        font-style: normal;
        font-weight: 400;
        src: url(data:font/woff2;base64,${Buffer.from(subReg).toString('base64')}) format('woff2');
      }
      @font-face {
        font-family: 'JetBrains Mono';
        font-style: normal;
        font-weight: 700;
        src: url(data:font/woff2;base64,${Buffer.from(subBold).toString('base64')}) format('woff2');
      }
    `;
  };
}

async function wrapSvg({ width, height, theme, extraStyles = '', content, buildFontCss }) {
  const t = THEMES[theme];
  const fontCss = await buildFontCss(content);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <style>
    ${fontCss}
    text {
      font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    }
    @keyframes popSquare {
      0%, 4% { opacity: 0; transform: scale(0.25); }
      18%, 84% { opacity: 1; transform: scale(1); }
      94%, 100% { opacity: 0; transform: scale(0.25); }
    }
    .sq {
      opacity: 1;
      transform: scale(1);
      transform-box: fill-box;
      transform-origin: center;
      animation: popSquare 12s infinite cubic-bezier(0.22, 1, 0.36, 1) both;
    }
    ${extraStyles}
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation: none !important;
        transition: none !important;
        opacity: 1 !important;
        transform: none !important;
      }
    }
  </style>
  <rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="14" fill="${t.bg}" stroke="${t.border}" stroke-width="1.5"/>
  ${content}
</svg>`;
}

function sampleBadge(theme, x, y) {
  const t = THEMES[theme];
  return `
    <rect x="${x}" y="${y}" width="102" height="22" rx="6" fill="${t.surface}" stroke="${t.border}"/>
    <text x="${x + 51}" y="${y + 15}" text-anchor="middle" fill="${t.muted}" font-size="10.5" font-weight="700">Sample data</text>
  `;
}

// 1. Header Card (1280x420)
function buildHeaderCard(theme, config, avatar) {
  const t = THEMES[theme];
  const { pixels, bgLuma, bgMask } = avatar;

  const isBgPixel = (idx) => (bgMask ? bgMask[idx] === 1 : Math.abs(pixels[idx] - bgLuma) < 22);

  let minFg = 255;
  let maxFg = 0;
  for (let i = 0; i < 1600; i += 1) {
    if (!isBgPixel(i)) {
      if (pixels[i] < minFg) minFg = pixels[i];
      if (pixels[i] > maxFg) maxFg = pixels[i];
    }
  }
  const span = Math.max(1, maxFg - minFg);

  const faceRects = [];
  for (let y = 0; y < 40; y += 1) {
    for (let x = 0; x < 40; x += 1) {
      const idx = y * 40 + x;
      const val = pixels[idx];
      let shadeIdx = 0;
      if (!isBgPixel(idx)) {
        const norm = (val - minFg) / span; // 0 = darkest feature, 1 = brightest highlight
        // Flip tonal mapping between light and dark modes so the face always reads cleanly
        shadeIdx = theme === 'light'
          ? 1 + Math.min(5, Math.floor((1 - norm) * 6))
          : 1 + Math.min(5, Math.floor(norm * 6));
      }
      const delay = ((x + y) * 0.015).toFixed(2);
      faceRects.push(
        `<rect x="${40 + x * 8.5}" y="${40 + y * 8.5}" width="7" height="7" rx="1.6" fill="${t.faceLevels[shadeIdx]}" class="sq" style="animation-delay:${delay}s"/>`
      );
    }
  }

  // Right side: 54x11 contribution matrix spelling short headerName (up to 8 letters)
  const rawName = (config.headerName || config.username).toUpperCase().slice(0, 8);
  const cols = 54;
  const rows = 11;
  const nameCols = rawName.length * 6 - 1;
  const startCol = Math.max(1, Math.floor((cols - nameCols) / 2));
  const startRow = 2;

  const litSet = new Set();
  for (let i = 0; i < rawName.length; i += 1) {
    const glyph = PIXEL_FONT[rawName[i]] || PIXEL_FONT[' '];
    for (let r = 0; r < 7; r += 1) {
      for (let c = 0; c < 5; c += 1) {
        if (glyph[r][c] === '1') {
          litSet.add(`${startCol + i * 6 + c},${startRow + r}`);
        }
      }
    }
  }

  const matrixRects = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const isLit = litSet.has(`${c},${r}`);
      const x = 424 + c * 15;
      const y = 44 + r * 15;
      const delay = (c * 0.02 + r * 0.015).toFixed(2);
      if (isLit) {
        matrixRects.push(
          `<rect x="${x}" y="${y}" width="12" height="12" rx="2.5" fill="${t.levels[4]}" class="lit" style="animation-delay:${delay}s"/>`
        );
      } else {
        matrixRects.push(
          `<rect x="${x}" y="${y}" width="12" height="12" rx="2.5" fill="${t.levels[0]}" class="dim" style="animation-delay:${delay}s"/>`
        );
      }
    }
  }

  const extraStyles = `
    @keyframes spellLit {
      0%, 6% { fill: ${t.levels[1]}; opacity: 0.45; transform: scale(0.7); }
      18% { fill: ${t.levels[4]}; opacity: 1; transform: scale(1); }
      28% { fill: ${t.levels[3]}; opacity: 1; transform: scale(1.08); }
      38%, 84% { fill: ${t.levels[4]}; opacity: 1; transform: scale(1); }
      94%, 100% { fill: ${t.levels[1]}; opacity: 0.45; transform: scale(0.7); }
    }
    @keyframes spellDim {
      0%, 6% { fill: ${t.levels[2]}; opacity: 0.85; }
      18%, 84% { fill: ${t.levels[0]}; opacity: 0.55; }
      94%, 100% { fill: ${t.levels[2]}; opacity: 0.85; }
    }
    .lit {
      fill: ${t.levels[4]};
      opacity: 1;
      transform-box: fill-box;
      transform-origin: center;
      animation: spellLit 12s infinite ease-in-out both;
    }
    .dim {
      fill: ${t.levels[0]};
      opacity: 0.55;
      animation: spellDim 12s infinite ease-in-out both;
    }
  `;

  const content = `
    ${faceRects.join('')}
    ${matrixRects.join('')}
    <text x="424" y="272" fill="${t.text}" font-size="22" font-weight="700">${escapeXml(config.role)}</text>
    <text x="424" y="310" fill="${t.muted}" font-size="16" font-weight="400">@${escapeXml(config.username)} · ${escapeXml(config.location)}</text>
    <line x1="424" y1="340" x2="1234" y2="340" stroke="${t.border}" stroke-width="1"/>
    <rect x="424" y="362" width="10" height="10" rx="2" fill="${t.levels[4]}"/>
    <rect x="440" y="362" width="10" height="10" rx="2" fill="${t.levels[3]}"/>
    <rect x="456" y="362" width="10" height="10" rx="2" fill="${t.levels[2]}"/>
    <rect x="472" y="362" width="10" height="10" rx="2" fill="${t.levels[1]}"/>
    <text x="494" y="372" fill="${t.muted}" font-size="13" font-weight="400">COMMITS · SQUARES · CODE</text>
  `;

  return { width: 1280, height: 420, extraStyles, content };
}

// 2. About Card (1280x270)
function buildAboutCard(theme, config) {
  const t = THEMES[theme];
  const commits = config.about.slice(0, 4);
  const rows = commits.map((item, idx) => {
    const y = 92 + idx * 42;
    const hash = shortHash(item.message);
    const delay = (0.35 + idx * 0.3).toFixed(2);
    const headTag = item.head
      ? `<text x="158" y="${y}" fill="${t.levels[4]}" font-size="13" font-weight="700">(HEAD -&gt; main)</text>`
      : '';
    const msgX = item.head ? 286 : 158;
    const maxLen = item.head ? 74 : 88;
    const clippedMsg = item.message.length > maxLen ? `${item.message.slice(0, maxLen - 1)}…` : item.message;

    return `
      <g class="sq" style="animation-delay:${delay}s">
        <rect x="41" y="${y - 11}" width="14" height="14" rx="3.5" fill="${item.head ? t.levels[4] : t.levels[3]}"/>
        <text x="74" y="${y}" fill="${t.levels[4]}" font-size="14" font-weight="700">${hash}</text>
        ${headTag}
        <text x="${msgX}" y="${y}" fill="${t.text}" font-size="14" font-weight="400">${escapeXml(clippedMsg)}</text>
        <text x="1240" y="${y}" text-anchor="end" fill="${t.muted}" font-size="13" font-weight="400">${escapeXml(item.date || '')}</text>
      </g>
    `;
  }).join('');

  const extraStyles = `
    @keyframes drawBranch {
      0%, 5% { stroke-dashoffset: 180; }
      24%, 84% { stroke-dashoffset: 0; }
      95%, 100% { stroke-dashoffset: 180; }
    }
    .branch-line {
      stroke-dasharray: 180;
      stroke-dashoffset: 0;
      animation: drawBranch 12s infinite ease-in-out both;
    }
  `;

  const content = `
    <text x="36" y="42" fill="${t.muted}" font-size="13" font-weight="700">$ git log --graph --oneline about-me</text>
    <line x1="48" y1="84" x2="48" y2="218" stroke="${t.levels[2]}" stroke-width="3" stroke-linecap="round" class="branch-line"/>
    ${rows}
  `;

  return { width: 1280, height: 260, extraStyles, content };
}

// 3. Stack Card (1280 wide, 8 tiles per row)
function buildStackCard(theme, config) {
  const t = THEMES[theme];
  const tools = config.stack.slice(0, 16);
  const cols = 8;
  const rows = Math.max(1, Math.ceil(tools.length / cols));
  const height = 74 + rows * 116;

  const tiles = tools.map((tool, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = 36 + col * 152;
    const y = 62 + row * 116;
    const delay = (idx * 0.1).toFixed(2);
    const iconColor = theme === 'dark' ? '#FBF3EC' : '#1E0B0C';

    return `
      <g class="flip" style="animation-delay:${delay}s">
        <rect x="${x}" y="${y}" width="140" height="102" rx="10" fill="${t.surface}" stroke="${t.border}"/>
        ${renderIcon(tool.icon, x + 54, y + 20, 32, iconColor)}
        <text x="${x + 70}" y="${y + 82}" text-anchor="middle" fill="${t.text}" font-size="13" font-weight="700">${escapeXml(tool.name)}</text>
      </g>
    `;
  }).join('');

  const extraStyles = `
    @keyframes flipTile {
      0%, 4% { opacity: 0; transform: scaleX(0.08); }
      18%, 84% { opacity: 1; transform: scaleX(1); }
      95%, 100% { opacity: 0; transform: scaleX(0.08); }
    }
    .flip {
      opacity: 1;
      transform: scaleX(1);
      transform-box: fill-box;
      transform-origin: center;
      animation: flipTile 12s infinite cubic-bezier(0.22, 1, 0.36, 1) both;
    }
  `;

  const content = `
    <text x="36" y="38" fill="${t.muted}" font-size="13" font-weight="700">TECH STACK &amp; TOOLS</text>
    ${tiles}
  `;

  return { width: 1280, height, extraStyles, content };
}

// 4. Stats Card (630x310, half width, log scale towers)
function buildStatsCard(theme, data) {
  const t = THEMES[theme];
  const metrics = [
    { label: 'Commits', val: data.stats.commits },
    { label: 'PRs', val: data.stats.prs },
    { label: 'Issues', val: data.stats.issues },
    { label: 'Stars', val: data.stats.stars },
    { label: 'Repos', val: data.stats.repos }
  ];

  const maxBlocks = 9;
  const maxRef = Math.max(500, ...metrics.map((m) => m.val));

  const towers = metrics.map((m, idx) => {
    const cx = 42 + idx * 112;
    const blocks = m.val <= 0
      ? 1
      : Math.min(maxBlocks, Math.max(1, Math.round((Math.log10(m.val + 1) / Math.log10(maxRef + 1)) * (maxBlocks - 1)) + 1));

    const stack = [];
    for (let b = 0; b < blocks; b += 1) {
      const y = 236 - b * 18;
      const shadeIdx = Math.min(4, 1 + Math.floor((b / maxBlocks) * 4));
      const delay = (idx * 0.14 + b * 0.06).toFixed(2);
      stack.push(
        `<rect x="${cx}" y="${y}" width="76" height="13" rx="3" fill="${t.levels[shadeIdx]}" class="drop" style="animation-delay:${delay}s"/>`
      );
    }

    const numY = 236 - blocks * 18 - 8;
    const valDelay = (idx * 0.14 + blocks * 0.06).toFixed(2);
    return `
      ${stack.join('')}
      <text x="${cx + 38}" y="${numY}" text-anchor="middle" fill="${t.text}" font-size="16" font-weight="700" class="sq" style="animation-delay:${valDelay}s">${m.val}</text>
      <text x="${cx + 38}" y="276" text-anchor="middle" fill="${t.muted}" font-size="12.5" font-weight="400">${m.label}</text>
    `;
  }).join('');

  const extraStyles = `
    @keyframes dropBlock {
      0%, 4% { opacity: 0; transform: translateY(-34px); }
      20%, 84% { opacity: 1; transform: translateY(0); }
      95%, 100% { opacity: 0; transform: translateY(12px); }
    }
    .drop {
      opacity: 1;
      transform: translateY(0);
      animation: dropBlock 12s infinite cubic-bezier(0.22, 0.85, 0.36, 1) both;
    }
  `;

  const content = `
    <text x="32" y="38" fill="${t.muted}" font-size="13" font-weight="700">GITHUB STATS</text>
    ${data.isSample ? sampleBadge(theme, 498, 22) : ''}
    ${towers}
  `;

  return { width: 630, height: 310, extraStyles, content };
}

// 5. Languages Card (630x310, half width, 10x10 grid = 100%)
function buildLanguagesCard(theme, data) {
  const t = THEMES[theme];
  const langs = data.languages.slice(0, 5);
  const cells = [];

  let cursor = 0;
  langs.forEach((lang, idx) => {
    const color = t.langColors[idx % t.langColors.length];
    for (let k = 0; k < lang.pct && cursor < 100; k += 1, cursor += 1) {
      const col = cursor % 10;
      const row = Math.floor(cursor / 10);
      const delay = (cursor * 0.015).toFixed(2);
      cells.push(
        `<rect x="${34 + col * 20}" y="${72 + row * 20}" width="16" height="16" rx="3" fill="${color}" class="sq" style="animation-delay:${delay}s"/>`
      );
    }
  });

  while (cursor < 100) {
    const col = cursor % 10;
    const row = Math.floor(cursor / 10);
    cells.push(
      `<rect x="${34 + col * 20}" y="${72 + row * 20}" width="16" height="16" rx="3" fill="${t.levels[0]}"/>`
    );
    cursor += 1;
  }

  const legend = langs.map((lang, idx) => {
    const y = 86 + idx * 38;
    const color = t.langColors[idx % t.langColors.length];
    const delay = (0.25 + idx * 0.12).toFixed(2);
    return `
      <g class="sq" style="animation-delay:${delay}s">
        <rect x="268" y="${y - 10}" width="12" height="12" rx="3" fill="${color}"/>
        <text x="290" y="${y}" fill="${t.text}" font-size="13.5" font-weight="700">${escapeXml(lang.name)}</text>
        <text x="596" y="${y}" text-anchor="end" fill="${t.muted}" font-size="13" font-weight="700">${lang.pct}%</text>
        <rect x="290" y="${y + 8}" width="306" height="5" rx="2.5" fill="${t.levels[0]}"/>
        <rect x="290" y="${y + 8}" width="${Math.round((lang.pct / 100) * 306)}" height="5" rx="2.5" fill="${color}"/>
      </g>
    `;
  }).join('');

  const content = `
    <text x="34" y="38" fill="${t.muted}" font-size="13" font-weight="700">LANGUAGES · 1 SQUARE = 1%</text>
    ${data.isSample ? sampleBadge(theme, 498, 22) : ''}
    ${cells.join('')}
    ${legend}
  `;

  return { width: 630, height: 310, extraStyles: '', content };
}

// 6. Streak Card (1280x290, full width)
function buildStreakCard(theme, data) {
  const t = THEMES[theme];
  const weeks = data.weeks.slice(-53);
  const longestRange = data.streaks?.longestRange;
  const grid = [];

  for (let w = 0; w < weeks.length; w += 1) {
    for (let d = 0; d < weeks[w].length; d += 1) {
      const day = weeks[w][d];
      const inLongest = Boolean(
        longestRange && day.date >= longestRange.start && day.date <= longestRange.end && day.level > 0
      );
      const x = 36 + w * 16.4;
      const y = 84 + d * 21;
      const delay = (w * 0.02 + d * 0.015).toFixed(2);
      const cls = inLongest ? 'streak-day' : 'sq';
      const fill = inLongest ? t.levels[4] : t.levels[day.level ?? 0];
      grid.push(
        `<rect x="${x.toFixed(1)}" y="${y}" width="13" height="15" rx="3" fill="${fill}" class="${cls}" style="animation-delay:${delay}s"/>`
      );
    }
  }

  const fmtRange = (r) => (r ? `${r.start} -> ${r.end}` : 'No active range');

  const extraStyles = `
    @keyframes streakGlow {
      0%, 4% { opacity: 0; transform: scale(0.3); fill: ${t.levels[1]}; }
      18% { opacity: 1; transform: scale(1); fill: ${t.levels[3]}; }
      32%, 84% { opacity: 1; transform: scale(1.12); fill: ${t.levels[4]}; }
      95%, 100% { opacity: 0; transform: scale(0.3); fill: ${t.levels[1]}; }
    }
    .streak-day {
      opacity: 1;
      transform: scale(1);
      transform-box: fill-box;
      transform-origin: center;
      animation: streakGlow 12s infinite ease-in-out both;
    }
  `;

  const content = `
    <text x="36" y="40" fill="${t.muted}" font-size="13" font-weight="700">CONTRIBUTION STREAK</text>
    ${data.isSample ? sampleBadge(theme, 796, 24) : ''}
    ${grid.join('')}
    <line x1="932" y1="32" x2="932" y2="258" stroke="${t.border}" stroke-width="1.5"/>

    <text x="960" y="64" fill="${t.muted}" font-size="12" font-weight="700">TOTAL CONTRIBUTIONS</text>
    <text x="960" y="96" fill="${t.text}" font-size="28" font-weight="700">${data.totalContributions}</text>
    <text x="960" y="114" fill="${t.muted}" font-size="12">Last 12 months</text>

    <text x="960" y="152" fill="${t.muted}" font-size="12" font-weight="700">CURRENT STREAK</text>
    <text x="960" y="182" fill="${t.levels[4]}" font-size="24" font-weight="700">${data.streaks.current} days</text>
    <text x="960" y="200" fill="${t.muted}" font-size="11.5">${escapeXml(fmtRange(data.streaks.currentRange))}</text>

    <text x="960" y="236" fill="${t.muted}" font-size="12" font-weight="700">LONGEST STREAK</text>
    <text x="960" y="264" fill="${t.levels[4]}" font-size="24" font-weight="700">${data.streaks.longest} days</text>
    <text x="1244" y="264" text-anchor="end" fill="${t.muted}" font-size="11">${escapeXml(fmtRange(data.streaks.longestRange))}</text>
  `;

  return { width: 1280, height: 290, extraStyles, content };
}

// 7a. Projects Heading Card (1280x62)
function buildProjectsHeadingCard(theme) {
  const t = THEMES[theme];
  const content = `
    <rect x="34" y="24" width="12" height="12" rx="3" fill="${t.levels[4]}" class="sq" style="animation-delay:0.05s"/>
    <rect x="52" y="24" width="12" height="12" rx="3" fill="${t.levels[3]}" class="sq" style="animation-delay:0.15s"/>
    <rect x="70" y="24" width="12" height="12" rx="3" fill="${t.levels[2]}" class="sq" style="animation-delay:0.25s"/>
    <text x="96" y="35" fill="${t.text}" font-size="15" font-weight="700">FEATURED PROJECTS</text>
    <text x="1244" y="35" text-anchor="end" fill="${t.muted}" font-size="12.5">CLICK ANY CARD TO OPEN</text>
  `;
  return { width: 1280, height: 62, extraStyles: '', content };
}

// 7b. Individual Project Card (630x194, half width)
function buildProjectCard(theme, project, index) {
  const t = THEMES[theme];
  const descLines = wrapText(project.description, 64, 2);
  const delay = (index * 0.16).toFixed(2);

  let tagX = 32;
  const tagPills = (project.tags || []).slice(0, 3).map((tag) => {
    const w = tag.length * 7.8 + 20;
    const pill = `
      <rect x="${tagX}" y="142" width="${w}" height="24" rx="6" fill="${t.surface}" stroke="${t.border}"/>
      <text x="${tagX + w / 2}" y="158" text-anchor="middle" fill="${t.muted}" font-size="11.5" font-weight="700">${escapeXml(tag)}</text>
    `;
    tagX += w + 8;
    return pill;
  }).join('');

  const content = `
    <g class="sq" style="animation-delay:${delay}s">
      <rect x="32" y="28" width="14" height="14" rx="3.5" fill="${t.levels[4]}"/>
      <text x="56" y="40" fill="${t.text}" font-size="18" font-weight="700">${escapeXml(project.name)}</text>
      <text x="598" y="40" text-anchor="end" fill="${t.levels[4]}" font-size="16" font-weight="700">-&gt;</text>

      <text x="32" y="76" fill="${t.muted}" font-size="13.5" font-weight="400">${escapeXml(descLines[0] || '')}</text>
      <text x="32" y="98" fill="${t.muted}" font-size="13.5" font-weight="400">${escapeXml(descLines[1] || '')}</text>

      ${tagPills}
      <circle cx="516" cy="154" r="5" fill="${t.levels[4]}"/>
      <text x="528" y="158" fill="${t.text}" font-size="12.5" font-weight="700">${escapeXml(project.language)}</text>
    </g>
  `;

  return { width: 630, height: 194, extraStyles: '', content };
}

// 8. Individual Link Button Card (302x84, 23% width)
function buildLinkCard(theme, link, index) {
  const t = THEMES[theme];
  const delay = (index * 0.14).toFixed(2);
  const iconColor = theme === 'dark' ? '#FBF3EC' : '#1E0B0C';

  const content = `
    <g class="sq" style="animation-delay:${delay}s">
      <rect x="18" y="18" width="48" height="48" rx="10" fill="${t.surface}" stroke="${t.border}"/>
      ${renderIcon(link.icon, 29, 29, 26, iconColor)}
      <text x="80" y="38" fill="${t.text}" font-size="15" font-weight="700">${escapeXml(link.label)}</text>
      <text x="80" y="59" fill="${t.muted}" font-size="11.5" font-weight="400">${escapeXml(link.handle)}</text>
    </g>
  `;

  return { width: 302, height: 84, extraStyles: '', content };
}

// 9. Footer Card (1280x76)
function buildFooterCard(theme) {
  const t = THEMES[theme];
  const squares = Array.from({ length: 38 }, (_, i) => {
    const x = 320 + i * 17;
    const delay = (i * 0.04).toFixed(2);
    const shade = t.levels[1 + (i % 4)];
    return `<rect x="${x}" y="32" width="12" height="12" rx="2.5" fill="${shade}" class="sq" style="animation-delay:${delay}s"/>`;
  }).join('');

  const extraStyles = `
    @keyframes statusReveal {
      0%, 22% { opacity: 0; }
      32%, 84% { opacity: 1; }
      95%, 100% { opacity: 0; }
    }
    .status-text {
      opacity: 1;
      animation: statusReveal 12s infinite ease-in-out both;
    }
  `;

  const content = `
    <text x="36" y="43" fill="${t.muted}" font-size="13.5" font-weight="700">$ git push origin main</text>
    ${squares}
    <text x="1244" y="43" text-anchor="end" fill="${t.levels[4]}" font-size="13.5" font-weight="700" class="status-text">Everything up-to-date</text>
  `;

  return { width: 1280, height: 76, extraStyles, content };
}

function pictureTag(name, alt, widthAttr) {
  return `<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./profile/cards/${name}-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="./profile/cards/${name}-light.svg" />
  <img src="./profile/cards/${name}-dark.svg" alt="${escapeXml(alt)}" width="${widthAttr}" />
</picture>`;
}

function buildReadme(config) {
  const projectPairs = config.projects.slice(0, 4).map((p, idx) =>
    `  <a href="${p.url}">\n    ${pictureTag(`project-${idx + 1}`, `${p.name} — ${p.description}`, '49%')}\n  </a>`
  );

  const linkCards = config.links.slice(0, 4).map((l, idx) =>
    `  <a href="${l.url}">\n    ${pictureTag(`link-${idx + 1}`, `${l.label} (${l.handle})`, '23%')}\n  </a>`
  );

  return `<div align="center">

${pictureTag('header', `${config.headerName} — ${config.role}`, '100%')}

${pictureTag('about', `About ${config.headerName}`, '100%')}

${pictureTag('stack', 'Tech Stack & Tools', '100%')}

<p>
  ${pictureTag('stats', 'GitHub Stats', '49%')}
  ${pictureTag('languages', 'Top Languages', '49%')}
</p>

${pictureTag('streak', 'GitHub Contribution Streak', '100%')}

${pictureTag('projects-heading', 'Featured Projects', '100%')}

<p>
${projectPairs[0]}
${projectPairs[1]}
</p>

<p>
${projectPairs[2]}
${projectPairs[3]}
</p>

<p>
${linkCards.join('\n')}
</p>

${pictureTag('footer', 'Git push status: Everything up-to-date', '100%')}

</div>
`;
}

function buildPreviewHtml(config) {
  const renderThemeBlock = (theme) => {
    const isDark = theme === 'dark';
    const pageBg = isDark ? '#0D1117' : '#FFFFFF';
    const textCol = isDark ? '#F0F6FC' : '#1F2328';
    const cardPath = (name) => `./cards/${name}-${theme}.svg`;

    return `
      <section class="panel" style="background:${pageBg}; color:${textCol}; border-color:${isDark ? '#30363D' : '#D0D7DE'};">
        <h2>${theme.toUpperCase()} MODE PREVIEW (GitHub README width: 896px)</h2>
        <div class="readme">
          <img src="${cardPath('header')}" alt="${escapeXml(config.headerName)}" style="width:100%" />
          <img src="${cardPath('about')}" alt="About" style="width:100%" />
          <img src="${cardPath('stack')}" alt="Stack" style="width:100%" />
          <div class="row-2">
            <img src="${cardPath('stats')}" alt="Stats" />
            <img src="${cardPath('languages')}" alt="Languages" />
          </div>
          <img src="${cardPath('streak')}" alt="Streak" style="width:100%" />
          <img src="${cardPath('projects-heading')}" alt="Projects" style="width:100%" />
          <div class="row-2">
            <a href="${config.projects[0]?.url || '#'}"><img src="${cardPath('project-1')}" alt="${escapeXml(config.projects[0]?.name || 'Project 1')}" /></a>
            <a href="${config.projects[1]?.url || '#'}"><img src="${cardPath('project-2')}" alt="${escapeXml(config.projects[1]?.name || 'Project 2')}" /></a>
          </div>
          <div class="row-2">
            <a href="${config.projects[2]?.url || '#'}"><img src="${cardPath('project-3')}" alt="${escapeXml(config.projects[2]?.name || 'Project 3')}" /></a>
            <a href="${config.projects[3]?.url || '#'}"><img src="${cardPath('project-4')}" alt="${escapeXml(config.projects[3]?.name || 'Project 4')}" /></a>
          </div>
          <div class="row-4">
            ${config.links.slice(0, 4).map((l, idx) => `<a href="${l.url}"><img src="${cardPath(`link-${idx + 1}`)}" alt="${escapeXml(l.label)}" /></a>`).join('')}
          </div>
          <img src="${cardPath('footer')}" alt="Footer" style="width:100%" />
        </div>
      </section>
    `;
  };

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeXml(config.headerName)} · Profile Cards Preview</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; padding: 24px; font-family: system-ui, -apple-system, sans-serif; background: #1c1917; color: #f5f5f4; display: flex; flex-direction: column; gap: 32px; align-items: center; }
    .panel { width: 100%; max-width: 960px; padding: 24px 32px; border-radius: 14px; border: 1px solid; }
    h2 { margin: 0 0 16px; font-size: 13px; letter-spacing: 0.08em; opacity: 0.75; }
    .readme { max-width: 896px; margin: 0 auto; display: flex; flex-direction: column; gap: 10px; }
    .row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    .row-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
    img { display: block; width: 100%; height: auto; }
    a { display: block; }
  </style>
</head>
<body>
  ${renderThemeBlock('dark')}
  ${renderThemeBlock('light')}
</body>
</html>
`;
}

function assertValidSvg(svg, filename) {
  if (!svg.startsWith('<svg ') || !svg.trimEnd().endsWith('</svg>')) {
    throw new Error(`Invalid SVG envelope in ${filename}`);
  }
  const openCount = (svg.match(/<svg\b/g) || []).length;
  const closeCount = (svg.match(/<\/svg>/g) || []).length;
  if (openCount !== 1 || closeCount !== 1) {
    throw new Error(`Unexpected <svg> tag count in ${filename}`);
  }
}

async function main() {
  const [configRaw, regularBuf, boldBuf] = await Promise.all([
    fs.readFile(CONFIG_PATH, 'utf8'),
    fs.readFile(FONT_REGULAR_PATH),
    fs.readFile(FONT_BOLD_PATH)
  ]);

  const config = JSON.parse(configRaw);
  const data = await loadGitHubData(config);
  const avatar = await loadAvatarPixels(config, data);
  const buildFontCss = createFontSubsetBuilder(regularBuf, boldBuf);

  await fs.mkdir(CARDS_DIR, { recursive: true });

  let renderedCount = 0;
  for (const theme of ['light', 'dark']) {
    const cards = {
      header: buildHeaderCard(theme, config, avatar),
      about: buildAboutCard(theme, config),
      stack: buildStackCard(theme, config),
      stats: buildStatsCard(theme, data),
      languages: buildLanguagesCard(theme, data),
      streak: buildStreakCard(theme, data),
      'projects-heading': buildProjectsHeadingCard(theme),
      footer: buildFooterCard(theme)
    };

    config.projects.slice(0, 4).forEach((proj, idx) => {
      cards[`project-${idx + 1}`] = buildProjectCard(theme, proj, idx);
    });
    config.links.slice(0, 4).forEach((link, idx) => {
      cards[`link-${idx + 1}`] = buildLinkCard(theme, link, idx);
    });

    for (const [name, spec] of Object.entries(cards)) {
      const svg = await wrapSvg({ ...spec, theme, buildFontCss });
      const file = `${name}-${theme}.svg`;
      assertValidSvg(svg, file);
      await fs.writeFile(path.join(CARDS_DIR, file), svg, 'utf8');
      renderedCount += 1;
    }
  }

  await fs.writeFile(README_PATH, buildReadme(config), 'utf8');
  await fs.writeFile(PREVIEW_PATH, buildPreviewHtml(config), 'utf8');

  console.log(`Rendered and validated ${renderedCount} SVG cards, README.md, and profile/preview.html (sample=${data.isSample}).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
