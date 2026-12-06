import React, { useEffect, useState } from "react";
import { Link } from "wouter";
import { ArrowUpRight, Globe, Menu, X } from "lucide-react";
import { KinnLogo } from "@/components/KinnLogo";
import { changeLanguage, getCurrentLanguage, type SupportedLanguage, useTranslation } from "@workspace/i18n";

const links = [
  ["/discover", "discover"],
  ["/connections", "connections"],
  ["/community", "community"],
  ["/safety", "safety"],
  ["/stories", "stories"],
  ["/about", "about"],
] as const;

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [lang, setLang] = useState<SupportedLanguage>(getCurrentLanguage());
  const { t, i18n } = useTranslation();

  useEffect(() => {
    const sync = (language: string) => setLang(language.slice(0, 2) === "rw" ? "rw" : "en");
    i18n.on("languageChanged", sync);
    return () => { i18n.off("languageChanged", sync); };
  }, [i18n]);

  const toggleLang = async (next: SupportedLanguage) => {
    setLang(next);
    await changeLanguage(next);
    localStorage.setItem("kin_language", next);
  };

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-[#e7ded2] bg-[#f6f1e8]/90 text-[#211e19] backdrop-blur-xl">
      <div className="mx-auto flex h-[76px] max-w-[1440px] items-center justify-between px-4 sm:px-8 lg:px-12">
        <Link href="/" className="group flex items-center gap-2.5 font-serif text-2xl font-semibold tracking-tight">
          <KinnLogo size={34} />
          <span className="text-[#211e19] transition-colors group-hover:text-[#bd5b3e]">kinn</span>
        </Link>

        <nav className="hidden items-center gap-5 xl:flex">
          {links.map(([href, key]) => (
            <Link key={href} href={href} className="text-[13px] font-medium text-[#655c52] transition-colors hover:text-[#a94c32]">
              {t("marketing.nav." + key)}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <div className="flex items-center gap-1 rounded-full border border-[#d9cdbf] bg-white/60 p-1 text-[11px] font-bold">
            <Globe className="ml-1 h-3.5 w-3.5 text-[#8b7c6d]" />
            {(["en", "rw"] as const).map((value) => (
              <button key={value} type="button" onClick={() => toggleLang(value)} aria-pressed={lang === value}
                className={`rounded-full px-2.5 py-1.5 transition ${lang === value ? "bg-[#211e19] text-white" : "text-[#756b60] hover:text-[#211e19]"}`}>
                {value.toUpperCase()}
              </button>
            ))}
          </div>
          <a href="https://app.kinn.ink" className="inline-flex items-center gap-2 rounded-full bg-[#bd5b3e] px-5 py-3 text-xs font-bold text-white shadow-lg shadow-[#bd5b3e]/15 transition hover:-translate-y-0.5 hover:bg-[#a94c32]">
            {t("marketing.nav.openApp")}<ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>

        <button type="button" onClick={() => setMobileOpen((value) => !value)} className="rounded-full border border-[#d9cdbf] p-2.5 text-[#211e19] md:hidden" aria-label="Toggle navigation" aria-expanded={mobileOpen}>
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#e7ded2] bg-[#f6f1e8] px-5 pb-6 pt-4 md:hidden">
          <nav className="flex flex-col gap-1">
            {links.map(([href, key]) => (
              <Link key={href} href={href} onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-3 text-sm font-medium text-[#51483f] hover:bg-white">
                {t("marketing.nav." + key)}
              </Link>
            ))}
          </nav>
          <div className="mt-4 flex items-center justify-between border-t border-[#e7ded2] pt-4">
            <div className="flex gap-2">
              {(["en", "rw"] as const).map((value) => (
                <button key={value} type="button" onClick={() => toggleLang(value)} className={`rounded-full px-3 py-2 text-xs font-bold ${lang === value ? "bg-[#211e19] text-white" : "bg-white text-[#62584d]"}`}>
                  {value.toUpperCase()}
                </button>
              ))}
            </div>
            <a href="https://app.kinn.ink" className="inline-flex items-center gap-2 rounded-full bg-[#bd5b3e] px-4 py-3 text-xs font-bold text-white">
              {t("marketing.nav.openApp")}<ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
