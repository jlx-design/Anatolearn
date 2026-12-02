// Theme tokens are stored as bare HSL channels so they compose with hsl(var(--x) / a).

export const THEME_STORAGE_KEY = 'jlx-theme-prefs';
export const LEGACY_MODE_KEY = 'jlx-theme';

const charts = (a, b, c, d, e) => [a, b, c, d, e];

export const THEME_PRESETS = [
  {
    id: 'jlx',
    name: 'JLx Clinical',
    hint: 'The original Anatolearn identity',
    light: {
      background: '210 24% 98%', foreground: '216 38% 12%', card: '0 0% 100%', cardForeground: '216 38% 12%',
      primary: '190 94% 23%', primaryForeground: '0 0% 100%', secondary: '210 22% 94%', secondaryForeground: '216 30% 18%',
      muted: '210 20% 95%', mutedForeground: '215 16% 41%', accent: '186 62% 92%', accentForeground: '191 92% 19%',
      border: '212 20% 89%', charts: charts('190 94% 30%', '178 62% 40%', '205 60% 45%', '32 80% 52%', '348 62% 52%'),
    },
    dark: {
      background: '220 30% 7%', foreground: '210 26% 95%', card: '220 26% 10%', cardForeground: '210 26% 95%',
      primary: '184 68% 46%', primaryForeground: '220 40% 8%', secondary: '220 22% 15%', secondaryForeground: '210 26% 95%',
      muted: '220 22% 14%', mutedForeground: '215 16% 64%', accent: '219 28% 17%', accentForeground: '184 70% 72%',
      border: '220 20% 18%', charts: charts('184 68% 50%', '168 55% 52%', '205 65% 60%', '32 80% 58%', '348 62% 60%'),
    },
  },
  {
    id: 'midnight',
    name: 'Midnight Blue',
    hint: 'Deep navy with a cool blue accent',
    light: {
      background: '214 40% 98%', foreground: '222 47% 14%', card: '0 0% 100%', cardForeground: '222 47% 14%',
      primary: '222 72% 34%', secondary: '216 34% 94%', secondaryForeground: '222 40% 20%',
      muted: '216 30% 95%', mutedForeground: '219 18% 42%', accent: '217 62% 92%', border: '216 24% 89%',
      charts: charts('222 72% 42%', '205 70% 48%', '248 55% 56%', '32 80% 52%', '348 60% 54%'),
    },
    dark: {
      background: '224 46% 7%', foreground: '214 30% 95%', card: '224 40% 11%', cardForeground: '214 30% 95%',
      primary: '215 82% 64%', primaryForeground: '224 46% 8%', secondary: '222 32% 16%', secondaryForeground: '214 30% 95%',
      muted: '222 30% 15%', mutedForeground: '216 18% 66%', accent: '222 36% 20%', border: '222 28% 20%',
      charts: charts('215 82% 64%', '196 78% 58%', '252 70% 70%', '32 80% 60%', '348 62% 62%'),
    },
  },
  {
    id: 'purple',
    name: 'Royal Purple',
    hint: 'Editorial violet with warm neutrals',
    light: {
      background: '270 34% 98%', foreground: '268 34% 15%', card: '0 0% 100%', cardForeground: '268 34% 15%',
      primary: '268 60% 42%', secondary: '270 26% 95%', secondaryForeground: '268 30% 22%',
      muted: '270 24% 96%', mutedForeground: '266 14% 43%', accent: '272 62% 94%', border: '270 20% 90%',
      charts: charts('268 60% 48%', '300 48% 50%', '228 60% 55%', '24 80% 56%', '340 62% 56%'),
    },
    dark: {
      background: '266 34% 8%', foreground: '270 24% 95%', card: '266 30% 12%', cardForeground: '270 24% 95%',
      primary: '266 72% 68%', primaryForeground: '266 44% 10%', secondary: '266 24% 17%', secondaryForeground: '270 24% 95%',
      muted: '266 22% 15%', mutedForeground: '268 14% 68%', accent: '268 30% 22%', border: '266 22% 21%',
      charts: charts('266 72% 70%', '300 60% 66%', '228 70% 68%', '24 82% 62%', '340 66% 64%'),
    },
  },
  {
    id: 'ocean',
    name: 'Ocean Blue',
    hint: 'Bright cyan-blue, high clarity',
    light: {
      background: '198 44% 98%', foreground: '203 46% 13%', card: '0 0% 100%', cardForeground: '203 46% 13%',
      primary: '199 89% 32%', secondary: '198 34% 94%', secondaryForeground: '203 40% 20%',
      muted: '198 30% 95%', mutedForeground: '203 16% 42%', accent: '193 70% 92%', border: '198 24% 88%',
      charts: charts('199 89% 40%', '186 74% 42%', '212 78% 52%', '36 82% 52%', '350 64% 54%'),
    },
    dark: {
      background: '203 48% 7%', foreground: '196 28% 95%', card: '202 44% 10%', cardForeground: '196 28% 95%',
      primary: '192 82% 55%', primaryForeground: '203 48% 8%', secondary: '200 32% 16%', secondaryForeground: '196 28% 95%',
      muted: '200 30% 14%', mutedForeground: '198 16% 66%', accent: '198 34% 19%', border: '200 28% 19%',
      charts: charts('192 82% 56%', '172 66% 52%', '212 78% 64%', '36 84% 60%', '350 66% 62%'),
    },
  },
  {
    id: 'emerald',
    name: 'Emerald',
    hint: 'Anatomy-theatre green, calm and clinical',
    light: {
      background: '160 30% 98%', foreground: '168 34% 12%', card: '0 0% 100%', cardForeground: '168 34% 12%',
      primary: '160 74% 24%', secondary: '158 24% 94%', secondaryForeground: '164 30% 18%',
      muted: '158 22% 95%', mutedForeground: '164 12% 41%', accent: '154 58% 91%', border: '158 18% 88%',
      charts: charts('160 74% 30%', '140 60% 42%', '184 60% 42%', '38 80% 50%', '348 62% 52%'),
    },
    dark: {
      background: '168 32% 7%', foreground: '156 22% 95%', card: '166 28% 10%', cardForeground: '156 22% 95%',
      primary: '158 66% 48%', primaryForeground: '168 36% 8%', secondary: '164 22% 15%', secondaryForeground: '156 22% 95%',
      muted: '164 20% 14%', mutedForeground: '158 12% 65%', accent: '164 26% 18%', border: '164 20% 19%',
      charts: charts('158 66% 50%', '138 54% 56%', '184 58% 54%', '38 82% 58%', '348 64% 60%'),
    },
  },
  {
    id: 'minimal',
    name: 'Minimal Light',
    hint: 'Ink on paper, no colour noise',
    light: {
      background: '40 16% 97%', foreground: '30 8% 12%', card: '0 0% 100%', cardForeground: '30 8% 12%',
      primary: '30 10% 18%', secondary: '40 12% 93%', secondaryForeground: '30 8% 18%',
      muted: '40 12% 94%', mutedForeground: '30 6% 42%', accent: '40 14% 90%', border: '40 10% 86%',
      charts: charts('30 10% 22%', '30 6% 42%', '30 6% 58%', '30 8% 72%', '30 10% 86%'),
    },
    dark: {
      background: '30 8% 8%', foreground: '40 12% 94%', card: '30 8% 11%', cardForeground: '40 12% 94%',
      primary: '40 14% 88%', primaryForeground: '30 10% 10%', secondary: '30 6% 16%', secondaryForeground: '40 12% 94%',
      muted: '30 6% 14%', mutedForeground: '40 8% 63%', accent: '30 6% 19%', border: '30 6% 20%',
      charts: charts('40 12% 88%', '40 8% 72%', '40 8% 58%', '40 10% 44%', '40 12% 30%'),
    },
  },
  {
    id: 'clinical',
    name: 'Clinical White',
    hint: 'Bright theatre white with blue-grey ink',
    light: {
      background: '210 40% 99%', foreground: '215 30% 14%', card: '0 0% 100%', cardForeground: '215 30% 14%',
      primary: '205 52% 30%', secondary: '210 28% 96%', secondaryForeground: '215 26% 20%',
      muted: '210 26% 97%', mutedForeground: '214 14% 44%', accent: '204 60% 93%', border: '210 22% 91%',
      charts: charts('205 52% 38%', '192 56% 42%', '222 48% 52%', '36 76% 52%', '350 56% 54%'),
    },
    dark: {
      background: '215 26% 9%', foreground: '210 22% 96%', card: '215 24% 12%', cardForeground: '210 22% 96%',
      primary: '204 66% 62%', primaryForeground: '215 30% 9%', secondary: '215 20% 17%', secondaryForeground: '210 22% 96%',
      muted: '215 18% 15%', mutedForeground: '212 14% 68%', accent: '215 22% 21%', border: '215 18% 21%',
      charts: charts('204 66% 62%', '192 60% 56%', '222 56% 66%', '36 78% 60%', '350 60% 62%'),
    },
  },
  {
    id: 'graphite',
    name: 'Dark Graphite',
    hint: 'Low-light lab, monochrome controls',
    light: {
      background: '220 12% 96%', foreground: '220 10% 14%', card: '0 0% 100%', cardForeground: '220 10% 14%',
      primary: '220 10% 24%', secondary: '220 10% 92%', secondaryForeground: '220 8% 18%',
      muted: '220 10% 93%', mutedForeground: '220 6% 44%', accent: '220 10% 89%', border: '220 8% 85%',
      charts: charts('220 12% 28%', '220 8% 44%', '200 30% 46%', '30 60% 50%', '350 40% 52%'),
    },
    dark: {
      background: '220 8% 9%', foreground: '220 10% 94%', card: '220 7% 13%', cardForeground: '220 10% 94%',
      primary: '210 12% 88%', primaryForeground: '220 10% 10%', secondary: '220 6% 18%', secondaryForeground: '220 10% 94%',
      muted: '220 6% 16%', mutedForeground: '220 6% 64%', accent: '220 8% 21%', border: '220 6% 22%',
      charts: charts('210 12% 86%', '200 10% 68%', '190 24% 54%', '30 58% 56%', '350 44% 58%'),
    },
  },
  {
    id: 'aurora',
    name: 'Aurora Gradient',
    hint: 'Gradient wash with violet and teal light',
    gradient: 'radial-gradient(1100px 700px at 12% -10%, hsl(255 80% 60% / 0.16), transparent 65%), radial-gradient(900px 620px at 92% 8%, hsl(186 80% 45% / 0.16), transparent 60%)',
    light: {
      background: '250 40% 98%', foreground: '252 30% 14%', card: '0 0% 100%', cardForeground: '252 30% 14%',
      primary: '255 68% 52%', secondary: '250 30% 95%', secondaryForeground: '252 26% 20%',
      muted: '250 28% 96%', mutedForeground: '252 12% 44%', accent: '188 70% 92%', border: '250 24% 90%',
      charts: charts('255 68% 58%', '188 68% 44%', '300 56% 58%', '30 84% 56%', '340 64% 58%'),
    },
    dark: {
      background: '252 34% 8%', foreground: '250 24% 96%', card: '252 30% 11%', cardForeground: '250 24% 96%',
      primary: '256 82% 70%', primaryForeground: '252 38% 9%', secondary: '252 24% 16%', secondaryForeground: '250 24% 96%',
      muted: '252 22% 14%', mutedForeground: '250 14% 68%', accent: '252 28% 20%', border: '252 22% 20%',
      charts: charts('256 82% 72%', '186 76% 58%', '300 66% 66%', '30 84% 62%', '340 68% 64%'),
    },
  },
];

