"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { getCreatorProfile, type CreatorProfile } from "@/lib/creatorProfiles";
import {
    getThemePack,
    listPublicThemePacks,
    loadThemePackPreview,
    type PublicThemePack,
    type ThemePackPreviewData,
} from "@/lib/themePackReview";
import DesignCard, { brightnessLabel } from "@/components/daidai-yokocho/DesignCard";
import DesignAcquireButton from "@/components/daidai-yokocho/DesignAcquireButton";
import DesignActions from "@/components/daidai-yokocho/DesignActions";
import ThemePackPreview from "@/components/daidai-yokocho/ThemePackPreview";

type State = { kind: "loading" } | { kind: "missing" } | { kind: "error" } | { kind: "ready"; pack: PublicThemePack };

function formatDate(d: Date | null): string {
    return d ? d.toLocaleDateString("ja-JP", { year: "numeric", month: "numeric", day: "numeric" }) : "";
}

// 意匠の詳細（ぺったんの詳細ページと同じ構成）。取得は、準備中のため、押せない
export default function DesignDetailClient({ packId }: { packId: string }) {
    const t = useTranslations("designDetail");
    const tCard = useTranslations("designCard");
    const [state, setState] = useState<State>({ kind: "loading" });
    const [creator, setCreator] = useState<CreatorProfile | null | undefined>(undefined);
    const [data, setData] = useState<ThemePackPreviewData | null>(null);
    const [previewFailed, setPreviewFailed] = useState(false);
    const [others, setOthers] = useState<PublicThemePack[]>([]);

    useEffect(() => {
        let cancelled = false;
        getThemePack(packId)
            .then((pack) => {
                if (cancelled) return;
                setState(pack ? { kind: "ready", pack } : { kind: "missing" });
                if (!pack) return;
                getCreatorProfile(pack.creatorId)
                    .then((c) => !cancelled && setCreator(c))
                    .catch(() => !cancelled && setCreator(null));
                loadThemePackPreview(pack.assetPath)
                    .then((d) => !cancelled && setData(d))
                    .catch(() => !cancelled && setPreviewFailed(true));
                listPublicThemePacks()
                    .then((list) => !cancelled && setOthers(list.filter((p) => p.creatorId === pack.creatorId && p.id !== pack.id).slice(0, 3)))
                    .catch(() => {});
            })
            .catch((err) => {
                console.error("意匠を読み込めませんでした:", err);
                if (!cancelled) setState({ kind: "error" });
            });
        return () => {
            cancelled = true;
        };
    }, [packId]);

    if (state.kind === "loading") return <p className="text-center text-sm text-outline pb-24">{t("loading")}</p>;
    if (state.kind !== "ready") {
        return (
            <div className="container mx-auto px-6 max-w-3xl pb-24 text-center">
                <p className="text-on-surface-variant">{state.kind === "missing" ? t("s001") : t("s002")}</p>
                <Link href="/daidai-yokocho?kind=design" className="mt-6 inline-block text-sm font-bold text-blue-600 dark:text-blue-400 hover:text-blue-800">
                    {t("s003")}
                </Link>
            </div>
        );
    }

    const { pack } = state;
    return (
        <div className="w-full pb-24">
            <div className="container mx-auto px-6 max-w-6xl">
                <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] gap-8 lg:gap-14 items-start">
                    {/* 左: プレビュー */}
                    <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant shadow-sm p-6">
                        {data ? (
                            <ThemePackPreview data={data} />
                        ) : previewFailed ? (
                            <p className="text-sm text-outline">{t("s004")}</p>
                        ) : (
                            <p className="text-sm text-outline">{t("s005")}</p>
                        )}
                    </div>

                    {/* 右: 商品情報と取得（PCでは追従） */}
                    <div className="md:sticky md:top-28 flex flex-col gap-6">
                        <div>
                            <span className="text-xs font-bold tracking-widest text-on-surface-subtle mb-2 block">{t("s006")}</span>
                            <h1 className="text-2xl md:text-3xl font-bold text-on-surface tracking-wider">{pack.name}</h1>
                            {creator && (
                                <Link href={`/daidai-yokocho/creator/${pack.creatorId}`} className="mt-4 flex items-center gap-2 w-fit group">
                                    {creator.iconUrl ? (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img src={creator.iconUrl} alt="" className="w-7 h-7 rounded-full object-cover border border-glass-edge/80" />
                                    ) : (
                                        <div className="w-7 h-7 rounded-full bg-outline-variant" />
                                    )}
                                    <span className="text-sm text-on-surface-variant group-hover:text-primary-text transition-colors">
                                        {creator.nickname ?? (creator.rhingSeed && `@${creator.rhingSeed}`)}
                                    </span>
                                </Link>
                            )}
                        </div>

                        <p className="text-4xl font-bold text-emerald-600 dark:text-emerald-400">{t("s007")}</p>

                        {pack.status === "withdrawn" && (
                            <p className="rounded-m3-md border border-outline-variant bg-surface-container text-on-surface-variant px-4 py-3 text-sm">
                                {t("s008")}
                            </p>
                        )}
                        {pack.status === "suspended" && (
                            <p className="rounded-m3-md border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-200 px-4 py-3 text-sm">
                                {t("s009")}
                            </p>
                        )}

                        <div className="flex flex-col gap-4">
                            <DesignAcquireButton packId={pack.id} status={pack.status ?? ""} redirectPath={`/daidai-yokocho/designs/${pack.id}`} />
                            <DesignActions packId={pack.id} status={pack.status ?? ""} variant="detail" />
                        </div>

                        <ul className="text-xs text-on-surface-subtle leading-relaxed list-disc pl-5 space-y-1">
                            <li>{t("s010")}</li>
                            <li>{t("s011")}</li>
                        </ul>

                        <dl className="text-sm border-t border-outline-variant">
                            <div className="flex gap-4 py-3 border-b border-outline-variant">
                                <dt className="w-24 shrink-0 text-on-surface-subtle">{t("s012")}</dt>
                                <dd className="text-on-surface">{brightnessLabel(tCard)[pack.brightness] ?? ""}</dd>
                            </div>
                            <div className="flex gap-4 py-3 border-b border-outline-variant">
                                <dt className="w-24 shrink-0 text-on-surface-subtle">{t("s013")}</dt>
                                <dd className="text-on-surface">{pack.version}</dd>
                            </div>
                            {pack.approvedAt && (
                                <div className="flex gap-4 py-3 border-b border-outline-variant">
                                    <dt className="w-24 shrink-0 text-on-surface-subtle">{t("s014")}</dt>
                                    <dd className="text-on-surface">{formatDate(pack.approvedAt)}</dd>
                                </div>
                            )}
                        </dl>
                    </div>
                </div>

                {others.length > 0 && (
                    <section className="mt-20">
                        <h2 className="text-lg font-bold text-on-surface tracking-wider mb-6">{t("s015")}</h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                            {others.map((p) => (
                                <DesignCard key={p.id} pack={p} creator={creator} />
                            ))}
                        </div>
                    </section>
                )}
            </div>
        </div>
    );
}
