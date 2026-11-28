import { useCallback, useEffect, useState } from "react";
import { Heart, X } from "lucide-react";
import { useTranslation } from "@workspace/i18n";

type Recommendation = {
  id: string;
  firstName: string;
  age: number | null;
  location: string;
  photos: string[];
  bio?: string | null;
};

const API_BASE =
  import.meta.env.VITE_API_URL ??
  (import.meta.env.VITE_DOMAIN ? `https://${import.meta.env.VITE_DOMAIN}` : "https://kin-x81d.onrender.com");

export function MarriageRoom({ token, profile, onProfileRefresh }: {
  token: string | null;
  profile: any;
  onProfileRefresh: () => Promise<void>;
}) {
  const { t } = useTranslation();
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [introduction, setIntroduction] = useState("");
  const [preferredGender, setPreferredGender] = useState("any");
  const [minAge, setMinAge] = useState("18");
  const [maxAge, setMaxAge] = useState("99");
  const [distance, setDistance] = useState("100");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [paymentPending, setPaymentPending] = useState(false);

  const hasAccess = Boolean(profile?.marriageRoomUntil && new Date(profile.marriageRoomUntil).getTime() > Date.now());
  const requestHeaders = { Authorization: `Bearer ${token ?? ""}`, "Content-Type": "application/json" };

  const refreshPaymentStatus = useCallback(async () => {
    if (!token) return;
    const response = await fetch(`${API_BASE}/api/payments`, { headers: requestHeaders });
    if (!response.ok) throw new Error("PAYMENTS_FETCH_FAILED");
    const payments = await response.json();
    setPaymentPending(Array.isArray(payments) && payments.some((payment: any) =>
      payment.productType === "marriage_room_access" && payment.status === "pending",
    ));
  }, [token]);

  useEffect(() => {
    const onFocus = () => {
      void refreshPaymentStatus().catch(() => setError(t("errors.generic")));
      void onProfileRefresh().catch(() => setError(t("errors.generic")));
    };
    void refreshPaymentStatus().catch(() => setError(t("errors.generic")));
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [onProfileRefresh, refreshPaymentStatus, t]);

  useEffect(() => {
    setPreferredGender(profile?.preferredGender ?? "any");
    setMinAge(String(profile?.preferredMinAge ?? 18));
    setMaxAge(String(profile?.preferredMaxAge ?? 99));
    setDistance(String(profile?.preferredDistanceKm ?? 100));
  }, [profile?.preferredGender, profile?.preferredMinAge, profile?.preferredMaxAge, profile?.preferredDistanceKm]);

  const loadRecommendations = useCallback(async () => {
    if (!token || !hasAccess) {
      setRecommendations([]);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`${API_BASE}/api/match-queue?room=marriage`, { headers: requestHeaders });
      if (!response.ok) throw new Error("QUEUE_FAILED");
      const result = await response.json();
      setRecommendations(Array.isArray(result) ? result : []);
    } catch {
      setError(t("errors.generic"));
    } finally {
      setLoading(false);
    }
  }, [hasAccess, t, token]);

  useEffect(() => {
    void loadRecommendations();
  }, [loadRecommendations]);

  async function joinRoom() {
    if (!token || busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`${API_BASE}/api/payments/initiate`, {
        method: "POST",
        headers: requestHeaders,
        body: JSON.stringify({ productType: "marriage_room_access" }),
      });
      if (!response.ok) throw new Error("PAYMENT_FAILED");
      const payment = await response.json();
      setPaymentPending(true);
      if (payment.ussdDialerUrl) window.location.assign(payment.ussdDialerUrl);
    } catch {
      setError(t("errors.generic"));
    } finally {
      setBusy(false);
    }
  }

  async function savePreferences() {
    const min = Number(minAge);
    const max = Number(maxAge);
    const km = Number(distance);
    if (!Number.isInteger(min) || !Number.isInteger(max) || !Number.isInteger(km) || min < 18 || max > 99 || min > max || km < 1 || km > 500) {
      setError(t("marriage.invalidPreferences"));
      return;
    }
    setSaving(true);
    setError("");
    try {
      const response = await fetch(`${API_BASE}/api/me`, {
        method: "PATCH",
        headers: requestHeaders,
        body: JSON.stringify({ preferredGender, preferredMinAge: min, preferredMaxAge: max, preferredDistanceKm: km }),
      });
      if (!response.ok) throw new Error("PREFERENCES_FAILED");
      await onProfileRefresh();
      await loadRecommendations();
    } catch {
      setError(t("errors.generic"));
    } finally {
      setSaving(false);
    }
  }

  async function respond(candidateId: string, liked: boolean) {
    if (!token || busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`${API_BASE}/api/${liked ? "interests" : "passes"}`, {
        method: "POST",
        headers: requestHeaders,
        body: JSON.stringify(liked
          ? { toUserId: candidateId, reactionType: "serious", introduction: introduction.trim() }
          : { targetUserId: candidateId, action: "hard_reject" }),
      });
      if (!response.ok) throw new Error("RESPONSE_FAILED");
      const result = await response.json();
      setIntroduction("");
      setRecommendations((current) => current.filter((candidate) => candidate.id !== candidateId));
      if (result.matchCreated && result.matchId) window.location.assign(`/match/${result.matchId}`);
    } catch {
      setError(t("errors.generic"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex-1 overflow-y-auto p-5 space-y-4">
      <h2 className="font-serif text-lg font-bold text-[#F0EDE6]">{t("marriage.title")}</h2>
      {!hasAccess ? (
        <div className="min-h-72 flex flex-col items-center justify-center gap-4 rounded-2xl border border-[#C9A84C]/30 bg-[#1A1A2E] p-6 text-center">
          <h3 className="font-serif text-xl font-bold text-[#F0EDE6]">{t("marriage.membershipTitle")}</h3>
          <p className="text-xl font-bold text-[#C9A84C]">{t("marriage.price")}</p>
          <p className="text-sm text-[#A8A49E]">{t("marriage.duration")}</p>
          <button type="button" onClick={() => void joinRoom()} disabled={busy || paymentPending} className="rounded-full bg-[#C9A84C] px-6 py-3 text-sm font-bold text-[#0D1117] disabled:opacity-50">
            {busy ? "…" : paymentPending ? t("marriage.paymentPending") : t("marriage.join")}
          </button>
          {paymentPending && <button type="button" onClick={() => { void refreshPaymentStatus(); void onProfileRefresh(); }} className="text-xs text-[#A8A49E] underline">{t("marriage.refreshStatus")}</button>}
        </div>
      ) : (
        <>
          <p className="text-xs font-semibold text-[#3FB950]">
            {t("marriage.activeUntil", { date: new Date(profile.marriageRoomUntil).toLocaleDateString() })}
          </p>
          <section className="rounded-2xl border border-[#21262D] bg-[#1A1A2E] p-4 space-y-3">
            <h3 className="text-sm font-bold text-[#F0EDE6]">{t("marriage.preferences")}</h3>
            <div className="grid grid-cols-3 gap-2">
              {(["any", "Female", "Male"] as const).map((gender) => (
                <button key={gender} type="button" onClick={() => setPreferredGender(gender)} className={`rounded-lg border px-2 py-2 text-xs ${preferredGender === gender ? "border-[#C9A84C] bg-[#C9A84C] text-[#0D1117]" : "border-[#21262D] text-[#A8A49E]"}`}>
                  {t(`marriage.gender.${gender}`)}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[
                [t("marriage.minAge"), minAge, setMinAge],
                [t("marriage.maxAge"), maxAge, setMaxAge],
                [t("marriage.maxDistance"), distance, setDistance],
              ].map(([label, value, setter]) => (
                <label key={label as string} className="space-y-1 text-[10px] text-[#A8A49E]">
                  <span>{label as string}</span>
                  <input value={value as string} onChange={(event) => (setter as (value: string) => void)(event.target.value)} inputMode="numeric" className="w-full rounded-lg border border-[#21262D] bg-[#0D1117] p-2 text-sm text-[#F0EDE6]" />
                </label>
              ))}
            </div>
            <button type="button" onClick={() => void savePreferences()} disabled={saving} className="w-full rounded-lg bg-[#0D1117] py-2 text-xs font-semibold text-[#F0EDE6] disabled:opacity-50">
              {saving ? "…" : t("common.save")}
            </button>
          </section>
          {error && <p role="alert" className="text-xs text-[#FF6B6B]">{error}</p>}
          {loading && <p className="text-center text-sm text-[#A8A49E]">{t("common.loading")}</p>}
          {!loading && recommendations.length === 0 && <p className="text-center text-sm text-[#A8A49E]">{t("marriage.noRecommendations")}</p>}
          {recommendations.map((candidate) => (
            <article key={candidate.id} className="overflow-hidden rounded-2xl border border-[#21262D] bg-[#1A1A2E]">
              {candidate.photos[0] && <img src={candidate.photos[0]} alt="" className="max-h-[28rem] w-full object-cover" />}
              <div className="space-y-3 p-4">
                <div>
                  <h3 className="font-serif text-xl font-bold text-[#F0EDE6]">{candidate.firstName}{candidate.age ? `, ${candidate.age}` : ""}</h3>
                  <p className="text-xs text-[#A8A49E]">{candidate.location}</p>
                </div>
                {candidate.bio && <p className="text-sm text-[#F0EDE6]">{candidate.bio}</p>}
                <textarea value={introduction} onChange={(event) => setIntroduction(event.target.value)} maxLength={300} placeholder={t("marriage.introductionPlaceholder")} className="w-full resize-none rounded-xl border border-[#21262D] bg-[#0D1117] p-3 text-sm text-[#F0EDE6] placeholder:text-[#8B949E]" />
                <div className="flex gap-2">
                  <button type="button" disabled={busy} onClick={() => void respond(candidate.id, false)} className="flex flex-1 items-center justify-center gap-2 rounded-full border border-[#21262D] py-3 text-sm font-bold text-[#F0EDE6] disabled:opacity-50"><X className="h-4 w-4" />{t("marriage.pass")}</button>
                  <button type="button" disabled={busy} onClick={() => void respond(candidate.id, true)} className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#C9A84C] py-3 text-sm font-bold text-[#0D1117] disabled:opacity-50"><Heart className="h-4 w-4" />{t("marriage.introduce")}</button>
                </div>
              </div>
            </article>
          ))}
        </>
      )}
      {!hasAccess && error && <p role="alert" className="text-xs text-[#FF6B6B]">{error}</p>}
    </div>
  );
}