export const SURFACES = [
  { id: 'rounded', name: 'Rounded', radius: '0.75rem', hint: 'Soft, friendly corners' },
  { id: 'modern', name: 'Modern', radius: '0.5rem', hint: 'The balanced default' },
  { id: 'minimal', name: 'Minimal', radius: '0.125rem', hint: 'Sharp, technical edges' },
  { id: 'glass', name: 'Glass', radius: '1rem', hint: 'Translucent panels with blur' },
];

export const TYPE_STYLES = [
  { id: 'inter', name: 'Inter', heading: "'Inter', ui-sans-serif, system-ui, sans-serif", body: "'Inter', ui-sans-serif, system-ui, sans-serif" },
  { id: 'grotesk', name: 'Space Grotesk', heading: "'Space Grotesk', 'Inter', ui-sans-serif, sans-serif", body: "'Inter', ui-sans-serif, system-ui, sans-serif" },
  { id: 'lora', name: 'Lora', heading: "'Lora', Georgia, 'Times New Roman', serif", body: "'Inter', ui-sans-serif, system-ui, sans-serif" },
  { id: 'plex', name: 'IBM Plex Sans', heading: "'IBM Plex Sans', ui-sans-serif, system-ui, sans-serif", body: "'IBM Plex Sans', ui-sans-serif, system-ui, sans-serif" },
  ...[
    ['manrope', 'Manrope'], ['dm-sans', 'DM Sans'], ['roboto', 'Roboto'],
    ['open-sans', 'Open Sans'], ['source-sans', 'Source Sans 3'],
    ['montserrat', 'Montserrat'], ['nunito', 'Nunito Sans'],
    ['proxima', 'Proxima Nova'], ['helvetica', 'Helvetica'],
  ].map(([id, name]) => ({ id, name, heading: `'${name}', ui-sans-serif, system-ui, sans-serif`, body: `'${name}', ui-sans-serif, system-ui, sans-serif` })),
  { id: 'merriweather', name: 'Merriweather', heading: "'Merriweather', Georgia, serif", body: "'Source Sans 3', ui-sans-serif, system-ui, sans-serif" },
  { id: 'recoleta', name: 'Recoleta', heading: "'Recoleta', Georgia, serif", body: "'Manrope', ui-sans-serif, system-ui, sans-serif" },
  { id: 'typewriter', name: 'American Typewriter', heading: "'American Typewriter', Georgia, serif", body: "'American Typewriter', Georgia, serif" },
];

