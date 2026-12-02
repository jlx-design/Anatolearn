import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';

const EMPTY = { image_id: '', number: '', structure: '', answer: '', accepted: '', status: 'active' };

export default function StationKeyDialog({ open, onOpenChange, station, images, onSaved }) {
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setForm(
      station
        ? {
            image_id: station.image_id || '',
            number: String(station.number ?? ''),
            structure: station.structure || '',
            answer: station.answer || '',
            accepted: (station.accepted_answers || []).join(', '),
            status: station.status || 'active',
          }
        : EMPTY,
    );
  }, [open, station]);

  const set = (patch) => setForm((prev) => ({ ...prev, ...patch }));

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      const { data } = await base44.functions.invoke('saveStationKey', {
        action: station ? 'update' : 'create',
        id: station?.id,
        image_id: form.image_id,
        number: Number(form.number),
        structure: form.structure,
        answer: form.answer,
        accepted_answers: form.accepted.split(',').map((item) => item.trim()).filter(Boolean),
        status: form.status,
      });
      if (data?.error) throw new Error(data.error);
      onSaved(data.station);
      onOpenChange(false);
    } catch (err) {
      setError(err?.response?.data?.error || err.message || 'Could not save this station');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{station ? `Station #${station.number}` : 'Add a station'}</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          {!station ? (
            <div>
              <Label className="eyebrow">Specimen</Label>
              <Select value={form.image_id} onValueChange={(value) => set({ image_id: value })}>
                <SelectTrigger className="mt-1.5 h-9 text-[13px]"><SelectValue placeholder="Choose a specimen" /></SelectTrigger>
                <SelectContent>
                  {images.map((image) => (
                    <SelectItem key={image.id} value={image.id}>{image.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}

          <div className="grid grid-cols-[92px_1fr] gap-3">
            <div>
              <Label className="eyebrow">Number</Label>
              <Input
                type="number"
                min={1}
                max={999}
                value={form.number}
                onChange={(event) => set({ number: event.target.value })}
                className="mt-1.5 h-9 text-[13px]"
              />
            </div>
            <div>
              <Label className="eyebrow">Legend name</Label>
              <Input
                value={form.structure}
                onChange={(event) => set({ structure: event.target.value })}
                placeholder="Median nerve"
                className="mt-1.5 h-9 text-[13px]"
              />
            </div>
          </div>

          <div>
            <Label className="eyebrow">Marking answer</Label>
            <Input
              value={form.answer}
              onChange={(event) => set({ answer: event.target.value })}
              placeholder="Leave blank to use the legend name without its notes"
              className="mt-1.5 h-9 text-[13px]"
            />
          </div>

          <div>
            <Label className="eyebrow">Accepted alternatives (comma separated)</Label>
            <Input
              value={form.accepted}
              onChange={(event) => set({ accepted: event.target.value })}
              placeholder="Nervus medianus, Median n."
              className="mt-1.5 h-9 text-[13px]"
            />
          </div>

          <div>
            <Label className="eyebrow">Status</Label>
            <Select value={form.status} onValueChange={(value) => set({ status: value })}>
              <SelectTrigger className="mt-1.5 h-9 text-[13px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Active — in the station bank</SelectItem>
                <SelectItem value="hidden">Hidden — kept but not used</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {error ? <p className="text-[12.5px] text-destructive">{error}</p> : null}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>Cancel</Button>
          <Button onClick={save} disabled={saving}>{saving ? 'Saving…' : station ? 'Save changes' : 'Add station'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
