import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { createClient, type Session, type SupabaseClient } from "@supabase/supabase-js";
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  ChevronRight,
  CircleDollarSign,
  FileImage,
  Fingerprint,
  LoaderCircle,
  LogOut,
  RefreshCw,
  Shield,
  ShieldAlert,
  UserRoundCheck,
  UsersRound,
  X,
} from "lucide-react";
import {
  changeLanguage,
  getCurrentLanguage,
  useTranslation,
  type SupportedLanguage,
} from "@workspace/i18n";
import { APP_NAME } from "./config";

type AdminQueue = "payments" | "selfies" | "posts" | "reports" | "appeals";
type AccessState = "loading" | "signed-out" | "checking" | "allowed" | "denied" | "error";
type QueueItem = {
  id: string;
  userId?: string;
  authorId?: string;
  authorName?: string | null;
  fullName?: string | null;
  phoneNumber?: string | null;
  productType?: string;
  amountRwf?: number;
  metadata?: Record<string, unknown> | null;
  selfieUrl?: string;
  profilePhotoUrls?: string[];
  reportedName?: string | null;
  reportedId?: string | null;
  postText?: string | null;
  text?: string | null;
  photoUrls?: string[];
  reason?: string;
  details?: string | null;
  explanation?: string;
  createdAt?: string;
};
type UserAnalytics = {
  totalUsers: number;
  points: Array<{ date: string; userCount: number }>;
  updatedAt: string;
};

const QUEUE_PATHS: Record<AdminQueue, string> = {
  payments: "/api/admin/payments/pending",
  selfies: "/api/admin/selfie-verifications",
  posts: "/api/admin/posts/pending",
  reports: "/api/admin/reports",
  appeals: "/api/admin/account-appeals",
};

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const API_BASE_URL = import.meta.env.VITE_API_URL?.replace(/\/+$/, "");
const HAS_CONFIG = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY && API_BASE_URL);

function createSupabaseClient(): SupabaseClient | null {
  if (!HAS_CONFIG) return null;
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      storage: window.localStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  });
}

