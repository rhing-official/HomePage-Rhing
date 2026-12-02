"use client";

import { useState } from "react";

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
                公開範囲
                <select
                    value={value}
                    onChange={(e) => onChange(e.target.value as PackVisibility)}
                    className="w-full sm:w-64 rounded-lg border border-outline-variant px-4 py-2 bg-surface-container-lowest/70"
                >
                    <option value="public">公開</option>
                    <option value="unlisted">限定公開</option>
                </select>
            </label>
            {value === "unlisted" && (
                <p className="text-xs text-outline">
                    一覧や検索には出ず、URLを知っている人だけが開いて入手できます。限定公開は、無料のみです。
                </p>
            )}
            {value === "unlisted" && packId && (
                <button
                    type="button"
                    onClick={copyUrl}
                    className="self-start rounded-lg border border-outline-variant px-3 py-1.5 text-xs font-bold text-on-surface hover:bg-surface-container"
                >
                    {copied ? "コピーしました" : "共有URLをコピー"}
                </button>
            )}
        </div>
    );
}
