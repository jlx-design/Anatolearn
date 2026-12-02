import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function QuestionFields({ pin, onChange }) {
  return (
    <div className="space-y-3 rounded-lg border border-border bg-card p-4">
      <div><Label>Question</Label><Textarea value={pin.prompt || ''} onChange={(event) => onChange({ prompt: event.target.value })} rows={2} /></div>
      <div><Label>Correct answer</Label><Input value={pin.structure || ''} onChange={(event) => onChange({ structure: event.target.value })} placeholder="e.g. Median nerve" /></div>
      <div><Label>Accepted alternatives (one per line)</Label><Textarea value={pin.alternativesText ?? (pin.accepted_answers || []).join('\n')} onChange={(event) => onChange({ alternativesText: event.target.value, accepted_answers: event.target.value.split('\n').map((value) => value.trim()).filter(Boolean) })} rows={2} /></div>
      <div className="grid grid-cols-2 gap-3">
        <div><Label>Marks</Label><Input type="number" min={1} max={100} value={pin.marks ?? 1} onChange={(event) => onChange({ marks: event.target.value })} /></div>
        <div><Label>Status</Label><Select value={pin.status || 'approved'} onValueChange={(status) => onChange({ status })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="approved">Approved</SelectItem><SelectItem value="draft">Draft</SelectItem></SelectContent></Select></div>
      </div>
      <div><Label>Explanation after marking</Label><Textarea value={pin.explanation || ''} onChange={(event) => onChange({ explanation: event.target.value })} rows={3} /></div>
      <p className="text-xs text-muted-foreground">Click the specimen to add another question; drag its marker to the exact structure. Check every answer before approving.</p>
    </div>
  );
}
