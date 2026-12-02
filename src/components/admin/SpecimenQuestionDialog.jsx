import PinEditor from '@/components/anatomy/PinEditor';
import QuestionFields from '@/components/admin/QuestionFields';
import useSpecimenQuestions from '@/components/admin/useSpecimenQuestions';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

export default function SpecimenQuestionDialog({ image, onClose, onSaved }) {
  const { pins, setPins, activeId, setActiveId, loading, saving, error, save } = useSpecimenQuestions(image, onSaved);
  const selected = pins.find((pin) => pin.tempId === activeId);
  return (
    <Dialog open onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
      <DialogContent className="max-h-[92vh] max-w-5xl overflow-y-auto">
        <DialogHeader><DialogTitle>Set questions · {image.title}</DialogTitle><DialogDescription>Place a marker, write the question and correct answer, then save the questions to this specimen and its linked papers.</DialogDescription></DialogHeader>
        {loading ? <p className="py-8 text-sm text-muted-foreground">Loading questions…</p> : (
          <div className="grid gap-4 lg:grid-cols-2">
            <div><PinEditor src={image.file_url} pins={pins} onChange={setPins} activeId={activeId} onActivate={setActiveId} />
              <div className="mt-3 flex flex-wrap gap-2">{pins.map((pin, index) => <Button key={pin.tempId} size="sm" variant={activeId === pin.tempId ? 'default' : 'outline'} onClick={() => setActiveId(pin.tempId)}>Q{index + 1}{!pin.structure?.trim() ? ' · incomplete' : ''}</Button>)}</div>
            </div>
            <div className="space-y-3">
              {selected ? <><QuestionFields pin={selected} onChange={(patch) => setPins((current) => current.map((pin) => pin.tempId === activeId ? { ...pin, ...patch } : pin))} /><Button variant="ghost" className="text-destructive" onClick={() => { const remaining = pins.filter((pin) => pin.tempId !== activeId); setPins(remaining); setActiveId(remaining[0]?.tempId || null); }}>Remove this question</Button></> : <p className="rounded border border-dashed border-border p-6 text-sm text-muted-foreground">Click the specimen to place your first question marker.</p>}
              <p className="text-sm text-muted-foreground">{pins.length} questions · {pins.filter((pin) => pin.status !== 'draft' && pin.structure?.trim()).length} ready for approval</p>
            </div>
          </div>
        )}
        {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
        <div className="flex justify-end gap-2"><Button variant="outline" disabled={saving} onClick={onClose}>Cancel</Button><Button disabled={loading || saving || (!!error && !pins.length)} onClick={save}>{saving ? 'Saving questions…' : 'Save questions'}</Button></div>
      </DialogContent>
    </Dialog>
  );
}