export const NAV_STYLES = [
  { id: 'solid', name: 'Solid', hint: 'Panels match the cards' },
  { id: 'accent', name: 'Accent', hint: 'Tinted with the primary colour' },
  { id: 'contrast', name: 'Contrast', hint: 'Deep panel against the page' },
];

export const DEFAULT_THEME = { preset: 'jlx', mode: 'light', surface: 'modern', type: 'inter', nav: 'solid', custom: {} };

export function normalizeTheme(value) {
  const merged = { ...DEFAULT_THEME, ...(value || {}) };
  if (!THEME_PRESETS.some((preset) => preset.id === merged.preset)) merged.preset = DEFAULT_THEME.preset;
  if (!SURFACES.some((surface) => surface.id === merged.surface)) merged.surface = DEFAULT_THEME.surface;
  if (!TYPE_STYLES.some((type) => type.id === merged.type)) merged.type = DEFAULT_THEME.type;
  if (!NAV_STYLES.some((nav) => nav.id === merged.nav)) merged.nav = DEFAULT_THEME.nav;
  if (!['light', 'dark', 'system'].includes(merged.mode)) merged.mode = DEFAULT_THEME.mode;
  merged.custom = merged.custom && typeof merged.custom === 'object' ? merged.custom : {};
  return merged;
}

