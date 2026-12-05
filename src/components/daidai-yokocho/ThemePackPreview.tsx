"use client";

import { COLOR_KEYS, colorLabels } from "@/lib/themePack/spec";
import { useLibMessages } from "@/i18n/libMessages";
import { useTranslations } from "next-intl";
import { describeContrast, MIN_CONTRAST_RATIO } from "@/lib/themePack/contrast";
import type { ThemePackPreviewData } from "@/lib/themePackReview";

// 審査用のプレビュー。版画の見た目に近い形で、背景・パネル・吹き出し・ボタンを並べる。
// 色の指定が無い所は、アプリが版画の標準で導くため、ここでは灰色の見本にする。
const FALLBACK = { background: "#f5f5f5", panel: "#ffffff", text: "#222222", accent: "#888888", onAccent: "#ffffff", line: "#444444" };

export default function ThemePackPreview({ data }: { data: ThemePackPreviewData }) {
    const t = useTranslations("themePackPreview");
    useLibMessages("themePackContrast");
    const { pack, contrast, backgroundUrl, menuChipUrl } = data;
    const scopes: ("light" | "dark")[] = pack.brightness === "both" ? ["light", "dark"] : [pack.brightness];
    const { borderWidth, radius, shadowOffset } = pack.shape;
    return (
        <div className="flex flex-col gap-5">
            <p className="text-xs text-on-surface-subtle">
                {t("summary", { id: pack.id, author: pack.author || t("s001"), brightness: pack.brightness === "both" ? t("s002") : pack.brightness === "light" ? t("s003") : t("s004"), border: borderWidth, radius, x: shadowOffset[0], y: shadowOffset[1] })}
            </p>
            {data.warnings.length > 0 && (
                <ul className="text-xs text-amber-700 dark:text-amber-200 list-disc pl-5">
                    {data.warnings.map((w, i) => (
                        <li key={i}>{w}</li>
                    ))}
                </ul>
            )}
            {scopes.map((scope) => {
                const c = { ...FALLBACK, ...pack.colors[scope] };
                const checks = contrast.checks.filter((k) => k.scope === scope);
                const skipped = contrast.skipped.filter((k) => k.scope === scope);
                const boxStyle = {
                    border: `${borderWidth}px solid ${c.line}`,
                    borderRadius: radius,
                    boxShadow: `${shadowOffset[0]}px ${shadowOffset[1]}px 0 ${c.line}`,
                };
                return (
                    <div key={scope} className="flex flex-col gap-3">
                        <h4 className="text-sm font-bold text-on-surface">{scope === "light" ? t("s005") : t("s006")}</h4>
                        <div
                            className="p-5 flex flex-col gap-4 rounded-xl border border-outline-variant bg-cover bg-center"
                            style={{
                                backgroundColor: c.background,
                                backgroundImage: backgroundUrl ? `url(${backgroundUrl})` : undefined,
                            }}
                        >
                            <div className="p-4 text-sm" style={{ ...boxStyle, backgroundColor: c.panel, color: c.text }}>
                                {t("s007")}
                            </div>
                            <div className="p-3 text-sm self-start max-w-[80%]" style={{ ...boxStyle, backgroundColor: c.background, color: c.text }}>
                                {t("s008")}
                            </div>
                            <button
                                type="button"
                                tabIndex={-1}
                                className="self-end px-5 py-2 text-sm font-bold"
                                style={{ ...boxStyle, backgroundColor: c.accent, color: c.onAccent }}
                            >
                                {t("s009")}
                            </button>
                            {menuChipUrl && (
                                <div className="flex items-center gap-2 text-xs" style={{ color: c.text }}>
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img src={menuChipUrl} alt="" className="h-8 w-auto max-w-[96px] object-contain" />
                                    {t("s010")}
                                </div>
                            )}
                        </div>
                        <ul className="flex flex-wrap gap-3">
                            {COLOR_KEYS.filter((k) => pack.colors[scope][k]).map((k) => (
                                <li key={k} className="flex items-center gap-2 text-xs text-on-surface-variant">
                                    <span className="w-5 h-5 rounded-full border border-outline/50" style={{ backgroundColor: pack.colors[scope][k] }} aria-hidden />
                                    {colorLabels()[k]} {pack.colors[scope][k]}
                                </li>
                            ))}
                        </ul>
                        <ul className="flex flex-col gap-1">
                            {checks.map((k) => (
                                <li key={`${k.fg}-${k.bg}`} className={`text-xs ${k.pass ? "text-on-surface-variant" : "text-red-600 dark:text-red-400 font-bold"}`}>
                                    {t("contrastLine", { text: describeContrast(k), note: k.pass ? "" : t("contrastBase", { min: MIN_CONTRAST_RATIO }) })}
                                </li>
                            ))}
                            {skipped.length > 0 && <li className="text-xs text-outline">{t("skippedPairs")}</li>}
                        </ul>
                    </div>
                );
            })}
        </div>
    );
}
