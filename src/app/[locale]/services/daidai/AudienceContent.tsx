"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
    ShieldCheck,
    Ban,
    Users,
    MessageCircle,
    Layers,
    QrCode,
    StickyNote,
    Bell,
    KeyRound,
    Lock,
    Network,
    ArrowRight,
    ChevronDown,
    Mic,
    ScreenShare,
    Cpu,
    Hourglass,
    Route,
    GitBranch,
    Palette,
    Smartphone,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import ScreenshotPlaceholder from "./ScreenshotPlaceholder";
import { screenshots } from "./screenshots";
import CtaCard from "@/components/ui/CtaCard";
import SectionHeading from "@/components/ui/SectionHeading";
import ContentsNav, { type ContentsItem } from "@/components/ContentsNav";
import { useAudience, AudienceToggle } from "./AudienceContext";
import {
    DataSection,
    HonestSection,
    LifecycleSection,
    CompareSection,
    CreatorsSection,
    FaqSection,
    GlossarySection,
} from "./TrustSections";

type TFn = ReturnType<typeof useTranslations>;

const generalContents = (t: TFn): ContentsItem[] => [
    { href: "#pillars(t)", label: t("s001") },
    { href: "#data", label: t("s002") },
    { href: "#honest", label: t("s003") },
    { href: "#features", label: t("s004") },
    { href: "#screenshots", label: t("s005") },
    { href: "#more", label: t("s006") },
    { href: "#plan", label: t("s007") },
    { href: "#creators", label: t("s008") },
    { href: "#lifecycle", label: t("s009") },
    { href: "#compare", label: t("s010") },
    { href: "#faq", label: t("s011") },
    { href: "#glossary", label: t("s012") },
    { href: "#future", label: t("s013") },
];

const geekContents = (t: TFn): ContentsItem[] => [
    { href: "#stack", label: t("s014") },
    { href: "#security", label: t("s015") },
    { href: "#data", label: t("s002") },
    { href: "#honest", label: t("s003") },
    { href: "#lifecycle", label: t("s009") },
    { href: "#architecture", label: t("s016") },
    { href: "#compare", label: t("s010") },
    { href: "#roadmap(t)", label: t("s017") },
    { href: "#pending", label: t("s013") },
    { href: "#creators", label: t("s008") },
    { href: "#faq", label: t("s011") },
    { href: "#glossary", label: t("s012") },
    { href: "#github", label: t("s018") },
];

export function AudienceHeader() {
    const t = useTranslations("audience");
    const { audience } = useAudience();
    const items = audience === "general" ? generalContents(t) : geekContents(t);

    return (
        <div className="flex flex-col md:flex-row gap-8 md:items-start mb-20">
            <div className="shrink-0">
                <AudienceToggle />
            </div>
            <AnimatePresence mode="wait">
                <motion.div
                    key={audience}
                    className="w-full max-w-md"
                    initial={{ opacity: 0, filter: "blur(12px)" }}
                    animate={{ opacity: 1, filter: "blur(0px)" }}
                    exit={{ opacity: 0, filter: "blur(12px)" }}
                    transition={{ duration: 0.4, ease: "easeInOut" }}
                >
                    <ContentsNav items={items} />
                </motion.div>
            </AnimatePresence>
        </div>
    );
}

const pillars = (t: TFn): { icon: typeof ShieldCheck; title: string; desc: React.ReactNode }[] => [
    {
        icon: ShieldCheck,
        title: t("s019"),
        desc: (
            <>
                {t("s020")}
                <a href="#data" className="underline underline-offset-2 hover:text-on-surface">{t("s021")}</a>
            </>
        ),
    },
    {
        icon: Ban,
        title: t("s022"),
        desc: t("s023"),
    },
    {
        icon: KeyRound,
        title: t("s024"),
        desc: t("s025"),
    },
];

// 状態の識別子。表示の文言は、辞書（audience.status_*）に有る
type FeatureStatus = "soon" | "future" | "considering";

const featureRoadmapBadge: Record<FeatureStatus, string> = {
    soon: "text-tertiary bg-tertiary/10",
    future: "text-on-surface-subtle bg-surface-container-high",
    considering: "text-outline border border-outline/50",
};