function LanguageToggle() {
  const { t } = useTranslation();
  const [language, setLanguage] = useState<SupportedLanguage>(getCurrentLanguage());

  async function selectLanguage(next: SupportedLanguage) {
    await changeLanguage(next);
    localStorage.setItem("kin_language", next);
    setLanguage(next);
  }

  return (
    <div className="flex items-center rounded-full border border-white/10 bg-white/[0.03] p-1" aria-label={t("admin.language")}>
      {(["en", "rw"] as const).map((next) => (
        <button
          key={next}
          type="button"
          onClick={() => void selectLanguage(next)}
          className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
            language === next ? "bg-[#C9A84C] text-[#111318]" : "text-white/60 hover:text-white"
          }`}
          aria-pressed={language === next}
        >
          {t(next === "en" ? "settings.languageEn" : "settings.languageRw")}
        </button>
      ))}
    </div>
  );
}

function Spinner({ label }: { label: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-sm text-white/55" role="status">
      <LoaderCircle className="h-5 w-5 animate-spin text-[#C9A84C]" />
      {label}
    </div>
  );
}

function App() {
  const { t } = useTranslation();
  const supabase = useMemo(createSupabaseClient, []);
  const [session, setSession] = useState<Session | null>(null);
  const [access, setAccess] = useState<AccessState>(HAS_CONFIG ? "loading" : "error");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [queue, setQueue] = useState<AdminQueue>("payments");
  const [items, setItems] = useState<QueueItem[]>([]);
  const [loadingQueue, setLoadingQueue] = useState(false);
  const [workingId, setWorkingId] = useState<string | null>(null);
  const [queueError, setQueueError] = useState("");
  const [userAnalytics, setUserAnalytics] = useState<UserAnalytics | null>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);
  const [analyticsError, setAnalyticsError] = useState("");
  const analyticsRequestInFlight = useRef(false);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setAccess(nextSession ? "checking" : "signed-out");
      setAuthError("");
    });

    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) {
        setAuthError(t("admin.authFailed"));
        setAccess("error");
        return;
      }
      setSession(data.session);
      setAccess(data.session ? "checking" : "signed-out");
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [supabase, t]);

  useEffect(() => {
    if (!session || !API_BASE_URL) return;
    let active = true;
    setAccess("checking");
    void fetch(`${API_BASE_URL}/api/admin/status`, {
      headers: { Authorization: `Bearer ${session.access_token}` },
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("Admin access check failed");
        const result = await response.json() as { isAdmin?: boolean };
        if (active) setAccess(result.isAdmin ? "allowed" : "denied");
      })
      .catch(() => {
        if (active) {
          setAuthError(t("admin.authFailed"));
          setAccess("error");
        }
      });

    return () => {
      active = false;
    };
  }, [session, t]);

  const loadQueue = useCallback(async () => {
    if (!session || !API_BASE_URL) return;
    setLoadingQueue(true);
    setQueueError("");
    try {
      const response = await fetch(`${API_BASE_URL}${QUEUE_PATHS[queue]}`, {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      if (!response.ok) throw new Error(`Queue request failed (${response.status})`);
      const data: unknown = await response.json();
      setItems(Array.isArray(data) ? data as QueueItem[] : []);
    } catch {
      setQueueError(t("admin.loadFailed"));
      setItems([]);
    } finally {
      setLoadingQueue(false);
    }
  }, [queue, session, t]);

  const loadUserAnalytics = useCallback(async () => {
    if (!session || !API_BASE_URL || analyticsRequestInFlight.current) return;
    analyticsRequestInFlight.current = true;
    setLoadingAnalytics(true);
    setAnalyticsError("");
    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/analytics/users`, {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      if (!response.ok) throw new Error("User analytics request failed");
      const data: unknown = await response.json();
      if (
        !data ||
        typeof data !== "object" ||
        !("totalUsers" in data) ||
        typeof data.totalUsers !== "number" ||
        !("points" in data) ||
        !Array.isArray(data.points) ||
        !("updatedAt" in data) ||
        typeof data.updatedAt !== "string"
      ) {
        throw new Error("Invalid user analytics response");
      }
      setUserAnalytics(data as UserAnalytics);
    } catch {
      setAnalyticsError(t("admin.analyticsFailed"));
    } finally {
      analyticsRequestInFlight.current = false;
      setLoadingAnalytics(false);
    }
  }, [session, t]);

  useEffect(() => {
    if (access === "allowed") void loadQueue();
  }, [access, loadQueue]);

  useEffect(() => {
    if (access !== "allowed") return;
    void loadUserAnalytics();
    const intervalId = window.setInterval(() => void loadUserAnalytics(), 15_000);
    return () => window.clearInterval(intervalId);
  }, [access, loadUserAnalytics]);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setAuthError("");
    setAccess("checking");
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error) {
      setAuthError(t("admin.signInFailed"));
      setAccess("signed-out");
    }
  }

  async function signOut() {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) setAuthError(t("admin.authFailed"));
    else {
      setItems([]);
      setPassword("");
    }
  }

  async function review(item: QueueItem, endpoint: string, body: Record<string, unknown>) {
    const itemId = item.userId ?? item.id;
    if (!session || !API_BASE_URL || !itemId || workingId) return;
    setWorkingId(itemId);
    setQueueError("");
    try {
      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(body),
      });
      if (!response.ok) throw new Error(`Review request failed (${response.status})`);
      await loadQueue();
    } catch {
      setQueueError(t("admin.reviewFailed"));
    } finally {
      setWorkingId(null);
    }
  }

  async function approvePayment(item: QueueItem) {
    const transactionId = window.prompt(t("admin.transactionPrompt"));
    if (!transactionId?.trim()) return;
    await review(item, `/api/admin/payments/${item.id}/approve`, {
      momoTransactionId: transactionId.trim(),
    });
  }

  const tabs: { key: AdminQueue; label: string; icon: ReactNode }[] = [
    { key: "payments", label: t("admin.payments"), icon: <CircleDollarSign /> },
    { key: "selfies", label: t("admin.selfies"), icon: <Fingerprint /> },
    { key: "posts", label: t("admin.posts"), icon: <FileImage /> },
    { key: "reports", label: t("admin.reports"), icon: <ShieldAlert /> },
    { key: "appeals", label: t("admin.appeals"), icon: <UsersRound /> },
  ];

  if (!HAS_CONFIG) {
    return (
      <Shell>
        <Header />
        <Notice icon={<AlertCircle />} title={t("admin.configurationMissing")} />
      </Shell>
    );
  }

  if (access === "loading" || access === "checking") {
    return (
      <Shell>
        <Header />
        <Spinner label={t("admin.checkingAccess")} />
      </Shell>
    );
  }

  if (access === "signed-out" || access === "error") {
    return (
      <Shell>
        <Header />
        <section className="mx-auto w-full max-w-md rounded-3xl border border-white/10 bg-[#151a20]/90 p-7 shadow-2xl shadow-black/30 sm:p-9">
          <div className="mb-7 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#C9A84C]/15 text-[#C9A84C]">
            <Shield className="h-6 w-6" />
          </div>
          <h1 className="font-[Manrope] text-2xl font-extrabold tracking-tight">{t("admin.title")}</h1>
          <form onSubmit={signIn} className="mt-7 space-y-4">
            <label className="block space-y-2 text-sm font-medium text-white/75">
              {t("admin.email")}
              <input
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#0D1117] px-4 py-3 text-white outline-none transition placeholder:text-white/25 focus:border-[#C9A84C]/70"
              />
            </label>
            <label className="block space-y-2 text-sm font-medium text-white/75">
              {t("admin.password")}
              <input
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#0D1117] px-4 py-3 text-white outline-none transition placeholder:text-white/25 focus:border-[#C9A84C]/70"
              />
            </label>
            {authError && <p role="alert" className="flex gap-2 text-sm text-rose-300"><AlertCircle className="h-4 w-4 shrink-0" />{authError}</p>}
            <button type="submit" className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#C9A84C] px-4 py-3 font-bold text-[#141414] transition hover:bg-[#dfbd68]">
              {t("admin.signIn")}
              <ArrowUpRight className="h-4 w-4" />
            </button>
          </form>
        </section>
      </Shell>
    );
  }

  if (access === "denied") {
    return (
      <Shell>
        <Header />
        <Notice
          icon={<ShieldAlert />}
          title={t("admin.notAuthorized")}
          action={<button onClick={() => void signOut()} className="mt-5 rounded-xl border border-white/10 px-4 py-2 text-sm font-semibold hover:bg-white/5">{t("admin.signOut")}</button>}
        />
      </Shell>
    );
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-white/[0.08] bg-[#0d1117]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-4 sm:px-7">
          <Header />
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-xs text-white/40">{t("admin.signedInAs")}</p>
              <p className="max-w-56 truncate text-sm font-semibold text-white/80">{session?.user.email}</p>
            </div>
            <button type="button" onClick={() => void signOut()} className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-sm font-semibold text-white/75 transition hover:border-white/20 hover:text-white">
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">{t("admin.signOut")}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-4 py-7 sm:px-7 sm:py-10">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#C9A84C]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#C9A84C]" />
              {t("admin.operations")}
            </p>
            <h1 className="font-[Manrope] text-3xl font-extrabold tracking-tight sm:text-4xl">{t("admin.title")}</h1>
          </div>
          <button type="button" onClick={() => void loadQueue()} disabled={loadingQueue} className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-sm font-semibold text-white/80 transition hover:bg-white/[0.07] disabled:opacity-50">
            <RefreshCw className={`h-4 w-4 ${loadingQueue ? "animate-spin" : ""}`} />
            {t("admin.refresh")}
          </button>
        </div>

        <UserGrowthPanel
          analytics={userAnalytics}
          loading={loadingAnalytics}
          error={analyticsError}
          onRefresh={() => void loadUserAnalytics()}
        />

        <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-5">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setQueue(tab.key)}
              className={`flex min-h-24 flex-col items-start justify-between rounded-2xl border p-4 text-left transition ${
                queue === tab.key
                  ? "border-[#C9A84C]/60 bg-[#C9A84C]/10 text-[#E4C977]"
                  : "border-white/[0.08] bg-white/[0.025] text-white/55 hover:border-white/20 hover:text-white/85"
              }`}
              aria-pressed={queue === tab.key}
            >
              <span className="flex w-full items-center justify-between">
                <span className="[&>svg]:h-5 [&>svg]:w-5">{tab.icon}</span>
                <ChevronRight className={`h-4 w-4 transition ${queue === tab.key ? "translate-x-0 opacity-100" : "-translate-x-1 opacity-0"}`} />
              </span>
              <span className="text-sm font-bold">{tab.label}</span>
            </button>
          ))}
        </div>

        <section className="overflow-hidden rounded-3xl border border-white/[0.08] bg-[#11161d]/80">
          <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4 sm:px-6">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.05] text-[#C9A84C] [&>svg]:h-4 [&>svg]:w-4">
                {tabs.find((tab) => tab.key === queue)?.icon}
              </span>
              <div>
                <h2 className="font-bold">{tabs.find((tab) => tab.key === queue)?.label}</h2>
                <p className="text-xs text-white/40">{loadingQueue ? t("admin.loading") : `${items.length}`}</p>
              </div>
            </div>
            <LanguageToggle />
          </div>

          {queueError && (
            <div role="alert" className="m-4 flex items-center gap-2 rounded-xl border border-rose-400/20 bg-rose-400/[0.07] px-4 py-3 text-sm text-rose-200">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {queueError}
            </div>
          )}
          {loadingQueue ? (
            <Spinner label={t("admin.loading")} />
          ) : items.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/[0.04] text-white/30">
                <Check className="h-5 w-5" />
              </div>
              <p className="font-semibold text-white/70">{t("admin.empty")}</p>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.07]">
              {items.map((item) => (
                <ReviewCard
                  key={item.id}
                  item={item}
                  queue={queue}
                  busy={workingId === item.id || workingId === item.userId}
                  onApprovePayment={() => void approvePayment(item)}
                  onReview={(endpoint, body) => void review(item, endpoint, body)}
                />
              ))}
            </div>
          )}
        </section>
        <footer className="mt-6 flex items-center justify-center gap-2 text-xs text-white/30">
          <Shield className="h-3.5 w-3.5" />
          {t("admin.protectedSession")}
        </footer>
      </main>
    </div>
  );
}

