import { useEffect, useMemo, useState } from 'react';
import { ClipboardList, Pencil, Plus, Trash2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { EXAM_MODES, REGIONS, modeName, regionName } from '@/lib/anatomy';
import PageHeader from '@/components/common/PageHeader';
import EmptyState from '@/components/common/EmptyState';
import PaperSpecimenRow from '@/components/admin/PaperSpecimenRow';
import SpecimenQuestionDialog from '@/components/admin/SpecimenQuestionDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';

const EMPTY = {
  title: '', description: '', region: '', mode: 'practice', duration_minutes: 20,
  marks_per_question: 1, instructions: '', image_ids: [], status: 'published',
};

export default function AdminExams() {
  const { toast } = useToast();
  const [exams, setExams] = useState([]);
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [questionImage, setQuestionImage] = useState(null);
  const [saveError, setSaveError] = useState('');

  const load = async () => {
    const [examPage, imagePage] = await Promise.all([
      base44.entities.PracticalExam.filter({}, { sort: '-created_date', limit: 60 }),
      base44.entities.AnatomicalImage.filter({}, { sort: '-created_date', limit: 100 }),
    ]);
    setExams(examPage.items || []);
    setImages(imagePage.items || []);
    setLoading(false);
  };

  useEffect(() => {
    load().catch(() => setLoading(false));
  }, []);

  const selectedImages = useMemo(
    () => form.image_ids.map((id) => images.find((image) => image.id === id)).filter(Boolean),
    [form.image_ids, images],
  );

  const toggleImage = (imageId) => {
    setForm((prev) => ({
      ...prev,
      image_ids: prev.image_ids.includes(imageId)
        ? prev.image_ids.filter((id) => id !== imageId)
        : [...prev.image_ids, imageId],
    }));
  };

  const openNew = () => {
    setEditing(null);
    setForm(EMPTY);
    setSaveError('');
    setOpen(true);
  };

  const openEdit = (exam) => {
    setEditing(exam);
    setForm({ ...EMPTY, ...exam, image_ids: exam.image_ids || [] });
    setSaveError('');
    setOpen(true);
  };

  const save = async () => {
    if (!form.title.trim() || !form.image_ids.length) {
      toast({ title: 'A title and at least one specimen are required', variant: 'destructive' });
      return;
    }
    setSaving(true);
    setSaveError('');
    try {
      const { data } = await base44.functions.invoke('savePracticalExam', { id: editing?.id, paper: form });
      if (data.error) throw new Error(data.error);
      setOpen(false);
      await load();
      toast({ title: editing ? 'Paper updated' : 'Paper created', description: `${data.paper.question_count} approved questions attached.` });
    } catch (failure) {
      setSaveError(failure?.response?.data?.error || failure.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (exam) => {
    const status = exam.status === 'published' ? 'draft' : 'published';
    try {
      const { data } = await base44.functions.invoke('savePracticalExam', { id: exam.id, paper: { ...exam, status } });
      setExams((prev) => prev.map((item) => item.id === exam.id ? data.paper : item));
    } catch (failure) {
      toast({ title: 'Could not publish paper', description: failure?.response?.data?.error || failure.message, variant: 'destructive' });
    }
  };

  const remove = async (exam) => {
    await base44.entities.PracticalExam.delete(exam.id);
    setExams((prev) => prev.filter((item) => item.id !== exam.id));
  };

  return (
    <div>
      <PageHeader
        eyebrow="Practical examinations"
        title="Papers and spotter stations"
        description="Assemble papers from annotated specimens. Approved pins become the question paper; the marking key is the same key students practise against."
        actions={<Button className="gap-1.5" onClick={openNew}><Plus className="h-4 w-4" /> New paper</Button>}
      />

      {loading ? (
        <Skeleton className="h-40 w-full" />
      ) : exams.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {exams.map((exam) => (
            <div key={exam.id} className="flex flex-col rounded-lg border border-border bg-card">
              <div className="flex-1 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="secondary" className="font-mono text-[8.5px] uppercase tracking-[0.12em]">{modeName(exam.mode)}</Badge>
                    <Badge variant="outline" className="font-mono text-[8.5px] uppercase tracking-[0.12em]">{exam.status}</Badge>
                  </div>
                  <Switch checked={exam.status === 'published'} onCheckedChange={() => toggleStatus(exam)} aria-label="Publish paper" />
                </div>
                <h3 className="mt-2.5 text-[14px] font-semibold leading-snug">{exam.title}</h3>
                <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
                  {regionName(exam.region)} · {exam.question_count || 0} questions · {exam.duration_minutes ? `${exam.duration_minutes} min` : 'untimed'}
                </p>
                {exam.description ? <p className="mt-2 line-clamp-2 text-[12px] leading-relaxed text-muted-foreground">{exam.description}</p> : null}
              </div>
              <div className="flex items-center gap-1 border-t border-border p-3">
                <Button variant="outline" size="sm" className="h-8 flex-1 gap-1.5" onClick={() => openEdit(exam)}>
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </Button>
                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => remove(exam)} aria-label="Delete paper">
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={ClipboardList}
          title="No papers yet"
          description="Create a paper from your annotated specimens. Only approved pins are used as questions."
          action={<Button onClick={openNew} className="gap-1.5"><Plus className="h-4 w-4" /> New paper</Button>}
        />
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit paper' : 'New practical paper'}</DialogTitle>
            <DialogDescription>Questions are drawn from approved identification pins on the selected specimens.</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label className="eyebrow">Title</Label>
              <Input value={form.title} onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))} className="mt-1.5 h-9 text-[13px]" placeholder="Upper limb spotter — mid-semester" />
            </div>
            <div>
              <Label className="eyebrow">Region</Label>
              <Select value={form.region} onValueChange={(value) => setForm((prev) => ({ ...prev, region: value }))}>
                <SelectTrigger className="mt-1.5 h-9 text-[13px]"><SelectValue placeholder="Select region" /></SelectTrigger>
                <SelectContent>{REGIONS.map((region) => <SelectItem key={region.id} value={region.id}>{region.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label className="eyebrow">Mode</Label>
              <Select value={form.mode} onValueChange={(value) => setForm((prev) => ({ ...prev, mode: value }))}>
                <SelectTrigger className="mt-1.5 h-9 text-[13px]"><SelectValue /></SelectTrigger>
                <SelectContent>{EXAM_MODES.map((mode) => <SelectItem key={mode.id} value={mode.id}>{mode.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label className="eyebrow">Duration (minutes)</Label>
              <Input type="number" min={0} value={form.duration_minutes} onChange={(event) => setForm((prev) => ({ ...prev, duration_minutes: event.target.value }))} className="mt-1.5 h-9 text-[13px]" />
              <p className="mt-1 text-[11px] text-muted-foreground">0 = untimed</p>
            </div>
            <div>
              <Label className="eyebrow">Marks per question</Label>
              <Input type="number" min={1} value={form.marks_per_question} onChange={(event) => setForm((prev) => ({ ...prev, marks_per_question: event.target.value }))} className="mt-1.5 h-9 text-[13px]" />
            </div>
            <div className="sm:col-span-2">
              <Label className="eyebrow">Description</Label>
              <Textarea value={form.description} onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))} rows={2} className="mt-1.5 text-[13px]" />
            </div>
            <div className="sm:col-span-2">
              <Label className="eyebrow">Instructions to candidates</Label>
              <Textarea value={form.instructions} onChange={(event) => setForm((prev) => ({ ...prev, instructions: event.target.value }))} rows={2} className="mt-1.5 text-[13px]" placeholder="Answer all questions. Use accepted anatomical terminology." />
            </div>
            <div className="sm:col-span-2">
              <div className="flex items-center justify-between">
                <Label className="eyebrow">Specimens in this paper</Label>
                <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-muted-foreground">
                  {selectedImages.reduce((sum, image) => sum + (image.pin_count || 0), 0)} approved pins
                </span>
              </div>
              <div className="mt-2 max-h-[240px] space-y-1.5 overflow-y-auto rounded border border-border p-2">
                {images.length ? images.map((image) => (
                  <PaperSpecimenRow key={image.id} image={image} selected={form.image_ids.includes(image.id)} onToggle={() => toggleImage(image.id)} onQuestions={() => setQuestionImage(image)} />
                )) : (
                  <p className="p-3 text-[12px] text-muted-foreground">No specimens uploaded yet.</p>
                )}
              </div>
            </div>
          </div>

          <p className="text-xs text-muted-foreground">Selecting a specimen does not create questions. Use “Set questions” to place markers and write the answers before publishing.</p>
          <div><Label className="eyebrow">Paper status</Label><Select value={form.status} onValueChange={(status) => setForm((current) => ({ ...current, status }))}><SelectTrigger className="mt-1"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="draft">Draft</SelectItem><SelectItem value="published">Published</SelectItem></SelectContent></Select></div>
          {saveError ? <p role="alert" className="text-sm text-destructive">{saveError}</p> : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save paper'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {questionImage ? <SpecimenQuestionDialog key={questionImage.id} image={questionImage} onClose={() => setQuestionImage(null)} onSaved={(updated) => {
        setImages((current) => current.map((image) => image.id === updated.id ? updated : image));
        setQuestionImage(null);
        setSaveError('');
        toast({ title: 'Questions saved', description: `${updated.pin_count} approved questions on this specimen.` });
      }} /> : null}
    </div>
  );
}
