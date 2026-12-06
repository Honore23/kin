import React from "react";
import { Link } from "wouter";
import { ArrowRight, ArrowUpRight, Heart, ShieldCheck, Users, MessageCircle, Compass, Sparkles } from "lucide-react";
import { useTranslation } from "@workspace/i18n";

type PageKey = "home" | "discover" | "connections" | "community" | "safety" | "stories" | "about";

const photos = [
  {
    src: "https://images.unsplash.com/photo-1769566025603-2e694fb2ff68?auto=format&fit=crop&w=1400&q=85",
    alt: "A Black couple embracing on a beach in Ghana",
    credit: "Josh A. D.",
    href: "https://unsplash.com/photos/a-young-couple-embracing-on-a-beach-2oPX81pOxkg",
  },
  {
    src: "https://images.unsplash.com/photo-1644041852210-4873f99366be?auto=format&fit=crop&w=1100&q=85",
    alt: "Black couples sharing an affectionate moment in Lagos",
    credit: "Francis Odeyemi",
    href: "https://unsplash.com/photos/a-man-and-a-woman-hugging-on-the-side-of-a-road-58-TwaZMJlU",
  },
  {
    src: "https://images.unsplash.com/photo-1636814435285-0ec76608fe4c?auto=format&fit=crop&w=1100&q=85",
    alt: "A Black couple holding hands on a beach in Nigeria",
    credit: "Emmanuel Ikwuegbu",
    href: "https://unsplash.com/photos/a-man-and-a-woman-holding-hands-on-the-beach-nmxgzQJfymk",
  },
  {
    src: "https://images.unsplash.com/photo-1594425437587-e75c19ebf332?auto=format&fit=crop&w=1100&q=85",
    alt: "A Black couple sharing a kiss",
    credit: "Samuel Rodriguez",
    href: "https://unsplash.com/photos/man-in-black-shirt-kissing-woman-in-white-shirt-3jTLp4o7jDc",
  },
  {
    src: "https://images.unsplash.com/photo-1765292783311-1797d8b16826?auto=format&fit=crop&w=1100&q=85",
    alt: "A stylish Black couple holding hands in formal clothes",
    credit: "Sammy Swae",
    href: "https://unsplash.com/photos/two-people-in-suits-holding-hands--UMYUwiMRwA",
  },
];

const pageKeys: PageKey[] = ["home", "discover", "connections", "community", "safety", "stories", "about"];

function PhotoCredit({ index }: { index: number }) {
  const photo = photos[index];
  return (
    <a href={photo.href} target="_blank" rel="noreferrer" className="text-[10px] text-[#eee6d9]/75 underline underline-offset-2 hover:text-white">
      Photo: {photo.credit} / Unsplash
    </a>
  );
}

function PrimaryLink({ children, href = "https://app.kinn.ink" }: { children: React.ReactNode; href?: string }) {
  return (
    <a href={href} className="inline-flex items-center justify-center gap-2 rounded-full bg-[#bd5b3e] px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#bd5b3e]/20 transition hover:-translate-y-0.5 hover:bg-[#a94c32]">
      {children}<ArrowUpRight className="h-4 w-4" />
    </a>
  );
}

