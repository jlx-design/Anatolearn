import { Image } from '@/components/ui/image';
import { Button } from '@/components/ui/button';
import { regionName } from '@/lib/anatomy';

export default function PaperSpecimenRow({ image, selected, onToggle, onQuestions }) {
  return (
    <div className={`flex items-center gap-2 rounded border p-2 ${selected ? 'border-primary/40 bg-accent' : 'border-transparent'}`}>
      <button type="button" onClick={onToggle} className="flex min-w-0 flex-1 items-center gap-2.5 text-left">
        <span className={`grid h-5 w-5 shrink-0 place-items-center rounded border text-xs ${selected ? 'border-primary bg-primary text-primary-foreground' : 'border-border'}`}>{selected ? '✓' : ''}</span>
        <Image src={image.file_url} alt={image.title} className="h-9 w-12 shrink-0 rounded object-cover" />
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium">{image.title}</span>
          <span className="block text-xs text-muted-foreground">{regionName(image.region)} · {image.pin_count || 0} approved questions</span>
        </span>
      </button>
      <Button type="button" variant="outline" size="sm" onClick={onQuestions}>Set questions</Button>
    </div>
  );
}