// general: 一般向けでは、外部サービスの名前を出さない言い方にする
const featureRoadmap = (t: TFn): { name: string; general?: string; status: FeatureStatus }[] => [
    { name: t("s026"), status: "soon" },
    { name: t("s027"), general: t("s028"), status: "soon" },
    { name: t("s029"), status: "soon" },
  {
    name: t("s030"), status: "soon" },
    { name: t("s031"), status: "soon" },
    { name: t("s032"), status: "soon" },
    { name: t("s033"), status: "soon" },
    { name: t("s034"), status: "soon" },
    { name: t("s035"), status: "soon" },
    { name: t("s036"), status: "future" },
    { name: t("s037"), status: "future" },
    { name: t("s038"), status: "future" },
    { name: t("s039"), status: "future" },
    { name: t("s040"), status: "future" },
    { name: t("s041"), status: "future" },
    { name: t("s042"), status: "future" },
    { name: t("s043"), status: "future" },
    { name: t("s044"), status: "future" },
    { name: t("s045"), general: t("s046"), status: "future" },
    { name: t("s047"), status: "future" },
    { name: t("s048"), status: "future" },
    { name: t("s049"), status: "future" },
    { name: t("s050"), status: "future" },
    { name: t("s051"), status: "future" },
    { name: t("s052"), status: "considering" },
    { name: t("s053"), status: "considering" },
    { name: t("s054"), status: "considering" },
];

const notPlannedFeatures = (t: TFn) => [
    t("s055"),
    t("s056"),
    t("s057"),
    t("s058"),
    t("s059"),
    t("s060"),
    t("s061"),
    t("s062"),
];

