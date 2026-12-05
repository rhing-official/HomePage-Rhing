import { linkTarget } from "@/lib/externalLink";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import SectionHeading from "@/components/ui/SectionHeading";
import { Check, Minus, ChevronDown, ArrowRight, Database, TriangleAlert, Workflow, Scale, CircleHelp, BookOpen, StickyNote } from "lucide-react";

type TFn = ReturnType<typeof useTranslations>;

/**
 * DaiDaiページの「信頼」のためのセクション群。
 * 一般向け・ギーク向けの両方から使う（`AudienceContent.tsx`）。
 * 言えること・言えないことを、具体的に、誇張なく書く。未実装の機能は実装済みのように書かない。
 */

/* ------------------------------------------------------------------ */
/* 取得する情報と、取得しない情報                                              */
/* ------------------------------------------------------------------ */

const notHeld = (t: TFn) => [
    t("s001"),
    t("s002"),
    t("s003"),
    t("s004"),
    t("s005"),
];

type Held = { name: string; note: string };

// 一般向けは、専門用語や外部サービスの名前（Firebase・Firestore・Stripe・FCMなど）を出さない書き方にする
const heldGeneral = (t: TFn): Held[] => [
    { name: "Rhing Seed", note: t("s006") },
    { name: t("s007"), note: t("s008") },
    {
        name: t("s009"),
        note: t("s010"),
    },
    { name: t("s011"), note: t("s012") },
    { name: t("s013"), note: t("s014") },
    { name: t("s015"), note: t("s016") },
    { name: t("s017"), note: t("s018") },
    { name: t("s019"), note: t("s020") },
    { name: t("s021"), note: t("s022") },
];

const heldGeek = (t: TFn): Held[] => [
    { name: "Rhing Seed", note: t("s006") },
    { name: t("s023"), note: t("s024") },
    {
        name: t("s009"),
        note: t("s025"),
    },
    { name: t("s026"), note: t("s027") },
    { name: t("s013"), note: t("s014") },
    { name: t("s015"), note: t("s028") },
    { name: t("s017"), note: t("s018") },
    { name: t("s019"), note: t("s029") },
    { name: t("s021"), note: t("s030") },
];

