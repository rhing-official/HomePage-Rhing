"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

export type PackVisibility = "public" | "unlisted";

// ぺったんの公開範囲の選択欄。限定公開のときは、URLをコピーして共有できる（packIdがある場合のみ）
export default function VisibilityField({
    value,
    onChange,
    packId,
}: {
    value: PackVisibility;
    onChange: (v: PackVisibility) => void;
    packId?: string;
}) {
    const t = useTranslations("visibilityField");
    const [copied, setCopied] = useState(false);

    const copyUrl = async () => {
        if (!packId) return;
        try {
            await navigator.clipboard.writeText(`${window.location.origin}/daidai-yokocho/${packId}`);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            // コピーに失敗したときは、何もしない
        }
    };

    return (
        <div className="flex flex-col gap-1.5 text-sm text-on-surface-variant">
            <label className="flex flex-col gap-1.5">
                {t("s001")}
                <select
                    value={value}
                    onChange={(e) => onChange(e.target.value as PackVisibility)}
                    className="w-full sm:w-64 rounded-lg border border-outline-variant px-4 py-2 bg-surface-container-lowest/70"
                >
                    <option value="public">{t("s002")}</option>
                    <option value="unlisted">{t("s003")}</option>
                </select>
            </label>
            {value === "unlisted" && (
                <p className="text-xs text-outline">
                    {t("s004")}
                </p>
            )}
            {value === "unlisted" && packId && (
                <button
                    type="button"
                    onClick={copyUrl}
                    className="self-start rounded-lg border border-outline-variant px-3 py-1.5 text-xs font-bold text-on-surface hover:bg-surface-container"
                >
                    {copied ? t("s005") : t("s006")}
                </button>
            )}
        </div>
    );
}