function PageExperience({ page, base }: { page: PageKey; base: string }) {
  const { t } = useTranslation();
  const icons = [Compass, Heart, MessageCircle];
  const content = [0, 1, 2].map((index) => ({
    title: t(base + ".cards." + index + ".title"),
    body: t(base + ".cards." + index + ".body"),
    Icon: icons[index],
  }));

  if (page === "home") {
    return (
      <div className="grid gap-4 md:grid-cols-3">
        {content.map(({ title, body, Icon }, index) => (
          <article key={title} className="rounded-[1.6rem] border border-[#e6ded2] bg-white/75 p-6 shadow-[0_12px_40px_rgba(47,34,22,0.04)]">
            <div className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#f7e9df] text-[#a94c32]"><Icon className="h-5 w-5" /></div>
            <h3 className="font-serif text-xl font-semibold text-[#211e19]">{title}</h3>
            <p className="mt-2 text-sm leading-6 text-[#6b6258]">{body}</p>
          </article>
        ))}
      </div>
    );
  }

  if (page === "discover") {
    return (
      <div className="grid gap-4 lg:grid-cols-[1.15fr_.85fr]">
        <article className="relative min-h-[360px] overflow-hidden rounded-[2rem] bg-[#2b2823] p-8 text-white sm:p-10">
          <img src={photos[2].src} alt={photos[2].alt} className="absolute inset-0 h-full w-full object-cover opacity-45" loading="lazy" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#211e19]/95 via-[#211e19]/65 to-transparent" />
          <div className="relative flex h-full max-w-md flex-col justify-end">
            <span className="mb-4 text-xs font-bold uppercase tracking-[.2em] text-[#e7a58d]">01 / Discover</span>
            <h3 className="font-serif text-3xl font-semibold">{content[0].title}</h3>
            <p className="mt-3 text-sm leading-7 text-white/80">{content[0].body}</p>
            <PhotoCredit index={2} />
          </div>
        </article>
        <div className="grid gap-4">
          {content.slice(1).map(({ title, body, Icon }, index) => (
            <article key={title} className="flex items-start gap-5 rounded-[1.6rem] border border-[#e6ded2] bg-white/80 p-6">
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#f7e9df] text-[#a94c32]"><Icon className="h-5 w-5" /></span>
              <div><span className="text-[10px] font-bold uppercase tracking-[.2em] text-[#a45a40]">0{index + 2}</span><h3 className="mt-1 font-serif text-xl font-semibold">{title}</h3><p className="mt-2 text-sm leading-6 text-[#6b6258]">{body}</p></div>
            </article>
          ))}
        </div>
      </div>
    );
  }

  if (page === "connections") {
    return (
      <div className="grid gap-8 lg:grid-cols-[.8fr_1.2fr]">
        <div className="relative flex flex-col justify-center rounded-[2rem] bg-[#ead9ca] p-8 sm:p-10">
          <div className="absolute bottom-10 left-10 top-10 w-px bg-[#bd5b3e]/30" />
          {content.map(({ title, body, Icon }, index) => (
            <div key={title} className="relative flex gap-5 py-5 first:pt-0 last:pb-0">
              <span className="relative z-10 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#d6b8a7] bg-[#f6f1e8] text-[#a94c32]"><Icon className="h-5 w-5" /></span>
              <div><span className="text-[10px] font-bold uppercase tracking-[.18em] text-[#9b4e36]">Step 0{index + 1}</span><h3 className="mt-1 font-serif text-xl font-semibold">{title}</h3><p className="mt-2 text-sm leading-6 text-[#6b6258]">{body}</p></div>
            </div>
          ))}
        </div>
        <div className="relative min-h-[390px] overflow-hidden rounded-[2rem] bg-[#211e19] p-7 text-white sm:p-10">
          <img src={photos[3].src} alt={photos[3].alt} className="absolute inset-0 h-full w-full object-cover opacity-35" loading="lazy" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#211e19]/95 via-[#211e19]/45 to-transparent" />
          <div className="relative flex h-full flex-col justify-between">
            <div className="flex items-center gap-2 self-start rounded-full border border-white/25 bg-black/20 px-4 py-2 text-xs font-semibold backdrop-blur"><MessageCircle className="h-4 w-4 text-[#e7a58d]" />A conversation, not a score</div>
            <div><h3 className="max-w-md font-serif text-3xl font-semibold sm:text-4xl">Make space for a real hello.</h3><p className="mt-3 max-w-md text-sm leading-6 text-white/75">A shared interest is a beginning. The people behind the profiles make the connection.</p><PhotoCredit index={3} /></div>
          </div>
        </div>
      </div>
    );
  }

  if (page === "community") {
    return (
      <div className="grid gap-4 md:grid-cols-3">
        {content.map(({ title, body }, index) => (
          <article key={title} className={`overflow-hidden rounded-[1.8rem] border border-[#e6ded2] bg-white/80 ${index === 1 ? "md:-translate-y-5" : ""}`}>
            <div className="relative h-52 overflow-hidden"><img src={photos[index === 0 ? 1 : index === 1 ? 4 : 2].src} alt={photos[index === 0 ? 1 : index === 1 ? 4 : 2].alt} className="h-full w-full object-cover" loading="lazy" /><div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" /><div className="absolute bottom-3 left-4"><PhotoCredit index={index === 0 ? 1 : index === 1 ? 4 : 2} /></div></div>
            <div className="p-6"><span className="text-[10px] font-bold uppercase tracking-[.2em] text-[#a45a40]">Community / 0{index + 1}</span><h3 className="mt-2 font-serif text-xl font-semibold">{title}</h3><p className="mt-2 text-sm leading-6 text-[#6b6258]">{body}</p></div>
          </article>
        ))}
      </div>
    );
  }

  if (page === "safety") {
    return (
      <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
        <div className="rounded-[2rem] bg-[#e8eee6] p-8 sm:p-10">
          <div className="mb-6 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-[#47765f]"><ShieldCheck className="h-7 w-7" /></div>
          <h3 className="font-serif text-3xl font-semibold">Your boundaries come first.</h3>
          <p className="mt-3 max-w-md text-sm leading-7 text-[#59665b]">No platform can remove every risk. Take your time, use the tools available and trust your judgement.</p>
        </div>
        <div className="space-y-3">
          {content.map(({ title, body }, index) => (
            <article key={title} className="flex gap-4 rounded-2xl border border-[#e0e5dc] bg-white/85 p-5">
              <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#e8eee6] text-[#47765f]"><ShieldCheck className="h-4 w-4" /></span>
              <div><span className="text-[10px] font-bold uppercase tracking-[.18em] text-[#47765f]">Safety principle 0{index + 1}</span><h3 className="mt-1 font-serif text-lg font-semibold">{title}</h3><p className="mt-1 text-sm leading-6 text-[#6b6258]">{body}</p></div>
            </article>
          ))}
        </div>
      </div>
    );
  }

  if (page === "stories") {
    return (
      <div className="grid gap-5 lg:grid-cols-[1.2fr_.8fr]">
        <article className="relative min-h-[420px] overflow-hidden rounded-[2rem] bg-[#211e19]">
          <img src={photos[2].src} alt={photos[2].alt} className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#211e19]/95 via-[#211e19]/15 to-transparent" />
          <div className="absolute bottom-0 left-0 p-8 text-white sm:p-10"><span className="text-xs font-bold uppercase tracking-[.2em] text-[#e7a58d]">The KINN journal / 01</span><h3 className="mt-3 max-w-lg font-serif text-3xl font-semibold sm:text-4xl">{content[0].title}</h3><p className="mt-3 max-w-lg text-sm leading-7 text-white/80">{content[0].body}</p><PhotoCredit index={2} /></div>
        </article>
        <div className="space-y-4">
          {content.slice(1).map(({ title, body }, index) => (
            <article key={title} className="rounded-[1.6rem] border border-[#e6ded2] bg-white/80 p-7"><span className="text-xs font-bold text-[#bd5b3e]">0{index + 2} / FIELD NOTES</span><h3 className="mt-3 font-serif text-2xl font-semibold">{title}</h3><p className="mt-2 text-sm leading-6 text-[#6b6258]">{body}</p></article>
          ))}
        </div>
      </div>
    );
  }

  if (page === "about") {
    return (
      <div className="grid gap-4 lg:grid-cols-[1.05fr_.95fr]">
        <article className="rounded-[2rem] bg-[#211e19] p-8 text-white sm:p-10">
          <span className="text-xs font-bold uppercase tracking-[.2em] text-[#e7a58d]">The KINN point of view</span>
          <h3 className="mt-6 font-serif text-4xl font-semibold leading-tight sm:text-5xl">Technology should bring people closer to real life.</h3>
          <p className="mt-6 max-w-lg text-sm leading-7 text-white/70">A platform for connection should be thoughtful about the people using it, the communities they belong to and the boundaries that make trust possible.</p>
        </article>
        <div className="grid gap-4">
          {content.map(({ title, body, Icon }, index) => (
            <article key={title} className="flex items-start gap-5 rounded-[1.6rem] border border-[#e6ded2] bg-white/80 p-6">
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#f7e9df] text-[#a94c32]"><Icon className="h-5 w-5" /></span>
              <div><span className="text-[10px] font-bold uppercase tracking-[.18em] text-[#a45a40]">Principle 0{index + 1}</span><h3 className="mt-1 font-serif text-xl font-semibold">{title}</h3><p className="mt-2 text-sm leading-6 text-[#6b6258]">{body}</p></div>
            </article>
          ))}
        </div>
      </div>
    );
  }

  return null;
}

