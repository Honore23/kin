import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle, CheckCircle2, Loader2, LogOut, Shield } from "lucide-react";
import { useTranslation } from "@workspace/i18n";
import { apiFetch } from "@/lib/api";

type ExistingAppeal = { status?: string } | null;

export function AccountAppealPage({
  token,
  onSignOut,
}: {
  token: string | null;
  onSignOut: () => void;
}) {
  const { t } = useTranslation();
  const [explanation, setExplanation] = useState("");
  const [appealPending, setAppealPending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    let active = true;
    void apiFetch("/api/account-appeals/mine", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("APPEAL_STATUS_FAILED");
        const appeal = await response.json() as ExistingAppeal;
        if (active) setAppealPending(appeal?.status === "pending");
      })
      .catch(() => {
        if (active) setError(t("appeal.failed"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token, t]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || explanation.trim().length < 10 || submitting) return;
    setSubmitting(true);
    setError("");
    try {
      const response = await apiFetch("/api/account-appeals", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ explanation: explanation.trim() }),
      });
      if (response.status === 409) {
        setAppealPending(true);
        return;
      }
      if (!response.ok) throw new Error("APPEAL_SUBMISSION_FAILED");
      setAppealPending(true);
      setExplanation("");
    } catch {
      setError(t("appeal.failed"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0D1117] px-4 py-10 text-[#F0EDE6]">
      <section className="w-full max-w-lg rounded-3xl border border-white/10 bg-[#151a20] p-6 shadow-2xl shadow-black/30 sm:p-9">
        <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#C9A84C]/15 text-[#C9A84C]">
          <Shield className="h-6 w-6" />
        </div>
        <h1 className="font-serif text-2xl font-bold">{t("appeal.title")}</h1>

        {loading ? (
          <div className="flex justify-center py-10" role="status">
            <Loader2 className="h-6 w-6 animate-spin text-[#C9A84C]" />
          </div>
        ) : appealPending ? (
          <div className="mt-6 flex items-center gap-3 rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.07] p-4 text-sm text-emerald-200">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            {t("appeal.pending")}
          </div>
        ) : (
          <form onSubmit={submit} className="mt-6 space-y-4">
            <label htmlFor="appeal-reason" className="block text-sm font-semibold text-white/75">
              {t("appeal.reason")}
            </label>
            <textarea
              id="appeal-reason"
              value={explanation}
              onChange={(event) => setExplanation(event.target.value)}
              placeholder={t("appeal.placeholder")}
              minLength={10}
              maxLength={1000}
              required
              rows={5}
              className="w-full resize-y rounded-xl border border-white/10 bg-[#0D1117] p-4 text-sm leading-6 text-white outline-none transition placeholder:text-white/30 focus:border-[#C9A84C]/70"
            />
            {explanation.trim().length > 0 && explanation.trim().length < 10 && (
              <p className="text-xs text-rose-300">{t("appeal.tooShort")}</p>
            )}
            {error && <p role="alert" className="flex items-center gap-2 text-sm text-rose-300"><AlertCircle className="h-4 w-4" />{error}</p>}
            <button
              type="submit"
              disabled={submitting || explanation.trim().length < 10}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#C9A84C] px-4 py-3 text-sm font-bold text-[#141414] transition hover:bg-[#dfbd68] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {t("appeal.submit")}
            </button>
          </form>
        )}

        <button type="button" onClick={onSignOut} className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-white/55 transition hover:text-white">
          <LogOut className="h-4 w-4" />
          {t("appeal.signOut")}
        </button>
      </section>
    </main>
  );
}
