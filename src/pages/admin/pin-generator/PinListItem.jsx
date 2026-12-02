import { Crosshair, Loader2, Trash2 } from 'lucide-react';
import { STRUCTURE_CATEGORIES } from '@/lib/anatomy';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';

export default function PinListItem({ pin, index, active, identifyingId, onToggle, onRemove, onUpdate, onIdentify }) {
  const id = pin.tempId;

  return (
    <div className={cn('rounded-lg border bg-card', active ? 'border-primary/40' : 'border-border')}>
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center gap-3 p-3 text-left"
      >
        <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-destructive font-mono text-[10px] text-destructive-foreground">
          {index + 1}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] font-medium">{pin.structure || 'Unnamed structure'}</span>
          <span className="mt-0.5 block font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
            {pin.category || 'Other'}
            {pin.confidence != null ? ` · ${Math.round(pin.confidence * 100)}% confidence` : ''}
          </span>
        </span>
        {pin.needs_review ? (
          <Badge variant="outline" className="shrink-0 border-amber-500/40 font-mono text-[8.5px] uppercase tracking-[0.12em] text-amber-600 dark:text-amber-400">
            review
          </Badge>
        ) : null}
        <span
          role="button"
          tabIndex={0}
          onClick={(event) => {
            event.stopPropagation();
            onRemove();
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.stopPropagation();
              onRemove();
            }
          }}
          className="grid h-7 w-7 shrink-0 place-items-center rounded text-muted-foreground hover:text-destructive"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </span>
      </button>

      {active ? (
        <div className="grid gap-2.5 border-t border-border p-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label className="eyebrow">Correct structure</Label>
            <Input
              value={pin.structure || ''}
              onChange={(event) => onUpdate({ structure: event.target.value })}
              className="mt-1 h-8 text-[13px]"
              placeholder="Long head of biceps brachii"
            />
          </div>
          <div className="sm:col-span-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 gap-1.5"
              onClick={onIdentify}
              disabled={identifyingId === id}
            >
              {identifyingId === id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Crosshair className="h-3.5 w-3.5" />}
              {identifyingId === id ? 'Reading the point…' : 'Identify structure at this point'}
            </Button>
            <p className="mt-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
              Crops the original photograph at x {Math.round((pin.x || 0) * 100)}% · y {Math.round((pin.y || 0) * 100)}%
            </p>
            {pin.observations ? (
              <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted-foreground">{pin.observations}</p>
            ) : null}
            {pin.alternatives?.length ? (
              <p className="mt-1 text-[11px] text-muted-foreground">
                Also possible:{' '}
                {pin.alternatives.map((item, index) => (
                  <button
                    key={item.structure}
                    type="button"
                    onClick={() => onUpdate({ structure: item.structure, needs_review: true, status: 'draft' })}
                    className="mr-2 underline decoration-dotted underline-offset-2 hover:text-foreground"
                  >
                    {item.structure} ({Math.round((item.confidence || 0) * 100)}%){index === pin.alternatives.length - 1 ? '' : ','}
                  </button>
                ))}
              </p>
            ) : null}
          </div>
          <div className="sm:col-span-2">
            <Label className="eyebrow">Examiner prompt</Label>
            <Input
              value={pin.prompt || ''}
              onChange={(event) => onUpdate({ prompt: event.target.value })}
              className="mt-1 h-8 text-[12.5px]"
            />
          </div>
          <div className="sm:col-span-2">
            <Label className="eyebrow">Accepted alternatives (comma separated)</Label>
            <Input
              value={(pin.accepted_answers || []).join(', ')}
              onChange={(event) =>
                onUpdate({
                  accepted_answers: event.target.value.split(',').map((item) => item.trim()).filter(Boolean),
                })
              }
              className="mt-1 h-8 text-[12.5px]"
              placeholder="Biceps brachii, Biceps muscle"
            />
          </div>
          <div>
            <Label className="eyebrow">Category</Label>
            <Select value={pin.category || 'Other'} onValueChange={(value) => onUpdate({ category: value })}>
              <SelectTrigger className="mt-1 h-8 text-[12.5px]"><SelectValue /></SelectTrigger>
              <SelectContent>{STRUCTURE_CATEGORIES.map((category) => <SelectItem key={category} value={category}>{category}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label className="eyebrow">Status</Label>
            <Select value={pin.status || 'approved'} onValueChange={(value) => onUpdate({ status: value, needs_review: value === 'draft' })}>
              <SelectTrigger className="mt-1 h-8 text-[12.5px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="draft">Draft — hold back</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="eyebrow">Marks</Label>
            <Input
              type="number"
              min={1}
              value={pin.marks ?? 1}
              onChange={(event) => onUpdate({ marks: Number(event.target.value) })}
              className="mt-1 h-8 text-[12.5px]"
            />
          </div>
          <div>
            <Label className="eyebrow">Position</Label>
            <p className="mt-2 font-mono text-[10.5px] text-muted-foreground">
              x {Math.round((pin.x || 0) * 100)}% · y {Math.round((pin.y || 0) * 100)}%
            </p>
          </div>
          <div className="sm:col-span-2">
            <Label className="eyebrow">Explanation</Label>
            <Textarea
              value={pin.explanation || ''}
              onChange={(event) => onUpdate({ explanation: event.target.value })}
              rows={3}
              className="mt-1 text-[12.5px]"
              placeholder="Origin, insertion, action, innervation — shown to the student after marking."
            />
          </div>
          <div className="sm:col-span-2">
            <Label className="eyebrow">Relations</Label>
            <Textarea
              value={pin.relationships || ''}
              onChange={(event) => onUpdate({ relationships: event.target.value })}
              rows={2}
              className="mt-1 text-[12.5px]"
            />
          </div>
          <div className="sm:col-span-2">
            <Label className="eyebrow">Clinical relevance</Label>
            <Textarea
              value={pin.clinical_relevance || ''}
              onChange={(event) => onUpdate({ clinical_relevance: event.target.value })}
              rows={2}
              className="mt-1 text-[12.5px]"
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