export function PublicPage({ page }: { page: PageKey }) {
  const { t } = useTranslation();
  const base = "marketing.pages." + page;
  const isHome = page === "home";
  const photoIndex = page === "connections" ? 3 : page === "community" ? 1 : page === "safety" ? 4 : page === "stories" ? 2 : 0;

  return (
    <main className="min-h-screen bg-[#f6f1e8] text-[#211e19]">
      <section className="relative overflow-hidden px-4 pb-14 pt-28 sm:px-8 lg:px-12 lg:pb-20 lg:pt-36">
        <div className="pointer-events-none absolute -right-32 -top-32 h-[28rem] w-[28rem] rounded-full bg-[#e8d5c3]/50 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[1.02fr_.98fr]">
          <div className="max-w-2xl">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#d9c9b8] bg-white/60 px-4 py-2 text-[11px] font-bold uppercase tracking-[.19em] text-[#9b4e36]">
              <span className="h-2 w-2 rounded-full bg-[#bd5b3e]" />
              {t(base + ".eyebrow")}
            </div>
            <h1 className="font-serif text-[clamp(2.9rem,6.2vw,5.7rem)] font-semibold leading-[.99] tracking-[-.045em] text-[#211e19]">
              {t(base + ".title")}
              <span className="mt-1 block italic text-[#bd5b3e]">{t(base + ".accent")}</span>
            </h1>
            <p className="mt-7 max-w-xl text-base leading-7 text-[#6b6258] sm:text-lg sm:leading-8">{t(base + ".body")}</p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <PrimaryLink>{t(base + ".primary")}</PrimaryLink>
              <Link href={isHome ? "/discover" : "/about"} className="inline-flex items-center justify-center gap-2 rounded-full border border-[#cfc2b3] bg-white/50 px-6 py-3.5 text-sm font-semibold text-[#332d26] transition hover:border-[#bd5b3e] hover:text-[#a94c32]">
                {t(base + ".secondary")}<ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-[#766c61]">
              <span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-[#47765f]" />{t("marketing.trust.adults")}</span>
              <span className="inline-flex items-center gap-2"><Heart className="h-4 w-4 text-[#bd5b3e]" />{t("marketing.trust.intentional")}</span>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-[610px]">
            <div className="grid grid-cols-[1.1fr_.9fr] items-end gap-3 sm:gap-4">
              <figure className="relative overflow-hidden rounded-[2rem] rounded-tr-[7rem] shadow-2xl shadow-[#37271c]/15">
                <img src={photos[isHome ? 0 : photoIndex].src} alt={photos[isHome ? 0 : photoIndex].alt} className="h-[390px] w-full object-cover sm:h-[510px]" fetchPriority="high" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
                <figcaption className="absolute bottom-4 left-4"><PhotoCredit index={isHome ? 0 : photoIndex} /></figcaption>
              </figure>
              <div className="flex flex-col gap-3 pb-7">
                <figure className="relative overflow-hidden rounded-[1.7rem] rounded-tl-[4.5rem] shadow-xl shadow-[#37271c]/10">
                  <img src={photos[1].src} alt={photos[1].alt} className="h-[190px] w-full object-cover sm:h-[245px]" loading="lazy" />
                  <figcaption className="absolute bottom-3 left-3"><PhotoCredit index={1} /></figcaption>
                </figure>
                <figure className="relative overflow-hidden rounded-[1.7rem] rounded-br-[4.5rem] shadow-xl shadow-[#37271c]/10">
                  <img src={photos[2].src} alt={photos[2].alt} className="h-[155px] w-full object-cover sm:h-[205px]" loading="lazy" />
                  <figcaption className="absolute bottom-3 left-3"><PhotoCredit index={2} /></figcaption>
                </figure>
              </div>
            </div>
            <div className="absolute -bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-3 rounded-full border border-white/80 bg-white/90 px-5 py-3 shadow-xl backdrop-blur">
              <div className="flex -space-x-2">
                <span className="h-7 w-7 rounded-full border-2 border-white bg-[#d6a17f]" />
                <span className="h-7 w-7 rounded-full border-2 border-white bg-[#7e4c39]" />
                <span className="h-7 w-7 rounded-full border-2 border-white bg-[#b97858]" />
              </div>
              <span className="text-xs font-semibold text-[#4d443b]">{t("marketing.trust.realPeople")}</span>
            </div>
          </div>
        </div>
      </section>

      <section className="px-4 py-16 sm:px-8 lg:px-12 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[.2em] text-[#a45a40]">{t(base + ".sectionEyebrow")}</p>
              <h2 className="mt-3 font-serif text-3xl font-semibold leading-tight tracking-tight sm:text-5xl">{t(base + ".sectionTitle")}</h2>
            </div>
            <p className="max-w-md text-sm leading-6 text-[#6b6258]">{t(base + ".sectionBody")}</p>
          </div>
          <PageExperience page={page} base={base} />
        </div>
      </section>

      <section className="bg-[#211e19] px-4 py-16 text-[#f6f1e8] sm:px-8 lg:px-12 lg:py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-10 md:grid-cols-[.9fr_1.1fr]">
          <div>
            <div className="mb-5 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[.2em] text-[#e7a58d]"><Sparkles className="h-4 w-4" />{t(base + ".closingEyebrow")}</div>
            <h2 className="font-serif text-3xl font-semibold leading-tight sm:text-5xl">{t(base + ".closingTitle")}</h2>
          </div>
          <div className="flex flex-col items-start gap-6 md:items-end">
            <p className="max-w-xl text-sm leading-7 text-[#c8beb2] sm:text-base">{t(base + ".closingBody")}</p>
            <PrimaryLink>{t(base + ".closingCta")}</PrimaryLink>
          </div>
        </div>
      </section>
      <div className="bg-[#f6f1e8] px-4 py-3 text-center text-[10px] text-[#877c70]">
        {t("marketing.photoNote")}
      </div>
    </main>
  );
}

export function Home() { return <PublicPage page="home" />; }
export function DiscoverPage() { return <PublicPage page="discover" />; }
export function ConnectionsPage() { return <PublicPage page="connections" />; }
export function CommunityPage() { return <PublicPage page="community" />; }
export function SafetyPage() { return <PublicPage page="safety" />; }
export function StoriesPage() { return <PublicPage page="stories" />; }
export function AboutPage() { return <PublicPage page="about" />; }

export const publicPageKeys = pageKeys;
