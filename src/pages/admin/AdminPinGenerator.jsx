import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Check, Crosshair, Loader2, Microscope, Plus } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { regionName } from '@/lib/anatomy';
import { cropAroundPoint, uploadCrop } from '@/lib/imageCrop';
import PageHeader from '@/components/common/PageHeader';
import EmptyState from '@/components/common/EmptyState';
import PinEditor from '@/components/anatomy/PinEditor';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import ControlsCard from '@/pages/admin/pin-generator/ControlsCard';
import PinListItem from '@/pages/admin/pin-generator/PinListItem';
import { NEW_PIN } from '@/pages/admin/pin-generator/pinDefaults';

export default function AdminPinGenerator() {
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const [images, setImages] = useState([]);
  const [imageId, setImageId] = useState(searchParams.get('imageId') || '');
  const [pins, setPins] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [guidance, setGuidance] = useState('');
  const [count, setCount] = useState(8);
  const [analysing, setAnalysing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadingImages, setLoadingImages] = useState(true);
  const [summary, setSummary] = useState('');
  const [error, setError] = useState('');
  const [identifyingId, setIdentifyingId] = useState(null);

  useEffect(() => {
    let active = true;
    base44.entities.AnatomicalImage.filter({}, { sort: '-created_date', limit: 100 })
      .then((page) => {
        if (!active) return;
        const items = page.items || [];
        setImages(items);
        setLoadingImages(false);
        if (!imageId && items.length) setImageId(items[0].id);
      })
      .catch(() => active && setLoadingImages(false));
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!imageId) return;
    let active = true;
    base44.entities.Pin.filter({ image_id: imageId }, { sort: 'number', limit: 80 })
      .then((page) => {
        if (!active) return;
        const items = (page.items || []).map((pin) => ({ ...pin, tempId: pin.id }));
        setPins(items);
        setActiveId(items[0]?.tempId || null);
        setSummary('');
      })
      .catch(() => active && setPins([]));
    return () => {
      active = false;
    };
  }, [imageId]);

  const image = useMemo(() => images.find((item) => item.id === imageId) || null, [images, imageId]);

  const updatePin = (id, patch) => {
    setPins((prev) => prev.map((pin) => (pin.tempId === id ? { ...pin, ...patch } : pin)));
  };

  const analyse = async () => {
    if (!image) return;
    setAnalysing(true);
    setError('');
    try {
      const response = await base44.functions.invoke('analyzeAnatomyImage', {
        imageUrl: image.file_url,
        region: regionName(image.region),
        topic: image.topic || '',
        guidance,
        count: Number(count) || 8,
      });
      const proposed = (response?.data?.pins || []).map((pin, index) => ({
        ...NEW_PIN,
        ...pin,
        tempId: `ai-${Date.now()}-${index}`,
        status: pin.needs_review ? 'draft' : 'approved',
      }));
      if (!proposed.length) {
        setError('The model could not identify structures confidently in this image. Add pins manually instead.');
      } else {
        setPins(proposed);
        setActiveId(proposed[0].tempId);
        setSummary(response?.data?.summary || '');
        toast({ title: `${proposed.length} pins proposed`, description: 'Review every coordinate and answer before saving.' });
      }
    } catch (analyseError) {
      setError(analyseError?.response?.data?.error || analyseError.message || 'Analysis failed.');
    } finally {
      setAnalysing(false);
    }
  };

  // Reads the ORIGINAL photograph at the pin's normalised coordinate, so the model
  // only ever sees the tissue immediately under the point — not the whole plate.
  const identifyAtPoint = async (pin) => {
    if (!image || pin.x == null || pin.y == null) return;
    const id = pin.tempId;
    setIdentifyingId(id);
    setError('');
    try {
      const [tight, wide] = await Promise.all([
        cropAroundPoint(image.file_url, pin.x, pin.y, { scale: 0.2, size: 720 }),
        cropAroundPoint(image.file_url, pin.x, pin.y, { scale: 0.62, size: 900 }),
      ]);
      const [tightUrl, wideUrl] = await Promise.all([uploadCrop(tight), uploadCrop(wide)]);
      const response = await base44.functions.invoke('identifyStructureAtPoint', {
        tightUrl,
        wideUrl,
        focusX: tight.focusX,
        focusY: tight.focusY,
        region: regionName(image.region),
        topic: image.topic || '',
        hint: guidance,
      });
      const data = response?.data || {};
      if (!data.structure) throw new Error(data.error || 'The point could not be resolved to a single structure.');
      const uncertain = Boolean(data.ambiguous) || (data.confidence ?? 0) < 0.65;
      updatePin(id, {
        structure: data.structure,
        accepted_answers: data.accepted_answers || [],
        category: data.category || 'Other',
        explanation: data.explanation || '',
        relationships: data.relationships || '',
        clinical_relevance: data.clinical_relevance || '',
        confidence: data.confidence ?? null,
        observations: data.observations || '',
        alternatives: data.alternatives || [],
        needs_review: uncertain,
        status: uncertain ? 'draft' : 'approved',
      });
      toast({
        title: uncertain ? 'Read with uncertainty' : `Identified: ${data.structure}`,
        description: data.observations || 'Check the answer against the specimen before approving.',
      });
    } catch (identifyError) {
      setError(identifyError?.response?.data?.error || identifyError.message || 'Identification failed.');
    } finally {
      setIdentifyingId(null);
    }
  };

  const identifyAll = async () => {
    const queue = pins.filter((pin) => pin.x != null && pin.y != null).slice(0, 12);
    for (const pin of queue) {
      // eslint-disable-next-line no-await-in-loop
      await identifyAtPoint(pin);
    }
  };

  const addManual = () => {
    const tempId = `manual-${Date.now()}`;
    setPins((prev) => [...prev, { ...NEW_PIN, tempId, x: 0.5, y: 0.5 }]);
    setActiveId(tempId);
  };

  const save = async () => {
    if (!image) return;
    if (pins.some((pin) => !pin.structure?.trim())) {
      toast({ title: 'Every question needs a correct answer', description: 'Complete or remove unnamed pins before saving.', variant: 'destructive' });
      return;
    }
    setSaving(true);
    try {
      const { data } = await base44.functions.invoke('saveIdentificationKey', { imageId: image.id, pins });
      if (data.error) throw new Error(data.error);
      const saved = data.pins.map((pin) => ({ ...pin, tempId: pin.id }));
      setPins(saved);
      setActiveId(saved[0]?.id || null);
      setImages((current) => current.map((item) => item.id === image.id ? { ...item, pin_count: data.approved } : item));
      toast({ title: 'Questions saved', description: `${data.approved} approved questions saved; linked papers have been updated.` });
    } catch (saveError) {
      toast({ title: 'Could not save pins', description: saveError?.response?.data?.error || saveError.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="AI pin generator"
        title="Build an identification key"
        description="Every pin is read from a native-resolution crop of the point you selected, so neighbouring muscles, vessels and nerves are separated rather than guessed at. Verify each answer, then save — nothing is published until you do."
        actions={
          <Button onClick={save} disabled={saving || analysing || Boolean(identifyingId) || !image} className="gap-1.5">
            <Check className="h-4 w-4" /> {saving ? 'Saving…' : 'Save identification key'}
          </Button>
        }
      />

      {loadingImages ? null : images.length === 0 ? (
        <EmptyState
          icon={Microscope}
          title="Upload a specimen first"
          description="Add an anatomical image to the library, then return here to generate and verify its identification pins."
          action={<Button asChild><Link to="/admin/images">Open image library</Link></Button>}
        />
      ) : (
        <div className="space-y-5">
          <ControlsCard
            images={images}
            imageId={imageId}
            onImageChange={setImageId}
            count={count}
            onCountChange={setCount}
            analysing={analysing}
            onAnalyse={analyse}
            guidance={guidance}
            onGuidanceChange={setGuidance}
            image={image}
            summary={summary}
            error={error}
          />

          {image ? (
            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_420px]">
              <div className="lg:sticky lg:top-20 lg:self-start">
                <PinEditor
                  src={image.file_url}
                  pins={pins}
                  onChange={setPins}
                  activeId={activeId}
                  onActivate={setActiveId}
                />
                <div className="mt-2 flex items-center justify-between">
                  <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
                    {pins.length} pins · {pins.filter((pin) => pin.status !== 'draft').length} approved
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 gap-1.5"
                      onClick={identifyAll}
                      disabled={!pins.length || Boolean(identifyingId)}
                    >
                      {identifyingId ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Crosshair className="h-3.5 w-3.5" />}
                      Verify every pin
                    </Button>
                    <Button variant="outline" size="sm" className="h-8 gap-1.5" onClick={addManual}>
                      <Plus className="h-3.5 w-3.5" /> Add pin manually
                    </Button>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                {pins.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-border p-6 text-center">
                    <p className="text-[13px] font-medium">No pins yet</p>
                    <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
                      Analyse the image, or click directly on the specimen to place a pin.
                    </p>
                  </div>
                ) : (
                  pins.map((pin, index) => (
                    <PinListItem
                      key={pin.tempId}
                      pin={pin}
                      index={index}
                      active={activeId === pin.tempId}
                      identifyingId={identifyingId}
                      onToggle={() => setActiveId(activeId === pin.tempId ? null : pin.tempId)}
                      onRemove={() => setPins((prev) => prev.filter((item) => item.tempId !== pin.tempId))}
                      onUpdate={(patch) => updatePin(pin.tempId, patch)}
                      onIdentify={() => identifyAtPoint(pin)}
                    />
                  ))
                )}
              </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
