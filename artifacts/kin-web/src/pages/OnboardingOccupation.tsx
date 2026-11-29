import React, { useRef, useState } from 'react';
import { useLocation } from 'wouter';
import { Loader2, Heart, Sparkles, Coffee, Camera, CheckCircle2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/contexts/AuthContext';
import { apiFetch } from '@/lib/api';

async function compressImageToDataUrl(file: File, maxDim = 720): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas unavailable'));
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export default function OnboardingOccupation() {
  const [, setLocation] = useLocation();
  const { t } = useTranslation();
  const { token } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [occupation, setOccupation] = useState('');
  const [intent, setIntent] = useState('');
  const [lifestyle, setLifestyle] = useState<Record<string, string[]>>({
    lifestyleDrinking: [], lifestyleSmoking: [], lifestyleExercise: [], lifestylePets: [],
  });
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [hasPhoto, setHasPhoto] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [error, setError] = useState('');
  const [isPending, setIsPending] = useState(false);

  // Restore saved profile, photos, or draft data
  React.useEffect(() => {
    let active = true;

    async function loadSavedData() {
      try {
        const rawDraft = localStorage.getItem('kin_occupation_draft');
        const draft = rawDraft ? JSON.parse(rawDraft) : null;

        let profile: any = null;
        if (token) {
          const [meRes, photosRes] = await Promise.all([
            apiFetch('/api/me', { headers: { Authorization: `Bearer ${token}` } }),
            apiFetch('/api/me/photos', { headers: { Authorization: `Bearer ${token}` } }),
          ]);
          if (meRes.ok) {
            try {
              profile = await meRes.json();
            } catch {}
          }
          if (photosRes.ok) {
            try {
              const photos = await photosRes.json();
              if (active && Array.isArray(photos) && photos.length > 0) {
                setHasPhoto(true);
                setPhotoPreview(photos[0].publicUrl || photos[0].storagePath || null);
              }
            } catch {}
          }
        }

        if (!active) return;

        const initialOcc = draft?.occupation || profile?.faculty || '';
        let initialIntent = draft?.intent || '';
        if (!initialIntent && profile?.primaryIntent) {
          const pi = String(profile.primaryIntent).toLowerCase();
          const intentValues: Record<string, string> = {
            'long-term partner': 'long_term_partner',
            'long-term, open to short': 'long_term_open_short',
            'short-term, open to long': 'short_term_open_long',
            'short-term fun': 'short_term_fun',
            'new friends': 'new_friends',
            'still figuring it out': 'figuring_it_out',
          };
          initialIntent = intentValues[pi] || (
            pi.includes('marriage') ? 'long_term_partner' :
            pi.includes('serious') || pi.includes('long') ? 'long_term_partner' :
            pi.includes('casual') ? 'short_term_fun' : ''
          );
        }

        if (initialOcc && !occupation) setOccupation(initialOcc);
        if (initialIntent) setIntent(initialIntent);
        if (profile) {
          setLifestyle({
            lifestyleDrinking: profile.lifestyleDrinking || [],
            lifestyleSmoking: profile.lifestyleSmoking || [],
            lifestyleExercise: profile.lifestyleExercise || [],
            lifestylePets: profile.lifestylePets || [],
          });
        }
      } catch {}
    }

    loadSavedData();
    return () => {
      active = false;
    };
  }, [token]);

  function saveDraft(occ: string, int: string) {
    try {
      localStorage.setItem('kin_occupation_draft', JSON.stringify({ occupation: occ, intent: int }));
    } catch {}
  }

  async function handlePhotoSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setIsUploadingPhoto(true);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      const res = await apiFetch('/api/me/photos', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          publicUrl: dataUrl,
          base64Data: dataUrl,
          isPrimary: true,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.message || t('onboarding.personal.saveFailed'));
        return;
      }
      setPhotoPreview(dataUrl);
      setHasPhoto(true);
    } catch {
      setError(t('onboarding.personal.saveFailed'));
    } finally {
      setIsUploadingPhoto(false);
    }
  }

  async function handleSubmit(e: React.FormEvent, skipOptional = false) {
    e.preventDefault();
    if (!hasPhoto) {
      setError(t('onboarding.occupation.photoRequired'));
      return;
    }

    setError('');
    setIsPending(true);
    const occupationValue = skipOptional ? '' : occupation.trim();
    const intentValue = skipOptional ? '' : intent;
    saveDraft(occupationValue, intentValue);

    try {
      const res = await apiFetch('/api/me/onboarding', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          ...(occupationValue ? { occupation: occupationValue } : {}),
          ...(intentValue ? { primaryGoal: intentValue } : {}),
          ...(occupationValue ? { locationType: occupationValue === 'Student' ? 'Campus' : 'City' } : {}),
          ...(!skipOptional ? lifestyle : {
            lifestyleDrinking: [], lifestyleSmoking: [], lifestyleExercise: [], lifestylePets: [],
          }),
        }),
      });

      let data: any = null;
      try {
        data = await res.json();
      } catch {}

      if (!res.ok) {
        setError(data?.message || t('onboarding.personal.saveFailed'));
        return;
      }

      localStorage.removeItem('kin_personal_draft');
      localStorage.removeItem('kin_occupation_draft');

      if (!skipOptional && occupationValue === 'Student') {
        setLocation('/onboarding/ur');
      } else {
        setLocation('/app');
      }
    } catch (err: any) {
      setError(err?.message || t('onboarding.personal.saveFailed'));
    } finally {
      setIsPending(false);
    }
  }

  return (
    <div className="flex-1 flex flex-col justify-between px-6 py-6 bg-[#0D1117] text-[#F0EDE6] select-none">
      {/* Step Header */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between text-xs text-[#A8A49E]">
          <span className="font-semibold text-[#2563EB]">{t('onboarding.occupation.step')}</span>
        </div>
        <div className="w-full h-1 bg-[#21262D] rounded-full overflow-hidden">
          <div className="w-2/3 h-full bg-[#2563EB] rounded-full" />
        </div>

        <h1 className="font-serif text-2xl font-bold text-[#F0EDE6] leading-tight mt-3">
          {t('onboarding.occupation.title')}
        </h1>
      </div>

      {/* Form Area */}
      <form onSubmit={handleSubmit} className="flex flex-col gap-5 my-auto py-4">
        {/* Occupation input */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold uppercase tracking-wider text-[#A8A49E]">
            {t('onboarding.occupation.careerLabel')} <span className="normal-case text-[#8B949E]">(optional)</span>
          </label>
          <input
            type="text"
            placeholder={t('onboarding.occupation.careerPlaceholder')}
            value={occupation}
            onChange={(e) => {
              setOccupation(e.target.value);
              setError('');
            }}
            className="w-full bg-[#1A1A2E] border-1.5 border-[#21262D] rounded-xl px-4 py-3 text-[#F0EDE6] placeholder-[#4A4742] outline-none focus:border-[#2563EB] font-medium"
          />
        </div>

        {/* Optional relationship intention */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold uppercase tracking-wider text-[#A8A49E]">
              What are you looking for?
            </label>
            <span className="text-[10px] text-[#8B949E]">Optional</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {[
              { value: 'long_term_partner', label: 'Long-term partner' },
              { value: 'long_term_open_short', label: 'Long-term, open to short' },
              { value: 'short_term_open_long', label: 'Short-term, open to long' },
              { value: 'short_term_fun', label: 'Short-term fun' },
              { value: 'new_friends', label: 'New friends' },
              { value: 'figuring_it_out', label: 'Still figuring it out' },
            ].map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={intent === option.value}
                onClick={() => { setIntent(intent === option.value ? '' : option.value); setError(''); }}
                className={`min-h-20 p-3 rounded-2xl border text-sm font-medium text-center transition-all ${
                  intent === option.value
                    ? 'border-[#E94057] bg-[#E94057]/15 text-white'
                    : 'border-[#30363D] bg-[#161B22] text-[#E6EDF3] hover:border-[#8B949E]'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>


        {/* Optional lifestyle compatibility */}
        <section className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#F0EDE6]">Your lifestyle</h2>
            <span className="text-[10px] text-[#8B949E]">All optional · Choose any that fit</span>
          </div>
          {([
            { key: 'lifestyleDrinking', title: 'Drinking', options: ['Never', 'Socially', 'Often', 'Prefer not to say'] },
            { key: 'lifestyleSmoking', title: 'Smoking', options: ['Never', 'Sometimes', 'Regularly', 'Prefer not to say'] },
            { key: 'lifestyleExercise', title: 'Exercise', options: ['Often', 'Sometimes', 'Rarely', 'Prefer not to say'] },
            { key: 'lifestylePets', title: 'Pets', options: ['Love pets', 'Have pets', 'No pets', 'Allergic', 'Prefer not to say'] },
          ] as const).map((question) => (
            <div key={question.key} className="flex flex-col gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#A8A49E]">{question.title}</h3>
              <div className="flex flex-wrap gap-2">
                {question.options.map((option) => {
                  const selected = lifestyle[question.key].includes(option);
                  return (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setLifestyle((current) => {
                        const values = current[question.key];
                        const next = selected ? values.filter((item) => item !== option) : [...values.filter((item) => item !== 'Prefer not to say' && option !== 'Prefer not to say'), option];
                        return { ...current, [question.key]: next };
                      })}
                      className={`px-3 py-2 rounded-full border text-xs font-medium transition-all ${
                        selected ? 'border-[#E94057] bg-[#E94057]/15 text-white' : 'border-[#30363D] bg-[#161B22] text-[#B8C0CC]'
                      }`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </section>

        {/* Mandatory Profile Photo */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold uppercase tracking-wider text-[#A8A49E]">
            {t('onboarding.occupation.photoLabel')}
          </label>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoSelected}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploadingPhoto}
            className={`w-full p-3 rounded-xl border-1.5 flex items-center gap-3 transition-all cursor-pointer ${
              hasPhoto
                ? 'border-[#3FB950] bg-[#3FB950]/10'
                : 'border-dashed border-[#21262D] bg-[#1A1A2E]/60 hover:border-[#2563EB]'
            }`}
          >
            {photoPreview ? (
              <img
                src={photoPreview}
                alt={t('onboarding.occupation.photoLabel')}
                className="w-11 h-11 rounded-lg object-cover border border-[#3FB950]"
              />
            ) : (
              <div className="w-11 h-11 rounded-lg bg-[#242438] flex items-center justify-center text-[#2563EB]">
                {isUploadingPhoto ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Camera className="w-5 h-5" />
                )}
              </div>
            )}
            <div className="flex-1 text-left">
              <span className="text-sm font-semibold text-[#F0EDE6] block">
                {hasPhoto ? t('onboarding.occupation.photoUploaded') : t('onboarding.occupation.uploadPhoto')}
              </span>
            </div>
            {hasPhoto && <CheckCircle2 className="w-5 h-5 text-[#3FB950]" />}
          </button>
        </div>

        {error && <span className="text-xs text-[#FF6B6B] font-medium mt-1">{error}</span>}
      </form>

      {/* Continue or skip optional compatibility questions */}
      <div className="pb-2 flex flex-col gap-3">
        <button
          onClick={handleSubmit}
          disabled={isPending || isUploadingPhoto || !hasPhoto}
          className="w-full h-13.5 bg-[#E94057] text-white rounded-full font-bold text-[15px] flex items-center justify-center gap-2 hover:bg-[#D92D48] active:scale-[0.98] transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shadow-lg"
        >
          {isPending ? <Loader2 className="w-5 h-5 animate-spin text-white" /> : <span>Continue</span>}
        </button>
        <button
          type="button"
          onClick={() => void handleSubmit(new Event('submit') as unknown as React.FormEvent, true)}
          disabled={isPending || isUploadingPhoto || !hasPhoto}
          className="w-full py-2 text-sm font-semibold text-[#A1A1AA] hover:text-white disabled:opacity-40"
        >
          Skip optional questions
        </button>
      </div>
    </div>
  );
}
