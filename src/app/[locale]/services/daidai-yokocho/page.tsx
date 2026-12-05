import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import CtaCard from "@/components/ui/CtaCard";
import { Gift, KeyRound, Palette, ArrowRight, Search, Heart, UserRound, Sparkles } from "lucide-react";
import { localizedMetadata, localizedUrl } from "@/i18n/alternates";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: "yokochoService" });
    const title = t("metaTitle");
    const description = t("metaDescription");
    const base = localizedMetadata(locale, "/services/daidai-yokocho");
    return {
        title,
        description,
        alternates: base.alternates,
        openGraph: { ...base.openGraph, title, description, url: localizedUrl(locale, "/services/daidai-yokocho"), type: "website" },
        twitter: { card: "summary", title, description },
    };
}

// 文言は、辞書（yokochoService）に有る。ここは、言語に依らない、アンカーとアイコンだけ
const contentHrefs = ["#about", "#howto", "#fee", "#github"];
const pillarIcons = [Gift, KeyRound, Palette];
const featureIcons = [Search, UserRound, Heart, Sparkles];
const stepNos = ["01", "02", "03"];
const repoLinks = [
    { href: "https://github.com/rhing-official/HomePage-Rhing", label: "GITHUB" },
    { href: "https://gitdiagram.com/rhing-official/homepage-rhing", label: "DIAGRAM" },
    { href: "https://github.com/rhing-official/DaiDai", label: "GITHUB" },
];