export function readStoredTheme() {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (raw) return normalizeTheme(JSON.parse(raw));
    const legacy = localStorage.getItem(LEGACY_MODE_KEY);
    if (legacy === 'dark' || legacy === 'light') return { ...DEFAULT_THEME, mode: legacy };
  } catch {
    // unreadable storage — fall through to defaults
  }
  return null;
}

export function writeStoredTheme(theme) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(theme));
    localStorage.setItem(LEGACY_MODE_KEY, resolveMode(theme.mode));
  } catch {
    // storage full or blocked — the in-memory theme still applies
  }
}

export function resolveMode(mode) {
  if (mode === 'dark' || mode === 'light') return mode;
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function hslToRgb(channels) {
  const [h, s, l] = channels.replace(/%/g, '').split(/\s+/).map(Number);
  const sat = s / 100;
  const light = l / 100;
  const k = (n) => (n + h / 30) % 12;
  const a = sat * Math.min(light, 1 - light);
  const f = (n) => light - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)];
}

function readableInk(channels) {
  const [r, g, b] = hslToRgb(channels);
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.62 ? '222 40% 10%' : '0 0% 100%';
}

export function hexToHsl(hex) {
  const clean = String(hex || '').replace('#', '');
  if (clean.length !== 3 && clean.length !== 6) return '';
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  let h = 0;
  if (d) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  return `${Math.round(h)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

export function hslToHex(channels) {
  const [r, g, b] = hslToRgb(channels);
  const toHex = (value) => Math.round(Math.min(Math.max(value, 0), 1) * 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function resolveTokens(theme) {
  const mode = resolveMode(theme.mode);
  const preset = THEME_PRESETS.find((item) => item.id === theme.preset) || THEME_PRESETS[0];
  const base = mode === 'dark' ? preset.dark || preset.light : preset.light;
  const overrides = theme.custom?.[mode] || {};
  const tokens = { ...base, ...overrides };
  tokens.primaryForeground = overrides.primary ? readableInk(tokens.primary) : base.primaryForeground;
  tokens.accentForeground = readableInk(tokens.accent);
  tokens.foreground = overrides.background ? readableInk(tokens.background) : base.foreground;
  return { mode, preset, tokens };
}

export function applyTheme(theme) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const { mode, preset, tokens } = resolveTokens(theme);
  const surface = SURFACES.find((item) => item.id === theme.surface) || SURFACES[1];
  const type = TYPE_STYLES.find((item) => item.id === theme.type) || TYPE_STYLES[0];

  const variables = {
    '--background': tokens.background,
    '--foreground': tokens.foreground,
    '--card': tokens.card,
    '--card-foreground': tokens.cardForeground,
    '--popover': tokens.card,
    '--popover-foreground': tokens.cardForeground,
    '--primary': tokens.primary,
    '--primary-foreground': tokens.primaryForeground,
    '--secondary': tokens.secondary,
    '--secondary-foreground': tokens.secondaryForeground,
    '--muted': tokens.muted,
    '--muted-foreground': tokens.mutedForeground,
    '--accent': tokens.accent,
    '--accent-foreground': tokens.accentForeground,
    '--destructive': mode === 'dark' ? '0 62% 48%' : '0 70% 46%',
    '--destructive-foreground': '0 0% 100%',
    '--border': tokens.border,
    '--input': tokens.border,
    '--ring': tokens.primary,
    '--chart-1': tokens.charts[0],
    '--chart-2': tokens.charts[1],
    '--chart-3': tokens.charts[2],
    '--chart-4': tokens.charts[3],
    '--chart-5': tokens.charts[4],
    '--sidebar-background': tokens.card,
    '--sidebar-foreground': tokens.mutedForeground,
    '--sidebar-primary': tokens.primary,
    '--sidebar-primary-foreground': tokens.primaryForeground,
    '--sidebar-accent': tokens.secondary,
    '--sidebar-accent-foreground': tokens.foreground,
    '--sidebar-border': tokens.border,
    '--sidebar-ring': tokens.primary,
    '--radius': surface.radius,
    '--font-heading': type.heading,
    '--font-body': type.body,
    '--font-display': type.heading,
    '--app-gradient': theme.surface === 'glass' || mode === 'dark' ? preset.gradient || 'none' : preset.gradient || 'none',
  };

  Object.entries(variables).forEach(([name, value]) => root.style.setProperty(name, value));
  root.classList.toggle('dark', mode === 'dark');
  root.dataset.surface = surface.id;
  root.dataset.nav = theme.nav;
  root.dataset.preset = preset.id;
  root.style.colorScheme = mode;
}