function UserGrowthPanel({
  analytics,
  loading,
  error,
  onRefresh,
}: {
  analytics: UserAnalytics | null;
  loading: boolean;
  error: string;
  onRefresh: () => void;
}) {
  const { t } = useTranslation();
  const points = analytics?.points ?? [];
  const chartWidth = 640;
  const chartHeight = 160;
  const padding = 12;
  const values = points.map((point) => point.userCount);
  const minValue = values.length ? Math.min(...values) : 0;
  const maxValue = values.length ? Math.max(...values) : 0;
  const valueRange = Math.max(maxValue - minValue, 1);
  const chartPoints = points.map((point, index) => {
    const x = padding + (index / Math.max(points.length - 1, 1)) * (chartWidth - padding * 2);
    const y = chartHeight - padding - ((point.userCount - minValue) / valueRange) * (chartHeight - padding * 2);
    return `${x},${y}`;
  }).join(" ");
  const firstDate = points[0]?.date;
  const lastDate = points[points.length - 1]?.date;
  const dateLabel = (date: string | undefined) =>
    date ? new Date(`${date}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : "";

  return (
    <section className="mb-6 rounded-3xl border border-white/[0.08] bg-[#11161d]/80 p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold">{t("admin.userGrowth")}</h2>
          <p className="mt-1 text-xs text-white/40">{t("admin.last30Days")}</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/[0.07] px-3 py-1.5 text-xs font-semibold text-emerald-200">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
            {t("admin.live")}
          </span>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            aria-label={t("admin.refresh")}
            className="rounded-xl border border-white/10 p-2 text-white/60 transition hover:text-white disabled:opacity-40"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-[200px_1fr] md:items-center">
        <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-white/40">{t("admin.totalUsers")}</p>
          <p className="mt-2 text-4xl font-extrabold tabular-nums text-[#E4C977]">
            {analytics ? analytics.totalUsers.toLocaleString() : "—"}
          </p>
        </div>
        <div className="min-w-0">
          {analytics ? (
            <>
              <svg
                viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                preserveAspectRatio="none"
                role="img"
                aria-label={t("admin.userGrowthChart", { count: analytics.totalUsers })}
                className="h-36 w-full overflow-visible"
              >
                <line x1={padding} y1={chartHeight - padding} x2={chartWidth - padding} y2={chartHeight - padding} stroke="rgba(255,255,255,0.12)" />
                <polyline
                  points={chartPoints}
                  fill="none"
                  stroke="#C9A84C"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {points.length > 0 && (
                  <circle
                    cx={chartWidth - padding}
                    cy={chartPoints.split(" ").at(-1)?.split(",")[1]}
                    r="5"
                    fill="#C9A84C"
                  />
                )}
              </svg>
              <div className="flex justify-between text-[11px] text-white/40">
                <span>{dateLabel(firstDate)}</span>
                <span>{dateLabel(lastDate)}</span>
              </div>
            </>
          ) : loading ? (
            <div className="flex h-36 items-center justify-center gap-2 text-sm text-white/45">
              <LoaderCircle className="h-4 w-4 animate-spin" />
              {t("admin.loading")}
            </div>
          ) : (
            <p className="flex h-36 items-center justify-center text-sm text-white/45">{t("admin.noAnalytics")}</p>
          )}
          {error && <p role="alert" className="mt-2 text-xs text-rose-300">{error}</p>}
          {analytics && (
            <p className="mt-2 text-right text-[11px] text-white/35">
              {t("admin.updatedAt", { time: new Date(analytics.updatedAt).toLocaleTimeString() })}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

function Header() {
  const { t } = useTranslation();
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#C9A84C] font-[Manrope] text-lg font-extrabold text-[#111318]">k</div>
      <div>
        <p className="font-[Manrope] text-base font-extrabold tracking-tight">
          {APP_NAME} <span className="font-medium text-white/45">{t("admin.panel")}</span>
        </p>
        <p className="text-[11px] text-white/35">{t("admin.title")}</p>
      </div>
    </div>
  );
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-10 px-4 py-10">
      <div className="flex w-full max-w-md items-center justify-between">
        <Header />
        <LanguageToggle />
      </div>
      {children}
    </main>
  );
}

function Notice({ icon, title, action }: { icon: ReactNode; title: string; action?: ReactNode }) {
  return (
    <section className="w-full max-w-md rounded-3xl border border-white/10 bg-[#151a20]/90 p-8 text-center shadow-2xl shadow-black/30">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-300/10 text-amber-200 [&>svg]:h-6 [&>svg]:w-6">{icon}</div>
      <h1 className="font-[Manrope] text-lg font-bold">{title}</h1>
      {action}
    </section>
  );
}

function ReviewCard({
  item,
  queue,
  busy,
  onApprovePayment,
  onReview,
}: {
  item: QueueItem;
  queue: AdminQueue;
  busy: boolean;
  onApprovePayment: () => void;
  onReview: (endpoint: string, body: Record<string, unknown>) => void;
}) {
  const { t } = useTranslation();
  const buttonClass = "inline-flex items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-45";
  const approveClass = `${buttonClass} bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25`;
  const neutralClass = `${buttonClass} border border-white/10 bg-white/[0.04] text-white/75 hover:bg-white/[0.08]`;
  const dangerClass = `${buttonClass} bg-rose-500/15 text-rose-200 hover:bg-rose-500/25`;
  const reviewPath = (suffix: string) => {
    const route = queue === "appeals" ? "account-appeals" : queue;
    return `/api/admin/${route}/${item.id}/${suffix}`;
  };

  return (
    <article className="p-5 sm:p-6">
      {queue === "payments" && (
        <>
          <h3 className="font-bold">{item.fullName || item.userId}</h3>
          <p className="mt-1 text-sm text-white/55">{item.phoneNumber} · {item.productType} · {item.amountRwf} RWF</p>
          {item.metadata && <pre className="mt-3 overflow-auto rounded-xl bg-black/20 p-3 text-xs text-white/50">{JSON.stringify(item.metadata, null, 2)}</pre>}
          <div className="mt-4 flex flex-wrap gap-2">
            {item.productType === "marriage_room_access" ? (
              <button type="button" disabled={busy} onClick={onApprovePayment} className={approveClass}><Check className="h-4 w-4" />{t("admin.approve")}</button>
            ) : (
              <span className="self-center text-xs text-white/45">{t("admin.disabledPayment")}</span>
            )}
            <button type="button" disabled={busy} onClick={() => onReview(`/api/admin/payments/${item.id}/reject`, {})} className={neutralClass}><X className="h-4 w-4" />{t("admin.reject")}</button>
          </div>
        </>
      )}
      {queue === "selfies" && (
        <>
          <h3 className="font-bold">{item.fullName || item.userId}</h3>
          {item.selfieUrl && <img src={item.selfieUrl} alt={t("admin.selfieAlt")} className="mt-4 max-h-[34rem] w-full rounded-2xl bg-black/20 object-contain" />}
          {item.profilePhotoUrls?.length ? (
            <div className="mt-3 flex flex-wrap gap-2">{item.profilePhotoUrls.map((url) => <img key={url} src={url} alt={t("admin.profilePhotoAlt")} className="h-20 w-20 rounded-xl object-cover" />)}</div>
          ) : null}
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" disabled={busy} onClick={() => onReview(`/api/admin/selfie-verifications/${item.userId}/review`, { decision: "approve" })} className={approveClass}><UserRoundCheck className="h-4 w-4" />{t("admin.approve")}</button>
            <button type="button" disabled={busy} onClick={() => onReview(`/api/admin/selfie-verifications/${item.userId}/review`, { decision: "reject" })} className={neutralClass}><X className="h-4 w-4" />{t("admin.reject")}</button>
          </div>
        </>
      )}
      {queue === "posts" && (
        <>
          <h3 className="font-bold">{item.authorName || item.authorId}</h3>
          {item.text && <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-white/65">{item.text}</p>}
          <PhotoGrid urls={item.photoUrls} alt={t("admin.postPhotoAlt")} />
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" disabled={busy} onClick={() => onReview(`/api/admin/posts/${item.id}/review`, { decision: "approve" })} className={approveClass}><Check className="h-4 w-4" />{t("admin.approvePost")}</button>
            <button type="button" disabled={busy} onClick={() => onReview(`/api/admin/posts/${item.id}/review`, { decision: "reject" })} className={neutralClass}><X className="h-4 w-4" />{t("admin.rejectPost")}</button>
            <button type="button" disabled={busy} onClick={() => onReview(`/api/admin/posts/${item.id}/review`, { decision: "reject", banAccount: true })} className={dangerClass}><ShieldAlert className="h-4 w-4" />{t("admin.rejectAndBan")}</button>
          </div>
        </>
      )}
      {queue === "reports" && (
        <>
          <h3 className="font-bold">{item.reportedName || item.reportedId} <span className="text-white/45">· {item.reason}</span></h3>
          {item.postText && <p className="mt-2 text-sm text-white/65">{item.postText}</p>}
          {item.details && <p className="mt-1 text-sm text-white/50">{item.details}</p>}
          <PhotoGrid urls={item.photoUrls} alt={t("admin.reportPhotoAlt")} />
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" disabled={busy} onClick={() => onReview(reviewPath("review"), { decision: "confirm" })} className={approveClass}>{t("admin.confirmAndHide")}</button>
            {item.reportedId && <button type="button" disabled={busy} onClick={() => onReview(reviewPath("review"), { decision: "confirm", banAccount: true })} className={dangerClass}>{t("admin.confirmAndBan")}</button>}
            <button type="button" disabled={busy} onClick={() => onReview(reviewPath("review"), { decision: "dismiss" })} className={neutralClass}>{t("admin.dismiss")}</button>
          </div>
        </>
      )}
      {queue === "appeals" && (
        <>
          <h3 className="font-bold">{item.fullName || item.userId}</h3>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-white/60">{item.explanation}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" disabled={busy} onClick={() => onReview(reviewPath("review"), { decision: "reinstate" })} className={approveClass}>{t("admin.reinstate")}</button>
            <button type="button" disabled={busy} onClick={() => onReview(reviewPath("review"), { decision: "uphold" })} className={neutralClass}>{t("admin.uphold")}</button>
          </div>
        </>
      )}
    </article>
  );
}

function PhotoGrid({ urls, alt }: { urls?: string[]; alt: string }) {
  if (!urls?.length) return null;
  return (
    <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
      {urls.map((url) => (
        <a key={url} href={url} target="_blank" rel="noreferrer" className="group relative overflow-hidden rounded-xl bg-black/20">
          <img src={url} alt={alt} loading="lazy" className="max-h-80 min-h-32 w-full object-contain transition group-hover:scale-[1.02]" />
          <span className="absolute bottom-2 right-2 rounded-lg bg-black/65 p-1.5 text-white/70 opacity-0 transition group-hover:opacity-100">
            <ArrowUpRight className="h-3.5 w-3.5" />
          </span>
        </a>
      ))}
    </div>
  );
}

export default App;