export default async function DaidaiYokochoServicePage() {
    const t = await getTranslations("yokochoService");
    const contents = (t.raw("contents") as string[]).map((label, i) => ({ href: contentHrefs[i], label }));
    const pillars = (t.raw("pillars") as { title: string; desc: string }[]).map((p, i) => ({ ...p, icon: pillarIcons[i] }));
    const features = (t.raw("features") as { title: string; desc: string }[]).map((f, i) => ({ ...f, icon: featureIcons[i] }));
    const steps = (t.raw("steps") as { title: string; desc: string }[]).map((st, i) => ({ ...st, no: stepNos[i] }));
    const feeRows = t.raw("feeRows") as string[][];
    const undecided = t.raw("undecided") as string[];
    const repos = t.raw("repos") as { title: string; caption: string }[];
    return (
        <div className="w-full text-on-surface pb-32">
            {/* ヒーローエリア */}
            <div className="container mx-auto px-6 pb-24 text-center">
                <h1 className="text-4xl md:text-5xl font-bold tracking-widest text-on-surface mb-4">{t("name")}</h1>
                <p className="text-xl md:text-2xl tracking-[0.2em] mb-8">{t("tagline")}</p>
                <p className="text-on-surface-variant leading-relaxed text-pretty max-w-xl mx-auto mb-16">
                    {t("lead")}
                </p>

                {/* 目次 */}
                <div className="max-w-sm mx-auto text-left">
                    <p className="text-xs tracking-[0.3em] text-outline mb-3">CONTENTS</p>
                    <div className="flex flex-col divide-y divide-outline-variant border-t border-b border-outline-variant">
                        {contents.map((c) => (
                            <a
                                key={c.href}
                                href={c.href}
                                className="group flex items-center justify-between py-4 text-on-surface-variant hover:text-on-surface transition-colors"
                            >
                                <span className="flex items-center gap-4">
                                    <span className="text-xs text-outline tracking-widest">
                                        {String(contents.indexOf(c) + 1).padStart(2, "0")}
                                    </span>
                                    {c.label}
                                </span>
                                <ArrowRight className="w-4 h-4 text-outline group-hover:translate-x-1 group-hover:text-on-surface-variant transition-transform" strokeWidth={1.5} />
                            </a>
                        ))}
                    </div>
                </div>
            </div>

            {/* 3支柱ブロック */}
            <section className="container mx-auto px-6 py-16">
                <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
                    {pillars.map((p, i) => (
                        <div key={i} className="bg-surface-container-lowest p-8 rounded-m3-lg shadow-sm border border-outline-variant text-center">
                            <p.icon className="w-8 h-8 mx-auto mb-4 text-on-surface-variant" strokeWidth={1.5} />
                            <h3 className="text-lg font-bold mb-3 text-balance">{p.title}</h3>
                            <p className="text-on-surface-variant text-sm leading-relaxed text-pretty">{p.desc}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* ぺったんとは */}
            <section id="about" className="container mx-auto px-6 py-20 max-w-5xl">
                <span className="text-xs font-bold tracking-widest text-on-surface-subtle mb-2 block text-center">ABOUT</span>
                <h2 className="text-2xl font-bold mb-6 tracking-widest text-center text-on-surface">{t("aboutTitle")}</h2>
                <p className="text-on-surface-variant leading-relaxed text-pretty max-w-2xl mx-auto mb-4 text-center">
                    {t("about1")}
                </p>
                <p className="text-on-surface-variant leading-relaxed text-pretty max-w-2xl mx-auto mb-12 text-center">
                    {t("about2")}
                </p>
                <div className="grid sm:grid-cols-2 gap-6">
                    {features.map((f, i) => (
                        <div key={i} className="bg-surface-container-lowest p-8 rounded-m3-lg shadow-sm border border-outline-variant">
                            <f.icon className="w-6 h-6 mb-4 text-on-surface-variant" strokeWidth={1.5} />
                            <h3 className="text-base font-bold mb-2 text-balance">{f.title}</h3>
                            <p className="text-on-surface-variant text-sm leading-relaxed text-pretty">{f.desc}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* 使い方 */}
            <section id="howto" className="container mx-auto px-6 py-20 max-w-4xl">
                <span className="text-xs font-bold tracking-widest text-on-surface-subtle mb-2 block text-center">HOW TO</span>
                <h2 className="text-2xl font-bold mb-12 tracking-widest text-center text-on-surface">{t("howtoTitle")}</h2>
                <div className="grid md:grid-cols-3 gap-6">
                    {steps.map((s) => (
                        <div key={s.no} className="bg-surface-container-lowest p-8 rounded-m3-lg shadow-sm border border-outline-variant text-center">
                            <p className="text-xs tracking-[0.3em] text-outline mb-3">{s.no}</p>
                            <h3 className="text-lg font-bold mb-3">{s.title}</h3>
                            <p className="text-on-surface-variant text-sm leading-relaxed text-pretty">{s.desc}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* 還元率の算出の前提 */}
            <section id="fee" className="container mx-auto px-6 py-20 max-w-4xl scroll-mt-8">
                <span className="text-xs font-bold tracking-widest text-on-surface-subtle mb-2 block text-center">REVENUE SHARE</span>
                <h2 className="text-2xl font-bold mb-6 tracking-widest text-center text-on-surface">{t("feeTitle")}</h2>
                <p className="text-on-surface-variant leading-relaxed text-pretty max-w-2xl mx-auto mb-10 text-center">
                    {t.rich("fee1", { b: (chunks) => <strong className="font-bold text-on-surface">{chunks}</strong> })}
                </p>

                <div className="bg-surface-container-lowest rounded-m3-lg shadow-sm border border-outline-variant overflow-x-auto mb-8">
                    <table className="w-full text-left text-sm">
                        <thead>
                            <tr className="border-b border-outline-variant text-outline text-xs tracking-widest">
                                <th className="p-5">{t("colItem")}</th>
                                <th className="p-5">{t("colRate")}</th>
                                <th className="p-5">{t("colNote")}</th>
                            </tr>
                        </thead>
                        <tbody className="text-on-surface-variant">
                            {feeRows.map((row) => (
                                <tr key={row[0]} className="border-b last:border-0 border-outline-variant align-top">
                                    <td className="p-5 font-bold text-on-surface whitespace-nowrap">{row[0]}</td>
                                    <td className="p-5 whitespace-nowrap">{row[1]}</td>
                                    <td className="p-5 leading-relaxed">{row[2]}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                    <div className="bg-surface-container-lowest p-8 rounded-m3-lg shadow-sm border border-outline-variant">
                        <h3 className="text-base font-bold mb-3 text-on-surface">{t("appTitle")}</h3>
                        <p className="text-on-surface-variant text-sm leading-relaxed text-pretty">
                            {t("appBody")}
                        </p>
                    </div>
                    <div className="bg-surface-container-lowest p-8 rounded-m3-lg shadow-sm border border-outline-variant">
                        <h3 className="text-base font-bold mb-3 text-on-surface">{t("undecidedTitle")}</h3>
                        <ul className="space-y-2 text-on-surface-variant text-sm leading-relaxed">
                            {undecided.map((item) => (
                                <li key={item} className="flex items-start gap-3">
                                    <span className="w-1.5 h-1.5 bg-outline rounded-full shrink-0 mt-2" />
                                    {item}
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
                <p className="text-xs text-outline leading-relaxed mt-6 text-center">
                    {t("feeNote")}
                </p>
            </section>

            {/* ストアへ */}
            <section className="container mx-auto px-6 pb-8 max-w-3xl">
                <div className="flex justify-center">
                    <CtaCard href="/daidai-yokocho" label="STORE" title={t("storeTitle")} caption={t("storeCaption")} />
                </div>
            </section>

            {/* リポジトリ */}
            <section id="github" className="container mx-auto px-6 pt-16 pb-8 max-w-5xl scroll-mt-8">
                <span className="text-xs font-bold tracking-widest text-on-surface-subtle mb-2 block text-center">REPOSITORY</span>
                <h2 className="text-2xl font-bold mb-4 tracking-widest text-center text-on-surface">{t("repoTitle")}</h2>
                <p className="text-on-surface-variant leading-relaxed text-center max-w-xl mx-auto mb-10">
                    {t("repoBody")}
                </p>
                <div className="flex flex-wrap justify-center gap-4">
                    {repoLinks.map((link, i) => ({ ...link, ...repos[i] })).map((card) => (
                        <CtaCard key={card.href} href={card.href} label={card.label} title={card.title} caption={card.caption} />
                    ))}
                </div>
            </section>
        </div>
    );
}
