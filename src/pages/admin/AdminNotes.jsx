import { useEffect, useRef, useState } from 'react';
import { ExternalLink, FileText, Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { LEVELS, PROGRAMMES, REGIONS, regionName } from '@/lib/anatomy';
import PageHeader from '@/components/common/PageHeader';
import EmptyState from '@/components/common/EmptyState';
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
  title: '', description: '', course: '', region: '', topic: '', level: '', programme: '',
  reference_summary: '', file_uri: '', file_name: '', file_type: '', status: 'published',
};

export default function AdminNotes() {
  const { toast } = useToast();
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef(null);

  const load = async () => {
    const { items } = await base44.entities.LectureNote.filter({}, { sort: '-created_date', limit: 100 });
    setNotes(items || []);
    setLoading(false);
  };

  useEffect(() => {
    load().catch(() => setLoading(false));
  }, []);

  const openNew = () => {
    setEditing(null);
    setForm(EMPTY);
    setOpen(true);
  };

  const openEdit = (note) => {
    setEditing(note);
    setForm({ ...EMPTY, ...note });
    setOpen(true);
  };

  const update = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const upload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
      setForm((prev) => ({ ...prev, file_uri, file_name: file.name, file_type: file.type || file.name.split('.').pop() }));
      if (!form.title) setForm((prev) => ({ ...prev, title: file.name.replace(/\.[^.]+$/, '') }));
    } catch {
      toast({ title: 'Upload failed', description: 'The document could not be stored.', variant: 'destructive' });
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    if (!form.title.trim() || !form.file_uri) {
      toast({ title: 'A title and a document are required', variant: 'destructive' });
      return;
    }
    setSaving(true);
    try {
      const payload = { ...form, title: form.title.trim() };
      if (editing) await base44.entities.LectureNote.update(editing.id, payload);
      else await base44.entities.LectureNote.create(payload);
      setOpen(false);
      await load();
      toast({ title: editing ? 'Material updated' : 'Material added' });
    } catch {
      toast({ title: 'Could not save the material', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const remove = async (note) => {
    await base44.entities.LectureNote.delete(note.id);
    setNotes((prev) => prev.filter((item) => item.id !== note.id));
  };

  const toggleStatus = async (note) => {
    const status = note.status === 'published' ? 'draft' : 'published';
    await base44.entities.LectureNote.update(note.id, { status });
    setNotes((prev) => prev.map((item) => (item.id === note.id ? { ...item, status } : item)));
  };

  const openNote = async (note) => {
    try {
      const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({ file_uri: note.file_uri, expires_in: 600 });
      window.open(signed_url, '_blank', 'noopener');
    } catch {
      toast({ title: 'Could not open the document', variant: 'destructive' });
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Lecture notes"
        title="Course material on file"
        description="Upload the PDFs, presentations and practical manuals you teach from. Published material is readable by students and summarised into the reference context the AI tutor and question generation use."
        actions={<Button className="gap-1.5" onClick={openNew}><Plus className="h-4 w-4" /> Add material</Button>}
      />

      {loading ? (
        <Skeleton className="h-40 w-full" />
      ) : notes.length ? (
        <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
          {notes.map((note) => (
            <div key={note.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded border border-border bg-secondary">
                <FileText className="h-4 w-4 text-primary" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[13.5px] font-medium">{note.title}</p>
                  <Badge variant={note.status === 'published' ? 'secondary' : 'outline'} className="font-mono text-[9px] uppercase tracking-[0.12em]">
                    {note.status}
                  </Badge>
                </div>
                <p className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
                  {[note.course, regionName(note.region), note.level, note.programme].filter(Boolean).join(' · ') || note.file_name}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <Switch checked={note.status === 'published'} onCheckedChange={() => toggleStatus(note)} aria-label="Publish material" />
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openNote(note)} aria-label="Open"><ExternalLink className="h-3.5 w-3.5" /></Button>
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(note)} aria-label="Edit"><Pencil className="h-3.5 w-3.5" /></Button>
                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => remove(note)} aria-label="Delete"><Trash2 className="h-3.5 w-3.5" /></Button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={FileText}
          title="No material uploaded"
          description="Add your first lecture note, practical manual or study guide. Documents are stored privately and opened through a signed link."
          action={<Button onClick={openNew} className="gap-1.5"><Upload className="h-4 w-4" /> Upload material</Button>}
        />
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit material' : 'Add course material'}</DialogTitle>
            <DialogDescription>Stored privately; students open it through a time-limited signed link.</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label className="eyebrow">Title</Label>
              <Input value={form.title} onChange={update('title')} className="mt-1.5 h-9 text-[13px]" placeholder="Upper limb practical manual" />
            </div>
            <div className="sm:col-span-2">
              <Label className="eyebrow">Document</Label>
              <div className="mt-1.5 flex items-center gap-2">
                <input ref={fileRef} type="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.txt" className="hidden" onChange={upload} />
                <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={() => fileRef.current?.click()} disabled={uploading}>
                  <Upload className="h-3.5 w-3.5" /> {uploading ? 'Uploading…' : form.file_name ? 'Replace file' : 'Choose file'}
                </Button>
                <span className="truncate text-[12px] text-muted-foreground">{form.file_name || 'PDF, PowerPoint, Word or text'}</span>
              </div>
            </div>
            <div>
              <Label className="eyebrow">Course</Label>
              <Input value={form.course} onChange={update('course')} className="mt-1.5 h-9 text-[13px]" placeholder="ANA 201" />
            </div>
            <div>
              <Label className="eyebrow">Region</Label>
              <Select value={form.region} onValueChange={(value) => setForm((prev) => ({ ...prev, region: value }))}>
                <SelectTrigger className="mt-1.5 h-9 text-[13px]"><SelectValue placeholder="Select region" /></SelectTrigger>
                <SelectContent>
                  {REGIONS.map((region) => <SelectItem key={region.id} value={region.id}>{region.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="eyebrow">Topic</Label>
              <Input value={form.topic} onChange={update('topic')} className="mt-1.5 h-9 text-[13px]" placeholder="Brachial plexus" />
            </div>
            <div>
              <Label className="eyebrow">Academic level</Label>
              <Select value={form.level} onValueChange={(value) => setForm((prev) => ({ ...prev, level: value }))}>
                <SelectTrigger className="mt-1.5 h-9 text-[13px]"><SelectValue placeholder="Select level" /></SelectTrigger>
                <SelectContent>
                  {LEVELS.map((level) => <SelectItem key={level} value={level}>{level}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="eyebrow">Programme</Label>
              <Select value={form.programme} onValueChange={(value) => setForm((prev) => ({ ...prev, programme: value }))}>
                <SelectTrigger className="mt-1.5 h-9 text-[13px]"><SelectValue placeholder="All programmes" /></SelectTrigger>
                <SelectContent>
                  {PROGRAMMES.map((programme) => <SelectItem key={programme} value={programme}>{programme}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="sm:col-span-2">
              <Label className="eyebrow">Description for students</Label>
              <Textarea value={form.description} onChange={update('description')} rows={2} className="mt-1.5 text-[13px]" />
            </div>
            <div className="sm:col-span-2">
              <Label className="eyebrow">AI reference summary</Label>
              <Textarea
                value={form.reference_summary}
                onChange={update('reference_summary')}
                rows={3}
                className="mt-1.5 text-[13px]"
                placeholder="Key structures and definitions the AI tutor and question generator should respect, e.g. boundaries of the axilla, contents in order."
              />
              <p className="mt-1 text-[11px] text-muted-foreground">Used as grounded context for the tutor and pin generation. Keep it accurate.</p>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save material'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
