import { Link } from "wouter";
import { ArrowUpRight, ShieldCheck } from "lucide-react";
import { KinnLogo } from "@/components/KinnLogo";
import { useTranslation } from "@workspace/i18n";

const links = [
  ["/discover", "discover"],
  ["/connections", "connections"],
  ["/community", "community"],
  ["/safety", "safety"],
  ["/stories", "stories"],
  ["/about", "about"],
] as const;

export function Footer() {
  const { t } = useTranslation();
  return (
    <footer className="bg-[#211e19] px-4 pb-8 pt-16 text-[#f6f1e8] sm:px-8 lg:px-12">
      <div className="mx-auto grid max-w-7xl gap-12 md:grid-cols-[1.4fr_.8fr_.8fr]">
        <div>
          <Link href="/" className="inline-flex items-center gap-3 font-serif text-3xl font-semibold">
            <KinnLogo size={38} /><span>kinn</span>
          </Link>
          <p className="mt-5 max-w-sm text-sm leading-7 text-[#c8beb2]">{t("marketing.pages.about.body")}</p>
          <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-white/15 px-3 py-2 text-xs text-[#e2d6c9]">
            <ShieldCheck className="h-4 w-4 text-[#d98b6f]" />{t("marketing.trust.adults")}
          </div>
        </div>
        <div>
          <h2 className="text-xs font-bold uppercase tracking-[.18em] text-[#e7a58d]">{t("marketing.nav.discover")}</h2>
          <ul className="mt-5 space-y-3">
            {links.map(([href, key]) => (
              <li key={href}><Link href={href} className="text-sm text-[#c8beb2] transition hover:text-white">{t("marketing.nav." + key)}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="text-xs font-bold uppercase tracking-[.18em] text-[#e7a58d]">{t("marketing.nav.download")}</h2>
          <ul className="mt-5 space-y-3 text-sm text-[#c8beb2]">
            <li><Link href="/download" className="transition hover:text-white">{t("marketing.nav.download")}</Link></li>
            <li><Link href="/terms" className="transition hover:text-white">Terms & privacy</Link></li>
            <li><a href="mailto:tuyishimirehonore3@gmail.com" className="transition hover:text-white">Contact support</a></li>
            <li><a href="https://app.kinn.ink" className="inline-flex items-center gap-2 font-semibold text-[#e7a58d] hover:text-white">{t("marketing.nav.openApp")}<ArrowUpRight className="h-3.5 w-3.5" /></a></li>
          </ul>
        </div>
      </div>
      <div className="mx-auto mt-14 flex max-w-7xl flex-col gap-3 border-t border-white/15 pt-6 text-[11px] text-[#a99d90] sm:flex-row sm:items-center sm:justify-between">
        <p>© 2026 KINN. All rights reserved.</p>
        <p>{t("marketing.trust.intentional")} · {t("marketing.trust.adults")}</p>
      </div>
    </footer>
  );
}
