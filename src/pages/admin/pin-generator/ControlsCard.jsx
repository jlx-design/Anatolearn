import { AlertTriangle, Loader2, Sparkles } from 'lucide-react';
import { regionName } from '@/lib/anatomy';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function ControlsCard({
  images,
  imageId,
  onImageChange,
  count,
  onCountChange,
  analysing,
  onAnalyse,
  guidance,
  onGuidanceChange,
  image,
  summary,
  error,
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="grid gap-3 lg:grid-cols-[1.4fr_1fr_auto]">
        <div>
          <Label className="eyebrow">Specimen</Label>
          <Select value={imageId} onValueChange={onImageChange}>
            <SelectTrigger className="mt-1.5 h-9 text-[13px]"><SelectValue placeholder="Select a specimen" /></SelectTrigger>
            <SelectContent>
              {images.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.title} — {regionName(item.region)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="eyebrow">Points to propose</Label>
          <Input
            type="number"
            min={1}
            max={30}
            value={count}
            onChange={(event) => onCountChange(event.target.value)}
            className="mt-1.5 h-9 text-[13px]"
          />
        </div>
        <div className="flex items-end">
          <Button onClick={onAnalyse} disabled={analysing || !image} className="h-9 w-full gap-1.5 lg:w-auto">
            {analysing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {analysing ? 'Analysing image…' : 'Analyse with AI'}
          </Button>
        </div>
        <div className="lg:col-span-3">
          <Label className="eyebrow">Demonstrator notes (optional)</Label>
          <Input
            value={guidance}
            onChange={(event) => onGuidanceChange(event.target.value)}
            className="mt-1.5 h-9 text-[13px]"
            placeholder="e.g. Focus on muscles of the anterior forearm; this is a right limb, palmar surface up."
          />
        </div>
      </div>
      <p className="mt-3 flex items-start gap-2 text-[11.5px] leading-relaxed text-muted-foreground">
        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
        AI proposes only what it can see; cadaveric specimens are frequently ambiguous. Pins below 65% confidence are
        flagged and saved as drafts until you approve them. Analysis uses a high-accuracy vision model and consumes more AI credits.
      </p>
      {summary ? <p className="mt-2 text-[12px] italic text-muted-foreground">{summary}</p> : null}
      {error ? <p className="mt-2 text-[12px] text-destructive">{error}</p> : null}
    </div>
  );
}
