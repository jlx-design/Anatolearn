import { useState } from 'react';
import { Check, Moon, Palette, RotateCcw, Sun, Type, Wand2 } from 'lucide-react';
import PageHeader from '@/components/common/PageHeader';
import { useTheme } from '@/components/theme/ThemeProvider';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  NAV_STYLES, SURFACES, THEME_PRESETS, TYPE_STYLES, hexToHsl, hslToHex, resolveTokens,
} from '@/lib/themes';
import { cn } from '@/lib/utils';

// The default preset keeps its internal id ('jlx') so saved preferences still work; only the label is updated.
const presetName = (preset) => (preset?.id === 'jlx' ? 'JLn Clinical' : preset?.name);

function Swatches({ preset }) {
  const tone = preset.light;
  return (
    <div className="flex items-center gap-1">
      {[tone.background, tone.card, tone.primary, tone.accent, tone.charts[1]].map((colour, index) => (
        <span
          key={index}
          className="h-4 w-4 rounded-full border border-black/10"
          style={{ backgroundColor: `hsl(${colour})` }}
        />
      ))}
    </div>
  );
}

function OptionChip({ active, children, onClick, hint }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'rounded-md border px-3 py-2 text-left transition-colors',
        active ? 'border-primary/60 bg-primary/[0.07] text-foreground' : 'border-border bg-card text-muted-foreground hover:text-foreground',
      )}
    >
      <span className="flex items-center gap-1.5 text-[12.5px] font-medium">
        {active ? <Check className="h-3 w-3 text-primary" /> : null}
        {children}
      </span>
      {hint ? <span className="mt-0.5 block text-[10.5px] leading-snug text-muted-foreground">{hint}</span> : null}
    </button>
  );
}