export function DataSection({ id = "data", geek = false }: { id?: string; geek?: boolean }) {
    const t = useTranslations("trust");
    const held = geek ? heldGeek(t) : heldGeneral(t);
    return (
        <div id={id} className="scroll-mt-8">
            <SectionHeading label="WHAT WE HOLD" title={t("s031")} icon={Database} />
            <p className="text-on-surface-variant text-sm leading-relaxed mb-8">
                {t("emailLead", { store: geek ? t("s032") : t("s033") })}
            </p>
            <div className="flex flex-col gap-6">
                <div className="bg-surface-container-lowest rounded-m3-lg shadow-sm border border-outline-variant p-6 md:p-8">
                    <h3 className="text-base font-bold text-on-surface mb-4">{t("s034")}</h3>
                    <ul className="space-y-3">
                        {notHeld(t).map((t) => (
                            <li key={t} className="flex items-start gap-3 text-sm text-on-surface-variant leading-relaxed">
                                <Minus className="w-4 h-4 text-outline shrink-0 mt-0.5" strokeWidth={1.5} />
                                {t}
                            </li>
                        ))}
                    </ul>
                </div>
                <div className="bg-surface-container-lowest rounded-m3-lg shadow-sm border border-outline-variant p-6 md:p-8">
                    <h3 className="text-base font-bold text-on-surface mb-4">{t("s035")}</h3>
                    <ul className="space-y-4">
                        {held.map((h) => (
                            <li key={h.name} className="flex items-start gap-3">
                                <Check className="w-4 h-4 text-tertiary shrink-0 mt-1" strokeWidth={1.5} />
                                <p className="text-sm text-on-surface-variant leading-relaxed">
                                    <span className="font-bold text-on-surface">{h.name}</span>
                                                                        <br />
                                    {h.note}
                                </p>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
            <p className="text-xs text-outline leading-relaxed mt-4">
                {t("s036")}
                <Link href="/legal/privacy" className="underline hover:text-on-surface-variant">{t("s037")}</Link>
                {t("s038")}
            </p>
        </div>
    );
}

/* ------------------------------------------------------------------ */
/* 正直に書くこと                                                        */
/* ------------------------------------------------------------------ */

export function HonestSection({ id = "honest", geek = false }: { id?: string; geek?: boolean }) {
    const t = useTranslations("trust");
    const items: { title: string; body: React.ReactNode }[] = [
        {
            title: t("s039"),
            body: (
                <>
                    {t("s040")}
                </>
            ),
        },
        {
            title: t("s041"),
            body: (
                <>
                    {t("s042")}
                    {geek && (
                        <>
                            {" "}
                            {t.rich("firestoreRules", { c: (chunks) => <code className="text-xs bg-surface-container-high rounded px-1">{chunks}</code> })}
                        </>
                    )}
                </>
            ),
        },
        {
            title: geek ? t("s043") : t("s044"),
            body: <>{t("laterServer")}</>,
        },
        {
            title: t("s045"),
            body: (
                <>
                    {t("s046")}
                </>
            ),
        },
    ];

    return (
        <div id={id} className="scroll-mt-8">
            <SectionHeading label="HONESTY" title={t("s047")} icon={TriangleAlert} />
            <div className="flex flex-col gap-4">
                {items.map((it) => (
                    <div key={it.title} className="bg-surface-container-lowest rounded-m3-lg shadow-sm border border-outline-variant p-6 md:p-8">
                        <h3 className="text-base font-bold text-on-surface mb-3 text-balance">{it.title}</h3>
                        <p className="text-on-surface-variant text-sm leading-relaxed text-pretty">{it.body}</p>
                    </div>
                ))}
            </div>
        </div>
    );
}

/* ------------------------------------------------------------------ */
/* データの扱いの流れ（電気通信事業の届出を含む）                          */
/* ------------------------------------------------------------------ */

const lifecycle = (t: TFn): { title: string; body: string }[] => [
    {
        title: t("s048"),
        body: t("s049"),
    },
    {
        title: t("s050"),
        body: t("s051"),
    },
    {
        title: t("s052"),
        body: t("s053"),
    },
    {
        title: t("s054"),
        body: t("s055"),
    },
    {
        title: t("s056"),
        body: t("s057"),
    },
];

export function NotificationCard() {
    const t = useTranslations("trust");
    return (
        <div id="notification" className="scroll-mt-8 bg-surface-container-lowest/50 backdrop-blur-md border border-glass-edge/80 shadow-elevation-2 rounded-lg p-8">
            <h3 className="text-base font-bold text-on-surface mb-4">{t("s058")}</h3>
            <p className="text-on-surface-variant leading-relaxed mb-6 text-sm">
                {t("s059")}
            </p>
            <dl className="text-sm border-t border-outline-variant">
                <div className="flex gap-4 py-3 border-b border-outline-variant">
                    <dt className="w-24 shrink-0 text-on-surface-subtle">{t("s060")}</dt>
                    <dd className="text-on-surface font-bold tracking-wider">E-08-05840</dd>
                </div>
                <div className="flex gap-4 py-3 border-b border-outline-variant">
                    <dt className="w-24 shrink-0 text-on-surface-subtle">{t("s061")}</dt>
                    <dd className="text-on-surface">{t("s062")}</dd>
                </div>
                <div className="flex gap-4 py-3 border-b border-outline-variant">
                    <dt className="w-24 shrink-0 text-on-surface-subtle">{t("s063")}</dt>
                    <dd className="text-on-surface">{t("s064")}</dd>
                </div>
            </dl>
        </div>
    );
}

export function LifecycleSection({ id = "lifecycle(t)" }: { id?: string }) {
    const t = useTranslations("trust");
    return (
        <div id={id} className="scroll-mt-8">
            <SectionHeading label="DATA LIFECYCLE" title={t("s065")} icon={Workflow} />
            <div className="grid md:grid-cols-2 gap-4 mb-8">
                {lifecycle(t).map((l) => (
                    <div key={l.title} className="bg-surface-container-lowest rounded-m3-lg shadow-sm border border-outline-variant p-6">
                        <h3 className="text-base font-bold text-on-surface mb-2">{l.title}</h3>
                        <p className="text-on-surface-variant text-sm leading-relaxed text-pretty">{l.body}</p>
                    </div>
                ))}
            </div>
            <p className="text-sm text-on-surface-variant leading-relaxed mb-8">
                {t("s066")}
                <Link href="/legal/delete-account" className="underline hover:text-on-surface">{t("s067")}</Link>
                {t("s068")}
            </p>
            <NotificationCard />
        </div>
    );
}

/* ------------------------------------------------------------------ */
/* 比較表                                                               */
/* ------------------------------------------------------------------ */

type Cell = { text?: string[]; generalText?: string[]; quotes?: string[]; href?: string; none?: boolean; emphasis?: boolean };

const compareHeads = ["DaiDai", "LINE", "Discord", "Signal"];

const TERMS = "https://discord.com/terms";
const SIGNAL_TOP = "https://signal.org/";

// 他社のセルは、公式ページの原文（英語は英語のまま）をそのまま引用する。確認日: 2026年11月18日
const compareRows = (t: TFn): { label: string; cells: Cell[] }[] => [
    {
        label: t("s069"),
        cells: [
            { text: [t("s070")] },
            { none: true },
            { quotes: ["a way of contacting you (such as an email address and/or phone number)", "You'll also need to provide your birthday."], href: TERMS },
            { none: true },
        ],
    },
    {
        label: t("s071"),
        cells: [
            { text: [t("s072")] },
            { none: true },
            { quotes: ["sponsored content (like Quests or other sponsored formats)"], href: TERMS },
            { quotes: ["There are no ads, no affiliate marketers, and no creepy tracking in Signal."], href: SIGNAL_TOP },
        ],
    },
    {
        label: t("s073"),
        cells: [
            { text: [t("s074")], emphasis: true },
            {
                quotes: [
                    "Both users have Letter Sealing enabled in 1-to-1 chats",
                    "All users have Letter Sealing enabled in group chats (groups with up to 50 members)",
                    "Group calls, group video calls, and Line meeting are only protected with transport-level encryption.",
                ],
                href: "https://www.lycorp.co.jp/en/privacy-security/security/transparency/encryption-report/2025/",
            },
            {
                quotes: [
                    "End-to-end Encryption is now standard for every voice and video call on Discord, outside of stage channels.",
                    "We have no current plans to extend E2EE to text messages.",
                ],
                href: "https://discord.com/blog/every-voice-and-video-call-on-discord-is-now-end-to-end-encrypted",
            },
            { quotes: ["We can't read your messages or listen to your calls, and no one else can either."], href: SIGNAL_TOP },
        ],
    },
    {
        label: t("s075"),
        cells: [
            { text: [t("s076")] },
            { none: true },
            {
                quotes: [
                    "We won't charge you a fee to use the basic functionality of our services, but you may be able to pay for additional features and products.",
                    "$2.99 / MONTH",
                    "$9.99 / MONTH",
                ],
                href: TERMS,
            },
            { quotes: ["Free for Everyone", "Signal is an independent nonprofit."], href: SIGNAL_TOP },
        ],
    },
    {
        label: t("s077"),
        cells: [
            { text: [t("s078")], emphasis: true },
            { none: true },
            { quotes: ["Available on Windows, macOS, Linux, iOS, Android, and consoles."], href: "https://discord.com/download" },
            { quotes: ["Android", "iPhone & iPad", "Windows", "Mac", "Linux"], href: "https://signal.org/download/" },
        ],
    },
];

export function CompareSection({ id = "compare", geek = false }: { id?: string; geek?: boolean }) {
    const t = useTranslations("trust");
    return (
        <div id={id} className="scroll-mt-8">
            <SectionHeading label="COMPARISON" title={t("s079")} icon={Scale} />
            <p className="text-on-surface-variant text-sm leading-relaxed text-pretty mb-6 max-w-3xl">
                {t("s080")}
            </p>
            <div className="overflow-x-auto bg-surface-container-lowest rounded-m3-lg shadow-sm border border-outline-variant">
                <table className="w-full text-left text-sm min-w-[900px]">
                    <thead>
                        <tr className="border-b border-outline-variant text-outline text-xs tracking-widest">
                            <th className="p-4 w-32"></th>
                            {compareHeads.map((h) => (
                                <th key={h} className="p-4">{h}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="text-on-surface-variant">
                        {compareRows(t).map((row) => (
                            <tr key={row.label} className="border-b last:border-0 border-outline-variant align-top">
                                <th className="p-4 font-bold text-on-surface whitespace-nowrap align-top">{row.label}</th>
                                {row.cells.map((c, i) => (
                                    <td key={i} className="p-4 leading-relaxed">
                                        {c.none && <span className="text-outline">—</span>}
                                        {c.text && (
                                            <span className={c.emphasis ? "font-bold text-on-surface" : ""}>{(!geek && c.generalText ? c.generalText : c.text).join("")}</span>
                                        )}
                                        {c.quotes && (
                                            <>
                                                <ul className="space-y-1.5">
                                                    {c.quotes.map((q) => (
                                                        <li key={q} lang="en" className="text-xs text-on-surface-variant">
                                                            &ldquo;{q}&rdquo;
                                                        </li>
                                                    ))}
                                                </ul>
                                                {c.href && (
                                                    <a
                                                        href={c.href}
                                                        {...linkTarget(c.href)}
                                                        className="inline-block mt-2 text-xs text-outline underline hover:text-on-surface-variant"
                                                    >
                                                        {t("s081")}
                                                    </a>
                                                )}
                                            </>
                                        )}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <ul className="mt-4 space-y-1.5 text-xs text-outline leading-relaxed">
                <li>{t("s082")}</li>
                <li>{t("s083")}</li>
                <li>{t("s084")}</li>
                <li>
                    {geek
                        ? t("s085")
                        : t("s086")}
                    {t("s087")}
                </li>
            </ul>
        </div>
    );
}

/* ------------------------------------------------------------------ */
/* ぺったん・クリエイター                                                */
/* ------------------------------------------------------------------ */

export function CreatorsSection({ id = "creators" }: { id?: string }) {
    const t = useTranslations("trust");
    return (
        <div id={id} className="scroll-mt-8 bg-surface-container-lowest rounded-m3-lg shadow-sm border border-outline-variant p-8 md:p-12 max-w-3xl mx-auto w-full">
            <SectionHeading label="FOR CREATORS" title={t("s088")} icon={StickyNote} mb="mb-6" />
            <p className="text-on-surface-variant text-sm leading-relaxed text-pretty mb-4">
                {t("s089")}
            </p>
            <p className="text-on-surface-variant text-sm leading-relaxed text-pretty mb-6">
                {t("s090")}
            </p>
            <Link
                href="/services/daidai-yokocho#fee"
                className="inline-flex items-center gap-2 text-sm font-bold text-on-surface border-b border-outline hover:border-on-surface transition-colors pb-0.5"
            >
                {t("s091")}
                <ArrowRight className="w-4 h-4" />
            </Link>
        </div>
    );
}

/* ------------------------------------------------------------------ */
/* よくある質問・用語集                                                  */
/* ------------------------------------------------------------------ */

const faqs = (t: TFn): { q: string; a: string; generalA?: string }[] => [
    {
        q: t("s092"),
        a: t("s093"),
    },
    {
        q: t("s094"),
        a: t("s095"),
    },
    {
        q: t("s096"),
        a: t("s097"),
    },
    {
        q: t("s098"),
        a: t("s099"),
    },
    {
        q: t("s100"),
        a: t("s101"),
    },
    {
        q: t("s102"),
        a: t("s103"),
    },
    {
        q: t("s104"),
        a: t("s105"),
    },
];

export function FaqSection({ id = "faq", geek = false }: { id?: string; geek?: boolean }) {
    const t = useTranslations("trust");
    return (
        <div id={id} className="scroll-mt-8">
            <SectionHeading label="FAQ" title={t("s106")} icon={CircleHelp} />
            <div className="flex flex-col gap-3">
                {faqs(t).map((f) => (
                    <details key={f.q} className="group bg-surface-container-lowest rounded-m3-lg shadow-sm border border-outline-variant">
                        <summary className="flex items-center justify-between gap-4 cursor-pointer list-none p-5 md:p-6 text-on-surface font-bold text-sm leading-relaxed">
                            {f.q}
                            <ChevronDown className="w-4 h-4 text-outline shrink-0 transition-transform group-open:rotate-180" strokeWidth={1.5} />
                        </summary>
                        <p className="px-5 md:px-6 pb-5 md:pb-6 text-on-surface-variant text-sm leading-relaxed text-pretty">{!geek && f.generalA ? f.generalA : f.a}</p>
                    </details>
                ))}
            </div>
        </div>
    );
}

const glossary = (t: TFn): [string, string][] => [
    [t("s107"), t("s108")],
    [t("s109"), t("s110")],
    [t("s111"), t("s112")],
    [t("s113"), t("s114")],
    [t("s115"), t("s116")],
    [t("s117"), t("s118")],
    [t("s119"), t("s120")],
    [t("s121"), t("s122")],
    [t("s123"), t("s124")],
];

export function GlossarySection({ id = "glossary(t)" }: { id?: string }) {
    const t = useTranslations("trust");
    return (
        <div id={id} className="scroll-mt-8">
            <SectionHeading label="GLOSSARY" title={t("s125")} icon={BookOpen} />
            <dl className="bg-surface-container-lowest rounded-m3-lg shadow-sm border border-outline-variant divide-y divide-outline-variant">
                {glossary(t).map(([term, desc]) => (
                    <div key={term} className="flex flex-col sm:flex-row gap-1 sm:gap-6 p-5 md:p-6">
                        <dt className="sm:w-44 shrink-0 font-bold text-on-surface text-sm">{term}</dt>
                        <dd className="text-on-surface-variant text-sm leading-relaxed">{desc}</dd>
                    </div>
                ))}
            </dl>
        </div>
    );
}
