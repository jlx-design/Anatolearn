import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ImagePlus, Images, Loader2, Microscope, Pencil, Plus, Sparkles, Trash2, Upload } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { DISSECTION_LAYERS, IMAGE_CATEGORIES, REGIONS, regionName } from '@/lib/anatomy';
import PageHeader from '@/components/common/PageHeader';
import EmptyState from '@/components/common/EmptyState';
import { Image } from '@/components/ui/image';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';

const EMPTY = {
  title: '', description: '', region: '', topic: '', category: 'Cadaveric dissection', view: '',
  file_url: '', labelled_file_url: '', learning_objectives: '', reference_info: '', status: 'published',
};

export default function AdminImages() {
  const { toast } = useToast();
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [uploading, setUploading] = useState('');
  const [saving, setSaving] = useState(false);
  const [sorting, setSorting] = useState(false);
  const [sortNote, setSortNote] = useState('');
  const mainRef = useRef(null);
  const labelledRef = useRef(null);

  const load = async () => {
    const { items } = await base44.entities.AnatomicalImage.filter({}, { sort: '-created_date', limit: 100 });
    setImages(items || []);
    setLoading(false);
  };

  useEffect(() => {
    load().catch(() => setLoading(false));
  }, []);

  const update = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  // Reads the uploaded specimen and files it into the anatomy taxonomy automatically.
  const autoSort = async (url, fileStem = '') => {
    if (!url) return;
    setSorting(true);
    setSortNote('');
    try {
      const response = await base44.functions.invoke('classifyAnatomyImage', { imageUrl: url });
      const data = response?.data || {};
      if (!data.region && !data.category && !data.topic) throw new Error('No classification returned');
      setForm((prev) => ({
        ...prev,
        region: data.region || prev.region,
        topic: data.topic || prev.topic,
        category: data.category || prev.category,
        view: data.view || prev.view,
        title: !prev.title || prev.title === fileStem ? data.title || prev.title : prev.title,
        description: prev.description || data.description || '',
        learning_objectives: prev.learning_objectives || data.learning_objectives || '',
      }));
      const parts = [data.region ? regionName(data.region) : '', data.topic, data.category, data.view].filter(Boolean);
      setSortNote(parts.length ? `Sorted as ${parts.join(' · ')} — check it before saving.` : 'Sorted, but no region was recognised. Choose one manually.');
    } catch {
      setSortNote('This image could not be sorted automatically — choose the region and category manually.');
    } finally {
      setSorting(false);
    }
  };

  const upload = (kind) => async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setUploading(kind);
    if (kind === 'main') setSortNote('');
    try {
      const { file_url } = await base44.integrations.Core.UploadPublicFile({ file });
      setForm((prev) => ({ ...prev, [kind === 'main' ? 'file_url' : 'labelled_file_url']: file_url }));
      if (kind === 'main') {
        const stem = file.name.replace(/\.[^.]+$/, '');
        setForm((prev) => ({ ...prev, title: prev.title || stem }));
        await autoSort(file_url, stem);
      }
    } catch {
      toast({ title: 'Upload failed', description: 'The image could not be stored.', variant: 'destructive' });
    } finally {
      setUploading('');
    }
  };

  const openNew = () => {
    setEditing(null);
    setForm(EMPTY);
    setOpen(true);
  };

  const openEdit = (image) => {
    setEditing(image);
    setForm({ ...EMPTY, ...image });
    setOpen(true);
  };

  const save = async () => {
    if (!form.title.trim() || !form.file_url) {
      toast({ title: 'A title and an image are required', variant: 'destructive' });
      return;
    }
    setSaving(true);
    try {
      const payload = { ...form, title: form.title.trim() };
      if (editing) await base44.entities.AnatomicalImage.update(editing.id, payload);
      else await base44.entities.AnatomicalImage.create({ ...payload, pin_count: 0 });
      setOpen(false);
      await load();
      toast({ title: editing ? 'Specimen updated' : 'Specimen added' });
    } catch {
      toast({ title: 'Could not save the specimen', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (image) => {
    const status = image.status === 'published' ? 'draft' : 'published';
    await base44.entities.AnatomicalImage.update(image.id, { status });
    setImages((prev) => prev.map((item) => (item.id === image.id ? { ...item, status } : item)));
  };

  const remove = async (image) => {
    await base44.entities.AnatomicalImage.delete(image.id);
    setImages((prev) => prev.filter((item) => item.id !== image.id));
  };

  return (
    <div>
      <PageHeader
        eyebrow="Image library"
        title="Anatomical specimens"
        description="Cadaveric dissections, osteology, histology and radiology plates, organised by region and topic. Upload at full resolution — image quality is preserved."
        actions={<Button className="gap-1.5" onClick={openNew}><Plus className="h-4 w-4" /> Add specimen</Button>}
      />

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((key) => <Skeleton key={key} className="h-[260px]" />)}</div>
      ) : images.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {images.map((image) => (
            <div key={image.id} className="overflow-hidden rounded-lg border border-border bg-card">
              <div className="relative aspect-[4/3] overflow-hidden bg-muted">
                <Image src={image.file_url} alt={image.title} className="h-full w-full object-cover" />
                <span className="absolute left-2.5 top-2.5 rounded bg-black/60 px-2 py-1 font-mono text-[9px] uppercase tracking-[0.14em] text-white/90 backdrop-blur">
                  {regionName(image.region)}
                </span>
                <span className="absolute bottom-2.5 left-2.5 rounded bg-white/90 px-2 py-1 font-mono text-[9px] uppercase tracking-[0.14em] text-black">
                  {image.pin_count || 0} pins
                </span>
              </div>
              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] font-medium">{image.title}</p>
                    <p className="mt-0.5 truncate font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">{image.category}</p>
                  </div>
                  <Switch checked={image.status === 'published'} onCheckedChange={() => toggleStatus(image)} aria-label="Publish specimen" />
                </div>
                <div className="mt-3 flex items-center gap-1">
                  <Button asChild size="sm" variant="outline" className="h-8 flex-1 gap-1.5">
                    <Link to={`/admin/pins?imageId=${image.id}`}><Microscope className="h-3.5 w-3.5" /> Pins</Link>
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(image)} aria-label="Edit"><Pencil className="h-3.5 w-3.5" /></Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => remove(image)} aria-label="Delete"><Trash2 className="h-3.5 w-3.5" /></Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Images}
          title="No specimens uploaded"
          description="Add your first anatomical image, then open the AI pin generator to place and verify identification points."
          action={<Button onClick={openNew} className="gap-1.5"><ImagePlus className="h-4 w-4" /> Add specimen</Button>}
        />
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit specimen' : 'Add anatomical specimen'}</DialogTitle>
            <DialogDescription>Images are stored publicly so they render at full quality in the viewer.</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label className="eyebrow">Image</Label>
              <div className="mt-1.5 flex items-center gap-2">
                <input ref={mainRef} type="file" accept="image/*" className="hidden" onChange={upload('main')} />
                <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={() => mainRef.current?.click()} disabled={uploading === 'main'}>
                  <Upload className="h-3.5 w-3.5" /> {uploading === 'main' ? 'Uploading…' : form.file_url ? 'Replace image' : 'Choose image'}
                </Button>
                {form.file_url ? <Image src={form.file_url} alt="Selected" className="h-10 w-14 rounded border border-border object-cover" /> : <span className="text-[12px] text-muted-foreground">PNG, JPG or WebP</span>}
              </div>
              {sorting ? (
                <p className="mt-2 flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
                  <Loader2 className="h-3 w-3 animate-spin" /> Sorting the image into a region, topic and category…
                </p>
              ) : sortNote ? (
                <p className="mt-2 flex items-start gap-1.5 text-[11.5px] leading-relaxed text-muted-foreground">
                  <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-primary" /> {sortNote}
                </p>
              ) : null}
              {form.file_url && !sorting ? (
                <Button type="button" variant="link" size="sm" className="mt-1 h-6 gap-1 px-0 text-[11.5px]" onClick={() => autoSort(form.file_url, '')}>
                  <Sparkles className="h-3 w-3" /> Sort with AI again
                </Button>
              ) : null}
            </div>
            <div className="sm:col-span-2">
              <Label className="eyebrow">Labelled version (optional)</Label>
              <div className="mt-1.5 flex items-center gap-2">
                <input ref={labelledRef} type="file" accept="image/*" className="hidden" onChange={upload('labelled')} />
                <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={() => labelledRef.current?.click()} disabled={uploading === 'labelled'}>
                  <Upload className="h-3.5 w-3.5" /> {uploading === 'labelled' ? 'Uploading…' : form.labelled_file_url ? 'Replace labelled image' : 'Choose labelled image'}
                </Button>
                {form.labelled_file_url ? <span className="text-[11.5px] text-muted-foreground">Instructor only — never shown to students</span> : null}
              </div>
            </div>
            <div className="sm:col-span-2">
              <Label className="eyebrow">Title</Label>
              <Input value={form.title} onChange={update('title')} className="mt-1.5 h-9 text-[13px]" placeholder="Anterior view of the shoulder region" />
            </div>
            <div>
              <Label className="eyebrow">Region</Label>
              <Select value={form.region} onValueChange={(value) => setForm((prev) => ({ ...prev, region: value }))}>
                <SelectTrigger className="mt-1.5 h-9 text-[13px]"><SelectValue placeholder="Select region" /></SelectTrigger>
                <SelectContent>{REGIONS.map((region) => <SelectItem key={region.id} value={region.id}>{region.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label className="eyebrow">Topic</Label>
              <Input value={form.topic} onChange={update('topic')} className="mt-1.5 h-9 text-[13px]" placeholder="Axilla" />
            </div>
            <div>
              <Label className="eyebrow">Category</Label>
              <Select value={form.category} onValueChange={(value) => setForm((prev) => ({ ...prev, category: value }))}>
                <SelectTrigger className="mt-1.5 h-9 text-[13px]"><SelectValue placeholder="Select category" /></SelectTrigger>
                <SelectContent>{IMAGE_CATEGORIES.map((category) => <SelectItem key={category} value={category}>{category}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label className="eyebrow">View</Label>
              <Input value={form.view} onChange={update('view')} className="mt-1.5 h-9 text-[13px]" placeholder="Anterior / posterior / lateral" />
            </div>
            <div className="sm:col-span-2">
              <Label className="eyebrow">Description</Label>
              <Textarea value={form.description} onChange={update('description')} rows={2} className="mt-1.5 text-[13px]" />
            </div>
            <div className="sm:col-span-2">
              <Label className="eyebrow">Learning objectives</Label>
              <Textarea value={form.learning_objectives} onChange={update('learning_objectives')} rows={2} className="mt-1.5 text-[13px]" placeholder="Identify the boundaries of the axilla and its contents." />
            </div>
            <div className="sm:col-span-2">
              <Label className="eyebrow">Dissection layer</Label>
              <Select value={form.dissection_layer || ''} onValueChange={(value) => setForm((prev) => ({ ...prev, dissection_layer: value }))}>
                <SelectTrigger className="mt-1.5 h-9 text-[13px]"><SelectValue placeholder="Select the depth shown" /></SelectTrigger>
                <SelectContent>{DISSECTION_LAYERS.map((layer) => <SelectItem key={layer.id} value={layer.id}>{layer.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="sm:col-span-2">
              <Label className="eyebrow">Reference information</Label>
              <Textarea value={form.reference_info} onChange={update('reference_info')} rows={2} className="mt-1.5 text-[13px]" placeholder="Dissection notes, specimen provenance, exam relevance." />
            </div>
            <div className="sm:col-span-2 rounded-lg border border-border p-3">
              <p className="eyebrow">Source &amp; licence</p>
              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                Only add plates you have permission to teach with. The credit line below is shown to students beside the specimen.
              </p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div>
                  <Label className="eyebrow">Institution or atlas</Label>
                  <Input value={form.source_title || ''} onChange={update('source_title')} className="mt-1 h-9 text-[12.5px]" placeholder="e.g. University of Ghana, Department of Anatomy" />
                </div>
                <div>
                  <Label className="eyebrow">Source link</Label>
                  <Input value={form.source_url || ''} onChange={update('source_url')} className="mt-1 h-9 text-[12.5px]" placeholder="https://" />
                </div>
                <div>
                  <Label className="eyebrow">Attribution / credit line</Label>
                  <Input value={form.attribution || ''} onChange={update('attribution')} className="mt-1 h-9 text-[12.5px]" placeholder="Dissected by…, photographed by…" />
                </div>
                <div>
                  <Label className="eyebrow">Licence or permission</Label>
                  <Input value={form.licence || ''} onChange={update('licence')} className="mt-1 h-9 text-[12.5px]" placeholder="CC BY-NC-SA 4.0 · written permission" />
                </div>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save specimen'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
