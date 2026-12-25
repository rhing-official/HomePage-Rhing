"use client";

import { useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import { Check } from "lucide-react";

// 一覧（お気に入り・カート）で、複数を選んで、まとめて外すための部品。
// 項目ごとにチェックボックスを、最初から置く。項目そのもの（リンク）は、今までどおり押せる。

export function useSelection() {
    const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());

    const toggle = useCallback((id: string) => {
        setSelected((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    }, []);
    const selectAll = useCallback((ids: string[]) => setSelected(new Set(ids)), []);
    const clear = useCallback(() => setSelected(new Set()), []);

    return { selected, toggle, selectAll, clear };
}

function Box({ checked, onChange, label, className = "" }: { checked: boolean; onChange: () => void; label: string; className?: string }) {
    return (
        <button
            type="button"
            role="checkbox"
            aria-checked={checked}
            aria-label={label}
            onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onChange();
            }}
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 transition ${
                checked ? "border-primary bg-primary text-on-primary" : "border-outline bg-surface-container-lowest/90 text-transparent hover:border-primary"
            } ${className}`}
        >
            <Check className="h-4 w-4" aria-hidden />
        </button>
    );
}

// 件数の入ったボタンの文言。件数が変わっても、ボタンの幅が変わらないように、同じ桁数の数字で作った文言を、
// 見えない状態で同じ場所に重ねて、一番広い幅を確保する。キウイ丸は数字の幅が揃わず、tabular-nums も効かない
export function CountLabel({ count, max, render }: { count: number; max: number; render: (n: string) => string }) {
    const digits = String(max).length;
    return (
        <span className="inline-grid justify-items-center">
            <span className="col-start-1 row-start-1">{render(String(count))}</span>
            {Array.from({ length: 10 }, (_, d) => (
                <span key={d} aria-hidden className="invisible col-start-1 row-start-1">
                    {render(String(d).repeat(digits))}
                </span>
            ))}
        </span>
    );
}

export function SelectionToolbar({
    ids,
    selected,
    busy = false,
    actionLabel,
    onSelectAll,
    onClear,
    onAction,
    trailing,
}: {
    /** 今、一覧に出ている項目のid */
    ids: string[];
    selected: ReadonlySet<string>;
    busy?: boolean;
    /** 例:「お気に入りから外す」 */
    actionLabel: string;
    onSelectAll: (ids: string[]) => void;
    onClear: () => void;
    onAction: (selectedIds: string[]) => void;
    /** 外すボタンの右に、同じ高さで並べるもの。例:「まとめて入手」 */
    trailing?: React.ReactNode;
}) {
    const t = useTranslations("selection");
    if (ids.length === 0) return null;
    // 一覧から消えた項目は、選択に数えない
    const chosen = ids.filter((id) => selected.has(id));
    const all = chosen.length === ids.length;

    return (
        <div className="mb-6 flex flex-wrap items-center gap-x-5 gap-y-2">
            <label className="flex items-center gap-2 text-sm text-on-surface-variant">
                <Box checked={all} onChange={() => (all ? onClear() : onSelectAll(ids))} label={t("s001")} />
                {t("s001")}
            </label>
            {/* 件数は、ボタンの表示に出るので、読み上げにだけ伝える。画面に出すと、幅が足りなくなって、ボタンが次の行へ落ちる */}
            <span className="sr-only" role="status">
                {chosen.length > 0 ? t("chosenN", { n: chosen.length }) : ""}
            </span>
            <span className="flex-1" />
            <button
                type="button"
                onClick={() => onAction(chosen)}
                disabled={busy || chosen.length === 0}
                className="rounded-full bg-red-600 px-6 py-2.5 text-sm font-bold text-white transition hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed"
            >
                {busy ? t("s002") : <CountLabel count={chosen.length} max={ids.length} render={(n) => t("actionLabel", { action: actionLabel, n })} />}
            </button>
            {trailing}
        </div>
    );
}

// layout="overlay": カードの左上にチェックボックスを重ねる / "inline": 行の左端に並べる
export function SelectableItem({
    selected,
    onToggle,
    label,
    layout = "overlay",
    badge,
    className = "",
    as: Tag = "div",
    children,
}: {
    selected: boolean;
    onToggle: () => void;
    /** 読み上げ用。項目の名前 */
    label: string;
    layout?: "overlay" | "inline";
    /** layout="overlay"の時、チェックボックスの隣に出すもの。例: 種別のバッジ */
    badge?: React.ReactNode;
    className?: string;
    /** 一覧が<ul>の時は"li" */
    as?: "div" | "li";
    children: React.ReactNode;
}) {
    const t = useTranslations("selection");
    if (layout === "inline") {
        return (
            <Tag className={`${className} ${selected ? "ring-2 ring-primary" : ""}`}>
                <Box checked={selected} onChange={onToggle} label={t("selectLabel", { label })} className="ml-1" />
                {children}
            </Tag>
        );
    }
    return (
        <Tag className={`relative rounded-m3-lg ${selected ? "ring-2 ring-primary" : ""} ${className}`}>
            {children}
            <Box checked={selected} onChange={onToggle} label={t("selectLabel", { label })} className="absolute left-3 top-3 z-10 shadow-sm" />
            {badge && <span className="pointer-events-none absolute left-11 top-3 z-10 flex h-6 items-center">{badge}</span>}
        </Tag>
    );
}
