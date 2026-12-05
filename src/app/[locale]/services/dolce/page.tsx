import { linkTarget } from "@/lib/externalLink";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { localizedMetadata } from "@/i18n/alternates";
import CtaCard from "@/components/ui/CtaCard";
import SectionHeading from "@/components/ui/SectionHeading";
import ContentsNav from "@/components/ContentsNav";
import {
    ShieldCheck,
    MonitorSmartphone,
    Hand,
    LayoutGrid,
    PanelBottom,
    ArrowLeftCircle,
    Menu,
    Keyboard,
    SlidersHorizontal,
    Star,
    FolderOpen,
    FileText,
    Archive,
    BookOpen,
    ArrowRight,
    Palette,
    Play,
    ListTree,
    Smartphone,
    Sparkles,
} from "lucide-react";
import ScreenshotPlaceholder from "./ScreenshotPlaceholder";
import EnvironmentList from "@/components/EnvironmentList";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: "dolce" });
    return { title: "dolce | Rhing", description: t("s001"), ...localizedMetadata(locale, "/services/dolce") };
}




type Platform = { name: string; status: "available" | "planned"; url?: string; note?: string; caption?: string };


const releasesUrl = "https://github.com/rhing-official/dolce/releases";


export default async function DolcePage() {
    const t = await getTranslations("dolce");
    const contents = [
        { href: "#platforms", label: t("s002") },
        { href: "#pillars", label: t("s003") },
        { href: "#features", label: t("s004") },
        { href: "#keys", label: t("s005") },
        { href: "#android", label: t("s006") },
        { href: "#formats", label: t("s007") },
        { href: "#future", label: t("s008") },
    ];

    const pillars = [
        {
            icon: ShieldCheck,
            title: t("s009"),
            desc: t("s010"),
        },
        {
            icon: MonitorSmartphone,
            title: t("s011"),
            desc: t("s012"),
        },
        {
            icon: Hand,
            title: t("s013"),
            desc: t("s014"),
        },
    ];

    const mobileFeatures = [
        {
            icon: PanelBottom,
            title: t("s015"),
            desc: t("s016"),
        },
        {
            icon: LayoutGrid,
            title: t("s017"),
            desc: t("s018"),
        },
        {
            icon: ArrowLeftCircle,
            title: t("s019"),
            desc: t("s020"),
        },
        {
            icon: Hand,
            title: t("s021"),
            desc: t("s022"),
        },
        {
            icon: Menu,
            title: t("s023"),
            desc: t("s024"),
        },
    ];

    const keyRows: { keys: string; desc: string }[] = [
        { keys: "T", desc: t("s025") },
        { keys: "P", desc: t("s026") },
        { keys: "F5", desc: t("s027") },
    ];

    const platforms: Platform[] = [
        { name: "Android", status: "available", url: releasesUrl, note: "dolce-android.apk" },
        { name: "Windows", status: "available", url: releasesUrl, note: "dolce-windows.zip / *.msix" },
        { name: "Linux", status: "available", url: releasesUrl, note: "dolce-linux-x86_64.AppImage" },
        { name: "macOS", status: "available", url: releasesUrl, note: "dolce-macos.zip", caption: t("s028") },
        { name: "iOS", status: "planned" },
    ];

    return (
        <div className="w-full text-on-surface pb-32">
            {/* ヒーローエリア */}
            <div className="container mx-auto px-6 pb-24 text-center">
                <h1 className="text-4xl md:text-5xl font-bold tracking-widest text-on-surface mb-4">dolce</h1>
                <p className="text-xl md:text-2xl tracking-[0.2em] mb-8 text-vermilion">{t("s029")}</p>
                <p className="text-on-surface-variant leading-relaxed mx-auto">
                    {t("s030")}
                </p>
            </div>

            {/* CTAカード + 対応プラットフォーム */}
            <div id="platforms" className="container mx-auto px-6 pb-24 max-w-5xl scroll-mt-8">
                <div className="flex flex-col lg:flex-row gap-8 items-stretch">
                    <CtaCard
                        tone="vermilion"
                        href={releasesUrl}
                        label="DOWNLOAD"
                        title={t("s031")}
                        caption="GitHub Releases"
                        layout="fill"
                        className="lg:w-2/5"
                    />

                    <div className="lg:w-3/5 bg-surface-container-lowest/50 backdrop-blur-md border border-glass-edge/80 shadow-elevation-2 rounded-lg p-8">
                        <h2 className="text-lg font-bold mb-6 tracking-widest text-on-surface">{t("s002")}</h2>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                            {platforms.map((p) => {
                                const available = p.status === "available";
                                const cardClass = available
                                    ? "bg-surface-container-lowest text-on-surface border border-outline-variant hover:bg-vermilion/10 hover:border-vermilion/30 rounded-xl p-5 text-center font-bold tracking-wide transition-colors duration-300"
                                    : "border border-outline-variant text-outline rounded-xl p-5 text-center";
                                const content = available ? (
                                    <>
                                        <p>{p.name}</p>
                                        {p.note && <p className="text-[0.7rem] font-medium tracking-wide text-on-surface-subtle mt-1 break-all">{p.note}</p>}
                                        {p.caption && <p className="text-xs font-medium tracking-widest text-on-surface-subtle mt-1">{p.caption}</p>}
                                    </>
                                ) : (
                                    <>
                                        <p className="font-bold tracking-wide mb-1">{p.name}</p>
                                        <p className="text-xs tracking-widest">{t("s032")}</p>
                                    </>
                                );

                                return p.url ? (
                                    <a key={p.name} href={p.url} {...linkTarget(p.url)} className={`${cardClass} block`}>
                                        {content}
                                    </a>
                                ) : (
                                    <div key={p.name} className={cardClass}>
                                        {content}
                                    </div>
                                );
                            })}
                        </div>
                        <div className="mt-6 text-sm text-on-surface-variant leading-relaxed space-y-3">
                            <p>{t("s033")}</p>
                            <div className="bg-surface-container-lowest rounded-m3-lg border border-outline-variant shadow-sm p-5">
                                <h3 className="font-bold text-on-surface mb-2">{t("s034")}</h3>
                                <p>
                                    {t.rich("s081", { code: (chunks) => <code className="font-mono text-on-surface">{chunks}</code> })}
                                </p>
                            </div>
                            <p>{t("s035")}</p>
                        </div>
                        <EnvironmentList
                            className="mt-8 pt-6 border-t border-outline-variant"
                            items={[
                                { os: "Windows 11" },
                                { os: "Zorin 18", detail: "Linux" },
                                { os: "Android 16" },
                            ]}
                            checkedAt="2026/9/15"
                        />
                    </div>
                </div>
            </div>

            {/* 目次 */}
            <div className="container mx-auto px-6 py-12 max-w-5xl flex justify-center">
                <ContentsNav items={contents} />
            </div>

            {/* 3支柱ブロック */}
            <section id="pillars" className="container mx-auto px-6 py-16 scroll-mt-8">
                <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
                    {pillars.map((p, i) => (
                        <div key={i} className="bg-surface-container-lowest p-8 rounded-m3-lg shadow-sm border border-outline-variant text-left">
                            <p.icon className="w-8 h-8 mb-4 text-vermilion" strokeWidth={1.5} />
                            <h3 className="text-lg font-bold mb-3">{p.title}</h3>
                            <p className="text-on-surface-variant text-sm leading-relaxed">{p.desc}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* 主要機能 */}
            <section id="features" className="container mx-auto px-6 py-20">
                <div className="max-w-5xl mx-auto flex flex-col gap-24">
                    {/* マルチタブ・本棚管理 */}
                    <div className="flex flex-col lg:flex-row gap-12 items-center">
                        <div className="w-full lg:w-1/2">
                            <SectionHeading tone="vermilion" label="BOOKSHELF" title={t("s036")} icon={LayoutGrid} mb="mb-4" />
                            <p className="text-on-surface-variant leading-relaxed">
                                {t("s037")}
                            </p>
                            <ul className="space-y-2 mt-6">
                                <li className="flex items-center gap-3 text-on-surface-variant text-sm">
                                    <FolderOpen className="w-4 h-4 text-vermilion" strokeWidth={1.5} />
                                    {t("s038")}
                                </li>
                                <li className="flex items-center gap-3 text-on-surface-variant text-sm">
                                    <LayoutGrid className="w-4 h-4 text-vermilion" strokeWidth={1.5} />
                                    {t("s039")}
                                </li>
                                <li className="flex items-center gap-3 text-on-surface-variant text-sm">
                                    <ListTree className="w-4 h-4 text-vermilion" strokeWidth={1.5} />
                                    {t("s040")}
                                </li>
                                <li className="flex items-center gap-3 text-on-surface-variant text-sm">
                                    <Keyboard className="w-4 h-4 text-vermilion" strokeWidth={1.5} />
                                    {t("s041")}
                                </li>
                            </ul>
                        </div>
                        <div className="w-full lg:w-1/2">
                            <ScreenshotPlaceholder label={t("s042")} aspect="video" />
                        </div>
                    </div>

                    {/* お気に入り・ディレクトリ管理（配置反転） */}
                    <div className="flex flex-col lg:flex-row-reverse gap-12 items-center">
                        <div className="w-full lg:w-1/2">
                            <SectionHeading tone="vermilion" label="ORGANIZE" title={t("s043")} icon={Star} mb="mb-4" />
                            <p className="text-on-surface-variant leading-relaxed mb-6">
                                {t("s044")}
                            </p>
                            <ul className="space-y-2">
                                <li className="flex items-center gap-3 text-on-surface-variant text-sm">
                                    <Star className="w-4 h-4 text-vermilion" strokeWidth={1.5} />
                                    {t("s045")}
                                </li>
                                <li className="flex items-center gap-3 text-on-surface-variant text-sm">
                                    <FolderOpen className="w-4 h-4 text-vermilion" strokeWidth={1.5} />
                                    {t("s046")}
                                </li>
                            </ul>
                        </div>
                        <div className="w-full lg:w-1/2">
                            <ScreenshotPlaceholder label={t("s047")} aspect="video" />
                        </div>
                    </div>

                    {/* ビューア */}
                    <div className="flex flex-col lg:flex-row gap-12 items-center">
                        <div className="w-full lg:w-1/2">
                            <SectionHeading tone="vermilion" label="VIEWER" title={t("s048")} icon={BookOpen} mb="mb-4" />
                            <p className="text-on-surface-variant leading-relaxed mb-6">
                                {t("s049")}
                            </p>

                            {/* タップ操作の図解 */}
                            <div className="grid grid-cols-3 border border-outline/50 rounded-xl overflow-hidden mb-6 text-center text-xs text-on-surface-subtle">
                                <div className="p-4 border-r border-outline/50">
                                    <p className="font-bold text-on-surface mb-1">{t("s050")}</p>
                                    {t("s051")}
                                </div>
                                <div className="p-4 border-r border-outline/50">
                                    <p className="font-bold text-on-surface mb-1">{t("s052")}</p>
                                    {t("s053")}
                                </div>
                                <div className="p-4">
                                    <p className="font-bold text-on-surface mb-1">{t("s054")}</p>
                                    {t("s055")}
                                </div>
                            </div>

                            <ul className="space-y-2">
                                <li className="flex items-center gap-3 text-on-surface-variant text-sm">
                                    <Keyboard className="w-4 h-4 text-vermilion" strokeWidth={1.5} />
                                    {t("s056")}
                                </li>
                                <li className="flex items-center gap-3 text-on-surface-variant text-sm">
                                    <ListTree className="w-4 h-4 text-vermilion" strokeWidth={1.5} />
                                    {t("s057")}
                                </li>
                                <li className="flex items-center gap-3 text-on-surface-variant text-sm">
                                    <Play className="w-4 h-4 text-vermilion" strokeWidth={1.5} />
                                    {t("s058")}
                                </li>
                                <li className="flex items-center gap-3 text-on-surface-variant text-sm">
                                    <ArrowRight className="w-4 h-4 text-vermilion" strokeWidth={1.5} />
                                    {t("s059")}
                                </li>
                                <li className="flex items-center gap-3 text-on-surface-variant text-sm">
                                    <SlidersHorizontal className="w-4 h-4 text-vermilion" strokeWidth={1.5} />
                                    {t("s060")}
                                </li>
                            </ul>
                        </div>
                        <div className="w-full lg:w-1/2">
                            <ScreenshotPlaceholder label={t("s061")} aspect="video" />
                        </div>
                    </div>

                    {/* 見た目 */}
                    <div className="flex flex-col lg:flex-row-reverse gap-12 items-center">
                        <div className="w-full lg:w-1/2">
                            <SectionHeading tone="vermilion" label="APPEARANCE" title={t("s062")} icon={Palette} mb="mb-4" />
                            <p className="text-on-surface-variant leading-relaxed mb-6">
                                {t("s063")}
                            </p>
                            <ul className="space-y-2">
                                <li className="flex items-center gap-3 text-on-surface-variant text-sm">
                                    <Palette className="w-4 h-4 text-vermilion" strokeWidth={1.5} />
                                    {t("s064")}
                                </li>
                            </ul>
                        </div>
                        <div className="w-full lg:w-1/2">
                            <ScreenshotPlaceholder label={t("s065")} aspect="video" />
                        </div>
                    </div>
                </div>
            </section>

            {/* キー操作 */}
            <section id="keys" className="container mx-auto px-6 py-20 max-w-3xl scroll-mt-8">
                <SectionHeading tone="vermilion" label="KEYS" title={t("s005")} icon={Keyboard} center />
                <div className="grid sm:grid-cols-3 gap-4">
                    {keyRows.map((r) => (
                        <div key={r.keys} className="bg-surface-container-lowest p-6 rounded-m3-lg shadow-sm border border-outline-variant text-left">
                            <kbd className="inline-block font-mono text-sm font-bold text-vermilion bg-vermilion/10 rounded-lg px-3 py-1 mb-3">{r.keys}</kbd>
                            <p className="text-on-surface-variant text-sm leading-relaxed">{r.desc}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* モバイル専用UI（Android） */}
            <section id="android" className="container mx-auto px-6 py-20 bg-surface-container-lowest/50 rounded-m3-xl max-w-6xl scroll-mt-8">
                <div className="text-center mb-12">
                    <SectionHeading tone="vermilion" label="ANDROID" title={t("s006")} icon={Smartphone} mb="mb-0" center />
                    <p className="text-on-surface-variant leading-relaxed mt-4">
                        {t("s066")}
                    </p>
                </div>

                {/* スクリーンショットギャラリー */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-16 max-w-4xl mx-auto">
                    <ScreenshotPlaceholder label={t("s067")} aspect="portrait" />
                    <ScreenshotPlaceholder label={t("s068")} aspect="portrait" />
                    <ScreenshotPlaceholder label={t("s069")} aspect="portrait" />
                    <ScreenshotPlaceholder label={t("s070")} aspect="portrait" />
                </div>

                {/* 機能タイルグリッド */}
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
                    {mobileFeatures.map((f, i) => (
                        <div key={i} className="bg-surface-container-lowest p-6 rounded-m3-lg shadow-sm border border-outline-variant">
                            <f.icon className="w-6 h-6 mb-3 text-vermilion" strokeWidth={1.5} />
                            <h3 className="text-base font-bold mb-2 text-on-surface">{f.title}</h3>
                            <p className="text-on-surface-variant text-sm leading-relaxed">{f.desc}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* 対応フォーマット */}
            <section id="formats" className="container mx-auto px-6 py-20 text-center scroll-mt-8">
                <SectionHeading tone="vermilion" label="FORMATS" title={t("s007")} icon={FileText} mb="mb-12" center />
                <div className="flex flex-col md:flex-row justify-center gap-8 mb-8 max-w-3xl mx-auto">
                    <div className="flex-1 bg-surface-container-lowest p-8 rounded-m3-lg shadow-sm border border-outline-variant">
                        <FileText className="w-8 h-8 mx-auto mb-4 text-vermilion" strokeWidth={1.5} />
                        <h4 className="text-xl font-bold mb-2">PDF (.pdf)</h4>
                        <p className="text-on-surface-subtle text-sm">{t("s071")}</p>
                    </div>
                    <div className="flex-1 bg-surface-container-lowest p-8 rounded-m3-lg shadow-sm border border-outline-variant">
                        <Archive className="w-8 h-8 mx-auto mb-4 text-vermilion" strokeWidth={1.5} />
                        <h4 className="text-xl font-bold mb-2">CBZ (.cbz / .zip)</h4>
                        <p className="text-on-surface-subtle text-sm">{t("s072")}</p>
                    </div>
                    <div className="flex-1 bg-surface-container-lowest p-8 rounded-m3-lg shadow-sm border border-outline-variant">
                        <BookOpen className="w-8 h-8 mx-auto mb-4 text-vermilion" strokeWidth={1.5} />
                        <h4 className="text-xl font-bold mb-2">EPUB (.epub)</h4>
                        <p className="text-on-surface-subtle text-sm">{t("s073")}</p>
                    </div>
                </div>
                <p className="text-sm text-on-surface-subtle tracking-widest italic">{t("s074")}</p>
            </section>

            {/* これからのdolce */}
            <section id="future" className="container mx-auto px-6 py-20 text-left max-w-3xl scroll-mt-8">
                <SectionHeading tone="vermilion" label="FUTURE" title={t("s008")} icon={Sparkles} mb="mb-6" />
                <div className="space-y-2 text-on-surface-variant mb-8">
                    <p>{t("s075")}</p>
                    <p>{t("s076")}</p>
                </div>
            </section>

            {/* CTA（横並び） */}
            <section className="container mx-auto px-4 pb-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-4xl mx-auto">
                    {[
                        { href: "https://github.com/rhing-official/dolce", label: "GITHUB", title: t("s077"), caption: t("s078") },
                        { href: "https://gitdiagram.com/rhing-official/dolce", label: "DIAGRAM", title: t("s079"), caption: t("s080") },
                    ].map((card) => (
                        <CtaCard tone="vermilion" key={card.href} href={card.href} label={card.label} title={card.title} caption={card.caption} />
                    ))}
                </div>
            </section>
        </div>
    );
}