export default function Appearance() {
  const { theme, effective, setTheme, mode, previewState, previewTheme, discardPreview, reset, toggleMode } = useTheme();
  const [previewPreset, setPreviewPreset] = useState(null);

  const tokens = resolveTokens(effective).tokens;
  const customForMode = theme.custom?.[mode] || {};

  const setColour = (key, hex) => {
    const channels = hexToHsl(hex);
    if (!channels) return;
    setTheme({ custom: { ...theme.custom, [mode]: { ...customForMode, [key]: channels } } });
  };

  const startPreview = (id) => {
    setPreviewPreset(id);
    previewTheme({ preset: id });
  };

  const applyPreview = () => {
    if (previewPreset) setTheme({ preset: previewPreset });
    discardPreview();
    setPreviewPreset(null);
  };

  const cancelPreview = () => {
    discardPreview();
    setPreviewPreset(null);
  };

  const COLORS = [
    { key: 'background', label: 'Page background' },
    { key: 'card', label: 'Card & panel' },
    { key: 'primary', label: 'Primary' },
    { key: 'accent', label: 'Accent' },
  ];

  return (
    <div className="pb-16">
      <PageHeader
        eyebrow="Appearance"
        title="Make the atlas yours"
        description="Every preset keeps the anatomy legible: text contrast, focus rings and chart colours are derived from the palette you choose. Your settings follow your account, so they return when you sign back in."
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="gap-1.5" onClick={toggleMode}>
              {mode === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              {mode === 'dark' ? 'Light' : 'Dark'}
            </Button>
            <Button variant="ghost" size="sm" className="gap-1.5" onClick={reset}>
              <RotateCcw className="h-3.5 w-3.5" /> Reset to default
            </Button>
          </div>
        }
      />

      <div className="space-y-5">
        <section className="panel p-4 sm:p-5">
          <Label className="eyebrow">Colour mode</Label>
          <div className="mt-2 grid max-w-md grid-cols-3 gap-2">
            {[
              { id: 'light', name: 'Light' },
              { id: 'dark', name: 'Dark' },
              { id: 'system', name: 'System' },
            ].map((option) => (
              <OptionChip key={option.id} active={theme.mode === option.id} onClick={() => setTheme({ mode: option.id })}>
                {option.name}
              </OptionChip>
            ))}
          </div>
        </section>

        <section className="panel p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <Label className="eyebrow">Theme presets</Label>
            <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
              {mode === 'dark' ? 'Dark palette shown' : 'Light palette shown'}
            </span>
          </div>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {THEME_PRESETS.map((preset) => {
              const isCurrent = theme.preset === preset.id;
              const isPreviewing = previewState?.preset === preset.id;
              return (
                <div
                  key={preset.id}
                  className={cn(
                    'rounded-lg border p-3 transition-colors',
                    isPreviewing ? 'border-primary/60 bg-primary/[0.06]' : isCurrent ? 'border-primary/40' : 'border-border',
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium">{presetName(preset)}</p>
                      <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">{preset.hint}</p>
                    </div>
                    {isCurrent ? <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" /> : null}
                  </div>
                  <div className="mt-2.5"><Swatches preset={preset} /></div>
                  <div className="mt-2.5 flex items-center gap-1.5">
                    <Button size="sm" variant={isPreviewing ? 'default' : 'outline'} className="h-7 px-2 text-[11px]" onClick={() => startPreview(preset.id)}>
                      Preview
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 px-2 text-[11px]"
                      onClick={() => {
                        setTheme({ preset: preset.id });
                        cancelPreview();
                      }}
                    >
                      Apply
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="panel p-4 sm:p-5">
          <Label className="eyebrow">Your own colours · {mode} mode</Label>
          <p className="mt-1 text-[11.5px] text-muted-foreground">
            Overrides sit on top of the preset. Text and button ink are recalculated automatically for contrast.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {COLORS.map((colour) => {
              const current = tokens[colour.key] || tokens.primary;
              return (
                <div key={colour.key} className="rounded-md border border-border bg-card p-2.5">
                  <p className="text-[11.5px] font-medium">{colour.label}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <input
                      type="color"
                      value={hslToHex(current)}
                      onChange={(event) => setColour(colour.key, event.target.value)}
                      className="h-8 w-10 cursor-pointer rounded border border-border bg-transparent p-0.5"
                      aria-label={`${colour.label} colour`}
                    />
                    <span className="font-mono text-[10px] uppercase text-muted-foreground">{hslToHex(current)}</span>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">Chart palette</span>
            {tokens.charts.map((colour, index) => (
              <span key={index} className="h-4 w-8 rounded-sm" style={{ backgroundColor: `hsl(${colour})` }} />
            ))}
          </div>
        </section>

        <div className="grid gap-5 lg:grid-cols-2">
          <section className="panel p-4 sm:p-5">
            <Label className="eyebrow">Surface style</Label>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {SURFACES.map((surface) => (
                <OptionChip key={surface.id} active={theme.surface === surface.id} hint={surface.hint} onClick={() => setTheme({ surface: surface.id })}>
                  {surface.name}
                </OptionChip>
              ))}
            </div>
          </section>

          <section className="panel p-4 sm:p-5">
            <Label className="eyebrow">Navigation bar</Label>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {NAV_STYLES.map((nav) => (
                <OptionChip key={nav.id} active={theme.nav === nav.id} hint={nav.hint} onClick={() => setTheme({ nav: nav.id })}>
                  {nav.name}
                </OptionChip>
              ))}
            </div>
          </section>
        </div>

        <section className="panel p-4 sm:p-5">
          <Label className="eyebrow"><span className="inline-flex items-center gap-1.5"><Type className="h-3 w-3" /> Typography</span></Label>
          <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {TYPE_STYLES.map((type) => (
              <button
                key={type.id}
                type="button"
                onClick={() => setTheme({ type: type.id })}
                className={cn(
                  'rounded-md border p-3 text-left transition-colors',
                  theme.type === type.id ? 'border-primary/60 bg-primary/[0.07]' : 'border-border bg-card hover:border-primary/30',
                )}
              >
                <span className="block text-[15px] font-semibold leading-tight" style={{ fontFamily: type.heading }}>
                  {type.name}
                </span>
                <span className="mt-1 block text-[10.5px] uppercase tracking-[0.12em] text-muted-foreground">Heading voice</span>
                <span className="mt-1 block text-[11.5px] leading-snug text-muted-foreground" style={{ fontFamily: type.body }}>
                  Long head of biceps brachii · musculocutaneous nerve
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="panel flex flex-wrap items-center justify-between gap-3 p-4">
          <p className="inline-flex items-center gap-2 text-[12px] text-muted-foreground">
            <Wand2 className="h-3.5 w-3.5 text-primary" /> Changes apply across every page, plate and examination instantly.
          </p>
          <Button variant="outline" size="sm" className="gap-1.5" onClick={reset}>
            <Palette className="h-3.5 w-3.5" /> Restore JLn default
          </Button>
        </section>
      </div>

      {previewPreset ? (
        <div className="fixed inset-x-0 bottom-16 z-50 px-4 lg:bottom-6">
          <div className="mx-auto flex max-w-[560px] items-center justify-between gap-3 rounded-lg border border-primary/40 bg-card p-3 shadow-lg">
            <p className="text-[12.5px]">
              Previewing <span className="font-medium">{presetName(THEME_PRESETS.find((item) => item.id === previewPreset))}</span>
            </p>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="ghost" onClick={cancelPreview}>Discard</Button>
              <Button size="sm" className="gap-1.5" onClick={applyPreview}><Check className="h-3.5 w-3.5" /> Apply</Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