function RoadmapRow({ status, items, muted = false }: { status: FeatureStatus | "notPlanned"; items: string[]; muted?: boolean }) {
    const t = useTranslations("audience");
    const badge = status === "notPlanned" ? "text-outline border border-outline/50" : featureRoadmapBadge[status];
    return (
        <div className={`bg-surface-container-lowest shadow-sm border border-outline-variant rounded-m3-lg p-6 md:p-8 flex flex-col md:flex-row gap-4 md:gap-10`}>
            <div className="md:w-40 shrink-0">
                <span className={`inline-block text-xs font-bold tracking-wide rounded-full px-3 py-1 ${badge}`}>{t(`status_${status}`)}</span>
            </div>
            <ul className="flex-1 grid sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-3">
                {items.map((f) => (
                    <li key={f} className={"flex items-start gap-3 text-sm leading-relaxed text-on-surface-variant"}>
                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 mt-2 ${muted ? "bg-on-surface" : "bg-tertiary"}`} />
                        {f}
                    </li>
                ))}
            </ul>
        </div>
    );
}

function FeatureRoadmapSection({ id }: { id: string }) {
    const t = useTranslations("audience");
    const [open, setOpen] = useState(false);
    const { audience } = useAudience();
    const label = (f: { name: string; general?: string }) => (audience === "general" ? f.general ?? f.name : f.name);
    const itemsOf = (status: FeatureStatus) => featureRoadmap(t).filter((f) => f.status === status).map((f) => label(f));
    return (
        <div id={id} className="scroll-mt-8">
            <SectionHeading label="UNIMPLEMENTED FEATURES" title={t("s013")} icon={Hourglass} mb="mb-8" />
            <div className="flex flex-col gap-6">
                <RoadmapRow status="soon" items={itemsOf("soon")} />

                {/* 時期の目処がある予定は、近日実装予定とは分けて扱う */}
                <div className="bg-surface-container-lowest rounded-m3-lg shadow-sm border border-outline-variant p-6 md:p-8 flex flex-col md:flex-row gap-4 md:gap-10">
                    <div className="md:w-40 shrink-0">
                        <span className="inline-block text-xs font-bold tracking-wide rounded-full px-3 py-1 text-on-surface-variant bg-surface-container-high">
                            {t("s063")}
                        </span>
                    </div>
                    <div className="flex-1 flex items-start gap-3 text-sm text-on-surface-variant leading-relaxed">
                        <span className="w-1.5 h-1.5 bg-tertiary rounded-full shrink-0 mt-2" />
                        <p>
                            {audience === "general" ? t("e2eGeneral") : t("e2eGeek")}
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={() => setOpen((v) => !v)}
                    aria-expanded={open}
                    aria-controls={`${id}-more`}
                    className="self-start inline-flex items-center gap-2 text-sm font-bold text-on-surface-variant border border-outline/50 rounded-full px-5 py-2 hover:bg-surface-container-lowest transition-colors"
                >
                    {open ? t("moreClose") : t("moreOpen")}
                    <ChevronDown className={`w-4 h-4 transition-transform ${open ? "rotate-180" : ""}`} strokeWidth={1.5} />
                </button>
                <AnimatePresence initial={false}>
                    {open && (
                        <motion.div
                            id={`${id}-more`}
                            key="more"
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.3, ease: "easeInOut" }}
                            className="overflow-hidden"
                        >
                            <div className="flex flex-col gap-6">
                                <RoadmapRow status="future" items={itemsOf("future")} />
                                <RoadmapRow status="considering" items={itemsOf("considering")} />
                                <RoadmapRow status="notPlanned" items={notPlannedFeatures(t)} muted />
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
}

const moreFeatures = (t: TFn) => [
    { icon: Users, title: t("s064"), desc: t("s065") },
    { icon: Layers, title: t("s066"), desc: t("s067") },
    { icon: QrCode, title: t("s068"), desc: t("s069") },
    { icon: StickyNote, title: t("s070"), desc: t("s071") },
    { icon: Bell, title: t("s072"), desc: t("s073") },
    { icon: KeyRound, title: t("s024"), desc: t("s074") },
    { icon: Mic, title: t("s075"), desc: t("s076") },
    { icon: ScreenShare, title: t("s077"), desc: t("s078") },
];

function GeneralContent() {
    const t = useTranslations("audience");
    return (
        <div className="max-w-5xl mx-auto">
            {/* 3支柱ブロック */}
            <div id="pillars(t)" className="grid md:grid-cols-3 gap-8 mb-24 scroll-mt-8">
                {pillars(t).map((p, i) => (
                    <div key={i} className="bg-surface-container-lowest p-8 rounded-m3-lg shadow-sm border border-outline-variant text-left">
                        <p.icon className="w-8 h-8 mb-4 text-tertiary" strokeWidth={1.5} />
                        <h3 className="text-lg font-bold mb-3 text-balance">{p.title}</h3>
                        <p className="text-on-surface-variant text-sm leading-relaxed text-pretty">{p.desc}</p>
                    </div>
                ))}
            </div>

            <div className="flex flex-col gap-24 mb-24">
                <DataSection />
                <HonestSection />
            </div>

            <div id="features" className="flex flex-col gap-24 mb-24 scroll-mt-8">
                {/* 一対・広場 */}
                <div className="flex flex-col lg:flex-row gap-12 items-center">
                    <div className="w-full lg:w-1/2">
                        <SectionHeading label="TALK" title={t("s079")} icon={MessageCircle} mb="mb-4" />
                        <p className="text-on-surface-variant leading-relaxed text-pretty mb-6">
                            {t("s080")}
                        </p>
                        <ul className="space-y-2">
                            <li className="flex items-center gap-3 text-on-surface-variant text-sm">
                                <MessageCircle className="w-4 h-4 text-on-surface-subtle" strokeWidth={1.5} />
                                {t("s081")}
                            </li>
                            <li className="flex items-center gap-3 text-on-surface-variant text-sm">
                                <Users className="w-4 h-4 text-on-surface-subtle" strokeWidth={1.5} />
                                {t("s082")}
                            </li>
                        </ul>
                    </div>
                    <div className="w-full lg:w-1/2">
                        <ScreenshotPlaceholder label={t("s083")} aspect="video" {...screenshots.home} />
                    </div>
                </div>

                {/* ぺったん自動提案（配置反転） */}
                <div className="flex flex-col lg:flex-row-reverse gap-12 items-center">
                    <div className="w-full lg:w-1/2">
                        <SectionHeading label="STICKERS" title={t("s084")} icon={StickyNote} mb="mb-4" />
                        <p className="text-on-surface-variant leading-relaxed text-pretty">
                            {t("s085")}
                        </p>
                    </div>
                    <div className="w-full lg:w-1/2">
                        <ScreenshotPlaceholder label={t("s086")} aspect="photo" {...screenshots.suggest} className="max-w-[451px] mx-auto" />
                    </div>
                </div>

                {/* 音声・ビデオ通話 */}
                <div className="flex flex-col lg:flex-row gap-12 items-center">
                    <div className="w-full lg:w-1/2">
                        <SectionHeading label="CALL" title={t("s087")} icon={Mic} mb="mb-4" />
                        <p className="text-on-surface-variant leading-relaxed text-pretty">
                            {t("s088")}
                        </p>
                    </div>
                    <div className="w-full lg:w-1/2">
                        <ScreenshotPlaceholder label={t("s089")} aspect="video" {...screenshots.call} />
                    </div>
                </div>

                {/* 見た目切り替え（配置反転） */}
                <div className="flex flex-col lg:flex-row-reverse gap-12 items-center">
                    <div className="w-full lg:w-1/2">
                        <SectionHeading label="APPEARANCE" title={t("s090")} icon={Palette} mb="mb-4" />
                        <p className="text-on-surface-variant leading-relaxed text-pretty">
                            {t("s091")}
                        </p>
                    </div>
                    <div className="w-full lg:w-1/2">
                        <ScreenshotPlaceholder label={t("s092")} aspect="video" {...screenshots.style} />
                    </div>
                </div>
            </div>

            {/* スクリーンショットギャラリー */}
            <div id="screenshots" className="bg-surface-container-lowest/50 rounded-m3-xl p-8 md:p-12 mb-24 scroll-mt-8">
                <div className="text-center mb-12">
                    <SectionHeading label="SCREENSHOTS" title={t("s005")} icon={Smartphone} mb="mb-0" center />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 max-w-5xl mx-auto">
                    <ScreenshotPlaceholder label={t("s093")} aspect="phone" {...screenshots.mobileTalks} />
                    <ScreenshotPlaceholder label={t("s094")} aspect="phone" {...screenshots.mobileChat} />
                    <ScreenshotPlaceholder label={t("s095")} aspect="phone" {...screenshots.mobileKura} />
                    <ScreenshotPlaceholder label={t("s096")} aspect="phone" {...screenshots.mobileEnmusubi} />
                    <ScreenshotPlaceholder label={t("s097")} aspect="phone" {...screenshots.login} />
                </div>
            </div>

            {/* その他の機能タイル */}
            <div id="more" className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-24 scroll-mt-8">
                {moreFeatures(t).map((f, i) => (
                    <div key={i} className="bg-surface-container-lowest p-6 rounded-m3-lg shadow-sm border border-outline-variant">
                        <f.icon className="w-6 h-6 mb-3 text-tertiary" strokeWidth={1.5} />
                        <h3 className="text-base font-bold mb-2 text-on-surface text-balance">{f.title}</h3>
                        <p className="text-on-surface-variant text-sm leading-relaxed text-pretty">{f.desc}</p>
                    </div>
                ))}
            </div>

            {/* 極みプラン */}
            <div id="plan" className="bg-surface-container-lowest rounded-m3-lg shadow-sm border border-outline-variant p-8 md:p-12 text-center max-w-2xl mx-auto mb-24 scroll-mt-8">
                <span className="inline-block text-xs font-bold tracking-widest text-tertiary bg-tertiary/10 rounded-full px-4 py-1 mb-4">
                    {t("s098")}
                </span>
                <h3 className="text-2xl font-bold text-on-surface mb-2">{t("s099")}</h3>
                <p className="text-on-surface-subtle text-sm mb-6">{t("s100")}</p>
                <ul className="space-y-2 text-left w-fit max-w-full mx-auto mb-6">
                    {[t("s101"), t("s102"), t("s103"), t("s104")].map((feature) => (
                        <li key={feature} className="flex items-center gap-3 text-on-surface-variant text-sm">
                            <span className="w-1.5 h-1.5 bg-tertiary rounded-full shrink-0" />
                            {feature}
                        </li>
                    ))}
                </ul>
                <a
                    href="https://daidai.rhing.jp"
                    className="inline-flex items-center justify-center gap-2 bg-tertiary text-white px-8 py-3 rounded-full font-bold tracking-wider hover:bg-tertiary/90 hover:shadow-elevation-2 transition-all mb-4"
                >
                    {t("s105")}
                    <ArrowRight className="w-5 h-5" />
                </a>
                <p className="text-xs text-outline tracking-wide leading-relaxed">
                    {t("s106")}
                </p>
            </div>

            <div className="mb-24">
                <CreatorsSection />
            </div>

            <div className="flex flex-col gap-24 mb-24">
                <LifecycleSection />
                <CompareSection />
                <FaqSection />
                <GlossarySection />
            </div>

            <FeatureRoadmapSection id="future" />
        </div>
    );
}

const techStack = (t: TFn): [string, string][] => [
    [t("s107"), t("s108")],
    [t("s109"), "Riverpod"],
    [t("s110"), "Firebase（Firestore / Storage / Functions / FCM / Auth）"],
    [t("s111"), t("s112")],
    [t("s113"), t("s114")],
    [t("s115"), t("s116")],
    [t("s117"), "go_router"],
    [t("s118"), t("s119")],
];

const roadmap = (t: TFn): [string, string, string][] => [
    [t("s120"), t("s121"), t("s122")],
    [t("s123"), t("s124"), t("s125")],
    [t("s126"), t("s127"), t("s128")],
    [t("s129"), t("s130"), t("s131")],
];

function GeekContent() {
    const t = useTranslations("audience");
    return (
        <div className="max-w-5xl mx-auto">
            <div className="flex flex-col gap-20">
                {/* 技術スタック */}
                <div id="stack" className="scroll-mt-8">
                    <SectionHeading label="TECH STACK" title={t("s014")} icon={Cpu} mb="mb-8" />
                    <div className="overflow-x-auto bg-surface-container-lowest rounded-m3-lg shadow-sm border border-outline-variant">
                        <table className="w-full text-left">
                            <tbody className="text-on-surface-variant">
                                {techStack(t).map((row, i) => (
                                    <tr key={i} className="border-b last:border-0 border-outline-variant">
                                        <td className="p-5 font-bold text-on-surface whitespace-nowrap align-top w-40">{row[0]}</td>
                                        <td className="p-5 text-sm leading-relaxed">{row[1]}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* プライバシー・セキュリティ設計 */}
                <div id="security" className="scroll-mt-8">
                    <SectionHeading label="PRIVACY & SECURITY" title={t("s132")} icon={Lock} mb="mb-8" />
                    <ul className="space-y-4 text-on-surface-variant leading-relaxed text-sm">
                        <li>
                            {t("s133")}
                        </li>
                        <li>
                            {t("s134")}
                        </li>
                        <li>
                            {t("s135")}
                        </li>
                        <li>
                            {t("s136")}
                        </li>
                    </ul>
                </div>

                <DataSection geek />
                <HonestSection geek />
                <LifecycleSection />

                {/* アーキテクチャ */}
                <div id="architecture" className="scroll-mt-8">
                    <SectionHeading label="ARCHITECTURE" title={t("s016")} icon={Network} mb="mb-8" />
                    <ul className="space-y-4 text-on-surface-variant leading-relaxed text-sm">
                        <li>
                            {t("s137")}
                        </li>
                        <li>
                            {t("s138")}
                        </li>
                        <li>
                            {t("s139")}
                        </li>
                    </ul>
                </div>

                <CompareSection geek />

                {/* 実装ロードマップ */}
                <div id="roadmap(t)" className="scroll-mt-8">
                    <SectionHeading label="ROADMAP" title={t("s017")} icon={Route} mb="mb-8" />
                    <div className="overflow-x-auto bg-surface-container-lowest rounded-m3-lg shadow-sm border border-outline-variant mb-6">
                        <table className="w-full text-left">
                            <thead>
                                <tr className="border-b border-outline-variant text-outline text-xs uppercase tracking-widest">
                                    <th className="p-5">{t("s140")}</th>
                                    <th className="p-5">{t("s141")}</th>
                                    <th className="p-5">{t("s142")}</th>
                                </tr>
                            </thead>
                            <tbody className="text-on-surface-variant text-sm">
                                {roadmap(t).map((row, i) => (
                                    <tr key={i} className="border-b last:border-0 border-outline-variant align-top">
                                        <td className="p-5 font-bold text-on-surface whitespace-nowrap">{row[0]}</td>
                                        <td className="p-5 leading-relaxed">{row[1]}</td>
                                        <td className="p-5 leading-relaxed">{row[2]}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <p className="text-xs text-outline leading-relaxed">
                        {t("s143")}
                    </p>
                </div>

                <FeatureRoadmapSection id="pending" />

                <CreatorsSection />
                <FaqSection geek />
                <GlossarySection />

                {/* リポジトリ */}
                <div id="github" className="scroll-mt-8">
                    <SectionHeading label="REPOSITORY" title={t("s018")} icon={GitBranch} mb="mb-8" />
                    <div className="flex flex-wrap justify-center gap-4">
                        {[
                            { href: "https://github.com/rhing-official/DaiDai", label: "GITHUB", title: t("s144"), caption: t("s145") },
                            { href: "https://gitdiagram.com/rhing-official/daidai", label: "DIAGRAM", title: t("s146"), caption: t("s147") },
                        ].map((card) => (
                            <CtaCard tone="orange" key={card.href} href={card.href} label={card.label} title={card.title} caption={card.caption} />
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function AudienceContent() {
    const { audience } = useAudience();
    return (
        <AnimatePresence mode="wait">
            <motion.div
                key={audience}
                initial={{ opacity: 0, filter: "blur(12px)" }}
                animate={{ opacity: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, filter: "blur(12px)" }}
                transition={{ duration: 0.4, ease: "easeInOut" }}
            >
                {audience === "general" ? <GeneralContent /> : <GeekContent />}
            </motion.div>
        </AnimatePresence>
    );
}
