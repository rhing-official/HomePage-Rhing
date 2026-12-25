import { linkTarget } from "@/lib/externalLink";
import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { localizedMetadata } from "@/i18n/alternates";
import HeroFloatingSection from "@/components/HeroFloatingSection";
import { newsList } from "@/data/newsData";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Carousel from "@/components/ui/Carousel";
import CtaCard from "@/components/ui/CtaCard";
import TrendingStickerPacks from "@/components/TrendingStickerPacks";
import CartProvider from "@/components/CartProvider";
import { getTrendingStickerPacks } from "@/lib/stickerPacks";
import { getTrendingThemePacks } from "@/lib/trendingThemePacks";
import { pickTrendingSlots } from "@/lib/trendingSlots";
import { PackGridSkeleton } from "@/components/Skeleton";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
    const { locale } = await params;
    return localizedMetadata(locale, "");
}

// 導線カード用
const menuCards = [
    { key: "about", en: "ABOUT", href: "/about" },
    { key: "services", en: "SERVICES", href: "/services" },
    { key: "donate", en: "DONATE", href: "/donate" },
    { key: "financial", en: "FINANCIAL", href: "/financial" },
] as const;

// 「人気のぺったんと意匠」の見出し（取得中の枠と、取得後で共通）
async function TrendingHeader() {
    const t = await getTranslations("home");
    return (
        <div className="flex flex-col items-center mb-16">
            <p className="text-sm font-bold text-outline tracking-[0.2em] mb-2 uppercase">DAIDAI YOKOCHO</p>
            <h2 className="text-3xl font-bold tracking-widest text-on-surface mb-8">{t("yokocho")}</h2>

            <Button href="/daidai-yokocho" variant="glass">
                {t("seeAll")}
            </Button>
        </div>
    );
}

// 人気のぺったんと意匠の取得（Firestore）を待つ間も、ページの他の部分を先に出せるよう、
// この部分だけを非同期にして、<Suspense>で包む（ストリーミング）
async function TrendingSection() {
    // 5枠のうち、意匠に2枠。意匠が足りない間は、ぺったんで埋める
    const [trendingPetan, trendingDesigns] = await Promise.all([getTrendingStickerPacks(5), getTrendingThemePacks(2)]);
    const { petan: trendingPacks, designs } = pickTrendingSlots(trendingPetan, trendingDesigns);
    if (trendingPacks.length === 0 && designs.length === 0) return null;
    return (
        // カルーセルは、画面の横いっぱいに広げるので、見出しだけを枠の中に置く
        <section className="py-24">
            <div className="container mx-auto px-4 max-w-screen-2xl">
                <TrendingHeader />
            </div>
            <CartProvider>
                <TrendingStickerPacks packs={trendingPacks} designs={designs} />
            </CartProvider>
        </section>
    );
}

export default async function Home() {
    const t = await getTranslations("home");
    return (
        <div className="w-full">
            {/* ヒーローエリア */}
            <HeroFloatingSection />

            {/* 導線エリア*/}
            <section className="container mx-auto px-4 py-16">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-4xl mx-auto">
                    {menuCards.map((card) => (
                        <CtaCard key={card.href} href={card.href} label={card.en} title={t(`cards.${card.key}.title`)} caption={t(`cards.${card.key}.desc`)} heading="h2" compact />
                    ))}
                </div>
            </section>

            {/* daidai横丁：売れ筋のぺったんと、人気の意匠（取得中は、枠だけを先に出す） */}
            <Suspense
                fallback={
                    <section className="container mx-auto px-4 py-24 max-w-screen-2xl">
                        <TrendingHeader />
                        <PackGridSkeleton count={5} wide />
                    </section>
                }
            >
                <TrendingSection />
            </Suspense>

            <section className="py-24">
                {/* 見出しと「全てのニュース」ボタン */}
                <div className="flex flex-col items-center mb-16 px-4">
                    <p className="text-sm font-bold text-outline tracking-[0.2em] mb-2 uppercase">NEWS</p>
                    <h2 className="text-3xl font-bold tracking-widest text-on-surface mb-8">{t("news")}</h2>

                    <Button href="https://note.com/rhing_official/all" variant="glass">
                        {t("allNews")}
                    </Button>
                </div>

                {/* カルーセル（6つまで表示） */}
                <Carousel label={t("news")} gap="10" slideClassName="basis-[calc(min(100%,96rem)_+_8px)] sm:basis-[calc((min(100%,96rem)_+_8px)/2)] lg:basis-[calc((min(100%,96rem)_+_8px)/3)]">
                    {newsList.slice(0, 6).map((news) => (
                        <a
                            href={news.url}
                            key={news.id}
                            {...linkTarget(news.url)}
                            className="group flex flex-col h-full bg-surface-container-lowest/50 backdrop-blur-md border border-glass-edge/70 shadow-elevation-1 hover:shadow-elevation-3 transition-all duration-300 ease-m3-standard overflow-hidden rounded-m3-md"
                        >
                            <div className="relative w-full aspect-[16/9] overflow-hidden bg-surface-container-high/50">
                                <img
                                    src={news.image}
                                    alt={news.title}
                                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                                />
                            </div>
                            <div className="p-6 flex flex-col flex-grow space-y-4">
                                <div className="flex justify-between items-center">
                                    <time className="text-xs font-bold text-outline tracking-wider">{news.date}</time>
                                    <Badge>{news.category}</Badge>
                                </div>
                                <h2 className="text-base font-bold text-on-surface group-hover:text-primary-text transition-colors leading-snug">
                                    {news.title}
                                </h2>
                                <p className="text-sm text-on-surface-subtle leading-relaxed line-clamp-3">
                                    {news.description}
                                </p>
                            </div>
                        </a>
                    ))}
                </Carousel>
            </section>
        </div>
    );
}
