"use client";

import type { ItemKind } from "@/lib/mixedList";
import { useTranslations } from "next-intl";

type TFn = ReturnType<typeof useTranslations>;

export type KindFilterValue = "all" | ItemKind;

const TABS = (t: TFn): { value: KindFilterValue; label: string }[] => [
    { value: "all", label: t("s001") },
    { value: "petan", label: t("s002") },
    { value: "design", label: t("s003") },
];

// 1つの一覧を、種別で絞る切り替え。件数を添えて、増えても見通せるようにする。「すべて」で、全部を混ぜて見られる
export default function KindFilter({
    value,
    counts,
    onChange,
}: {
    value: KindFilterValue;
    counts: Record<KindFilterValue, number>;
    onChange: (next: KindFilterValue) => void;
}) {
    const t = useTranslations("kindFilter");
    return (
        <div role="tablist" aria-label={t("s004")} className="mb-6 inline-flex rounded-full border border-glass-edge/80 bg-surface-container-lowest/70 p-1 shadow-inner">
            {TABS(t).map((t) => {
                const active = value === t.value;
                return (
                    <button
                        key={t.value}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => onChange(t.value)}
                        className={`rounded-full px-4 py-2 text-sm font-bold tracking-wider transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                            active ? "bg-primary text-on-primary shadow" : "text-on-surface-subtle hover:text-on-surface"
                        }`}
                    >
                        {t.label}
                        <span className={`ml-1.5 text-xs ${active ? "text-white/80" : "text-outline"}`}>{counts[t.value]}</span>
                    </button>
                );
            })}
        </div>
    );
}
