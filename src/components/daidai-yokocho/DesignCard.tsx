"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Check } from "lucide-react";
import type { CreatorProfile } from "@/lib/creatorProfiles";
import { loadThemePackPreview, type PublicThemePack, type ThemePackPreviewData } from "@/lib/themePackReview";
import { Skeleton } from "@/components/Skeleton";
import DesignActions from "./DesignActions";

type TFn = ReturnType<typeof useTranslations>;

export const brightnessLabel = (t: TFn): Record<string, string> => ({ light: t("s001"), dark: t("s002"), both: t("s003") });

// 意匠の、色と形の見本（背景・パネル・ボタン）。一覧のカードと、詳細の左側で使う
export function DesignSwatch({ data, className = "" }: { data: ThemePackPreviewData | null; className?: string }) {
    const t = useTranslations("designCard");
    const scope = data?.pack.brightness === "dark" ? "dark" : "light";
    const c = data?.pack.colors[scope];
    const border = data ? Math.min(data.pack.shape.borderWidth, 3) : 0;
    const radius = data ? Math.min(data.pack.shape.radius, 16) : 0;
    const line = c?.line ?? "#444";
    return (
        <div
            aria-hidden
            className={`flex flex-col items-center justify-center gap-3 bg-cover bg-center ${className}`}
            style={{ backgroundColor: c?.background ?? "#f3f4f6", backgroundImage: data?.backgroundUrl ? `url(${data.backgroundUrl})` : undefined }}
        >
            {data && (
                <>
                    <span className="px-5 py-2 text-sm" style={{ backgroundColor: c?.panel ?? "#fff", color: c?.text ?? "#222", border: `${border}px solid ${line}`, borderRadius: radius }}>
                        {t("s004")}
                    </span>
                    <span className="px-6 py-2 text-sm font-bold" style={{ backgroundColor: c?.accent ?? "#888", color: c?.onAccent ?? "#fff", border: `${border}px solid ${line}`, borderRadius: radius }}>
                        {t("s005")}
                    </span>
                </>
            )}
        </div>
    );
}

// 意匠のカード。ぺったんのカード（StickerPackCard）と同じ作りで、詳細ページへ移る
export default function DesignCard({ pack, creator, owned = false }: { pack: PublicThemePack; creator?: CreatorProfile | null; owned?: boolean }) {
    const t = useTranslations("designCard");
    const [data, setData] = useState<ThemePackPreviewData | null>(null);

    // 色の見本は、一覧に出た時に読む（pack.jsonは小さい）
    useEffect(() => {
        let cancelled = false;
        loadThemePackPreview(pack.assetPath)
            .then((d) => {
                if (!cancelled) setData(d);
            })
            .catch(() => {});
        return () => {
            cancelled = true;
        };
    }, [pack.assetPath]);

    return (
        <div className="group flex flex-col bg-surface-container-lowest border border-outline-variant shadow-sm hover:shadow-xl hover:shadow-blue-300/15 transition-all duration-300 overflow-hidden rounded-2xl">
            <Link href={`/daidai-yokocho/designs/${pack.id}`} className="flex flex-col">
                <div className="relative overflow-hidden">
                    <DesignSwatch data={data} className="w-full aspect-[4/3] transition-transform duration-500 group-hover:scale-105" />
                    {owned && (
                        <span className="absolute bottom-3 right-3 flex items-center gap-1 rounded-full bg-surface-container-lowest/90 px-2.5 py-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 shadow-sm" aria-label={t("s006")}>
                            <Check className="w-3.5 h-3.5" aria-hidden />
                            {t("s006")}
                        </span>
                    )}
                    <DesignActions packId={pack.id} variant="card" />
                </div>
                <div className="px-6 pt-3 flex flex-col gap-1">
                    <span className="text-sm font-bold whitespace-nowrap text-emerald-600 dark:text-emerald-400">{t("s007")}</span>
                    <h2 className="text-base font-bold text-on-surface group-hover:text-blue-600 transition-colors truncate">{pack.name}</h2>
                </div>
            </Link>

            <div className="px-6 pt-2 pb-6 flex flex-col gap-3">
                {creator === undefined ? (
                    <div className="flex items-center gap-2">
                        <Skeleton className="w-5 h-5 -ml-0.5 rounded-full" />
                        <Skeleton className="h-3 w-16 rounded-full" />
                    </div>
                ) : creator ? (
                    <Link href={`/daidai-yokocho/creator/${creator.userId}`} className="group/creator flex items-center gap-2 min-w-0 w-fit">
                        {creator.iconUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={creator.iconUrl} alt="" className="w-5 h-5 -ml-0.5 rounded-full object-cover shrink-0 border border-glass-edge/80" />
                        ) : (
                            <div className="w-5 h-5 -ml-0.5 rounded-full bg-outline-variant shrink-0" />
                        )}
                        <span className="text-xs text-on-surface-subtle group-hover/creator:text-blue-600 transition-colors truncate">
                            {creator.nickname ?? (creator.rhingSeed && `@${creator.rhingSeed}`)}
                        </span>
                    </Link>
                ) : null}

                <div className="flex flex-wrap gap-2">
                    <span className="text-[10px] font-bold bg-primary-container text-on-primary-container px-3 py-1 rounded-full uppercase tracking-wider">
                        {brightnessLabel(t)[pack.brightness] ?? t("s008")}
                    </span>
                </div>
            </div>
        </div>
    );
}
