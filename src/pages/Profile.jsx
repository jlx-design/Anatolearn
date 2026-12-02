import { useEffect, useRef, useState } from 'react';
import { BadgeCheck, LogOut, Upload } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import useIsAdmin from '@/hooks/useIsAdmin';
import { BRAND_NAME, COPYRIGHT } from '@/lib/brand';
import { LEVELS, PROGRAMMES } from '@/lib/anatomy';
import PageHeader from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Image } from '@/components/ui/image';

const EMPTY = {
  full_name: '',
  university: '',
  programme: '',
  level: '',
  study_goal: '',
  avatar_url: '',
};

export default function Profile() {
  const { user, logout } = useAuth();
  const { isAdmin } = useIsAdmin();
  const { toast } = useToast();
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState('');
  const fileRef = useRef(null);

  const signAvatar = async (fileUri) => {
    try {
      const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({ file_uri: fileUri, expires_in: 3600 });
      setAvatarUrl(signed_url);
    } catch {
      setAvatarUrl('');
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { items } = await base44.entities.StudentProfile.filter({ email: user?.email }, { limit: 1 });
        if (!active) return;
        const existing = items?.[0] || null;
        setProfile(existing);
        setForm({
          ...EMPTY,
          full_name: existing?.full_name || user?.full_name || '',
          university: existing?.university || '',
          programme: existing?.programme || '',
          level: existing?.level || '',
          study_goal: existing?.study_goal || '',
          avatar_url: existing?.avatar_url || '',
        });
        if (existing?.avatar_url) await signAvatar(existing.avatar_url);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [user?.email, user?.full_name]);

  const update = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const uploadAvatar = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
      setForm((prev) => ({ ...prev, avatar_url: file_uri }));
      await signAvatar(file_uri);
    } catch {
      toast({ title: 'Upload failed', description: 'Try a smaller image.', variant: 'destructive' });
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    if (!form.full_name.trim()) {
      toast({ title: 'Full name required', variant: 'destructive' });
      return;
    }
    setSaving(true);
    const payload = {
      ...form,
      full_name: form.full_name.trim(),
      email: user?.email || '',
    };
    try {
      if (profile) {
        const updated = await base44.entities.StudentProfile.update(profile.id, payload);
        setProfile(updated);
      } else {
        const created = await base44.entities.StudentProfile.create(payload);
        setProfile(created);
      }
      base44.auth.updateMe({ full_name: payload.full_name }).catch(() => {});
      window.dispatchEvent(new Event('anatolearn:profile'));
      toast({ title: 'Profile saved' });
    } catch {
      toast({ title: 'Could not save your profile', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const signOut = () => {
    logout(true);
  };

  return (
    <div>
      <PageHeader
        eyebrow="Profile"
        title="Your learner record"
        description="Your institution, programme and level let the administrator target material to your curriculum and interpret cohort performance."
        actions={<Button variant="outline" className="gap-2" onClick={signOut}><LogOut className="h-4 w-4" /> Sign out</Button>}
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="rounded-lg border border-border bg-card">
          <div className="border-b border-border px-5 py-4">
            <p className="eyebrow">Personal details</p>
          </div>
          <div className="space-y-4 p-5">
            <div className="flex items-center gap-4">
              <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-full border border-border bg-secondary">
                {avatarUrl ? (
                  <Image src={avatarUrl} alt="Profile" className="h-full w-full object-cover" />
                ) : (
                  <span className="font-mono text-[15px]">{(form.full_name || 'JL').slice(0, 2).toUpperCase()}</span>
                )}
              </div>
              <div>
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={uploadAvatar} />
                <Button variant="outline" size="sm" className="gap-1.5" onClick={() => fileRef.current?.click()} disabled={uploading}>
                  <Upload className="h-3.5 w-3.5" /> {uploading ? 'Uploading…' : 'Change photograph'}
                </Button>
                <p className="mt-1.5 text-[11px] text-muted-foreground">Optional · stored privately</p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label htmlFor="full_name" className="eyebrow">Full name</Label>
                <Input id="full_name" value={form.full_name} onChange={update('full_name')} className="mt-1.5 h-9 text-[13px]" />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="university" className="eyebrow">University or institution</Label>
                <Input id="university" value={form.university} onChange={update('university')} className="mt-1.5 h-9 text-[13px]" placeholder="e.g. University of Ghana" />
              </div>
              <div>
                <Label className="eyebrow">Programme of study</Label>
                <Select value={form.programme} onValueChange={(value) => setForm((prev) => ({ ...prev, programme: value }))}>
                  <SelectTrigger className="mt-1.5 h-9 text-[13px]"><SelectValue placeholder="Select programme" /></SelectTrigger>
                  <SelectContent>
                    {PROGRAMMES.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="eyebrow">Academic level</Label>
                <Select value={form.level} onValueChange={(value) => setForm((prev) => ({ ...prev, level: value }))}>
                  <SelectTrigger className="mt-1.5 h-9 text-[13px]"><SelectValue placeholder="Select level" /></SelectTrigger>
                  <SelectContent>
                    {LEVELS.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="study_goal" className="eyebrow">Study goal</Label>
                <Textarea
                  id="study_goal"
                  value={form.study_goal}
                  onChange={update('study_goal')}
                  rows={2}
                  className="mt-1.5 text-[13px]"
                  placeholder="e.g. Upper limb spotter in six weeks"
                />
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <Button onClick={save} disabled={saving || loading} className="min-w-[140px]">
                {saving ? 'Saving…' : 'Save profile'}
              </Button>
            </div>
          </div>
        </div>

        <aside className="space-y-4">
          <div className="rounded-lg border border-border bg-card p-4">
            <p className="eyebrow">Account</p>
            <p className="mt-2 truncate text-[13px] font-medium">{user?.full_name || 'Student'}</p>
            <p className="truncate text-[12px] text-muted-foreground">{user?.email}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Badge variant="secondary" className="text-[11px] tracking-normal font-medium">{user?.role || 'user'}</Badge>
              {isAdmin ? (
                <Badge className="gap-1 text-[11px] tracking-normal font-medium">
                  <BadgeCheck className="h-3 w-3" /> Administrator
                </Badge>
              ) : null}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-card p-4">
            <p className="eyebrow mb-1.5">Platform</p>
            <p className="text-[12.5px] leading-relaxed text-muted-foreground">
              {BRAND_NAME} · applied anatomy practical preparation. Designed and developed by Joshua Likem Nyoape, University of Ghana.
            </p>
            <p className="mt-2 text-[11px] tracking-normal text-muted-foreground font-medium">
              {COPYRIGHT}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-card p-4">
            <p className="eyebrow mb-1.5">Data</p>
            <p className="text-[12.5px] leading-relaxed text-muted-foreground">
              Your attempts and answers are visible only to you and the administrator.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
