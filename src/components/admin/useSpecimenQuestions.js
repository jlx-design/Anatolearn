import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';

export default function useSpecimenQuestions(image, onSaved) {
  const [pins, setPins] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    setLoading(true);
    base44.entities.Pin.filter({ image_id: image.id }, { sort: 'number', limit: 80 })
      .then((page) => { if (active) { setPins(page.items.map((pin) => ({ ...pin, tempId: pin.id }))); setActiveId(page.items[0]?.id || null); } })
      .catch((failure) => { if (active) setError(failure.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [image.id]);
  const save = async () => {
    setSaving(true);
    setError('');
    try {
      const { data } = await base44.functions.invoke('saveIdentificationKey', { imageId: image.id, pins });
      if (data.error) throw new Error(data.error);
      onSaved({ ...image, pin_count: data.approved });
    } catch (failure) {
      setError(failure.response?.data?.error || failure.message);
    } finally { setSaving(false); }
  };
  return { pins, setPins, activeId, setActiveId, loading, saving, error, save };
}
