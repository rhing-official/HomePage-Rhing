"use client";

import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import { PRICE_FILTER_OPTIONS, SEARCH_TARGET_OPTIONS, EMPTY_FILTERS, type PackFilters } from "@/lib/packFilter";

export const inputClass =
    "w-full px-4 py-2.5 rounded-full bg-surface-container-lowest/80 border border-outline-variant text-sm text-on-surface-variant placeholder:text-outline focus:outline-none focus:border-primary/40 transition-colors";

export function toggle(list: string[], value: string): string[] {
    return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

export function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={active}
            className={`px-3.5 py-1.5 rounded-full text-sm border transition ${
                active
                    ? "bg-primary text-on-primary border-primary"
                    : "bg-surface-container-lowest/70 text-primary-text border-primary/30 hover:bg-primary-container/60"
            }`}
        >
            {children}
        </button>
    );
}

// 絞り込みの条件を、複数同時に選べるパネル。常に表示し、選んだ条件のタグと件数を下に出す
export default function PackFilterPanel({
    filters,
    onChange,
    categories,
    tags,
    resultCount,
    showCreatorFields = true,
    showSummary = true,
}: {
    filters: PackFilters;
    onChange: (next: PackFilters) => void;
    categories: string[];
    tags: string[];
    resultCount: number;
    // クリエイター1人のページでは、Rhing Seed・呼び名の欄は不要なので隠す
    showCreatorFields?: boolean;
    // 選んだ条件のタグ・「全て解除」・件数の行。ポップアップで使う時は、呼び出し側で別に出すので隠す
    showSummary?: boolean;
}) {
    const t = useTranslations("packFilterPanel");
    const tCat = useTranslations("stickerCategories");
    const categoryLabel = (c: string) => (tCat.has(c) ? tCat(c) : c);
    const set = (patch: Partial<PackFilters>) => onChange({ ...filters, ...patch });

    // 選んだ条件を、消せるタグにして並べる
    const applied: { key: string; label: string; clear: () => void }[] = [
        ...(filters.price !== "all"
            ? [{ key: "price", label: t(`price_${filters.price}`), clear: () => set({ price: "all" }) }]
            : []),
        ...(filters.seed.trim() ? [{ key: "seed", label: `Rhing Seed: @${filters.seed.trim().replace(/^@+/, "")}`, clear: () => set({ seed: "" }) }] : []),
        ...(filters.nickname.trim() ? [{ key: "nickname", label: t("nicknameChip", { name: filters.nickname.trim() }), clear: () => set({ nickname: "" }) }] : []),
        ...filters.categories.map((c) => ({ key: `c:${c}`, label: categoryLabel(c), clear: () => set({ categories: filters.categories.filter((v) => v !== c) }) })),
        ...filters.tags.map((t) => ({ key: `t:${t}`, label: `#${t}`, clear: () => set({ tags: filters.tags.filter((v) => v !== t) }) })),
    ];

    return (
        <div className="flex flex-col gap-3">
            <div className="bg-surface-container-lowest/70 backdrop-blur-md border border-glass-edge/80 shadow-elevation-1 rounded-m3-lg p-5 flex flex-col gap-5">
                <fieldset>
                    <legend className="text-xs font-bold text-on-surface-subtle mb-2">{t("s001")}</legend>
                    <div className="flex flex-wrap gap-2">
                        {SEARCH_TARGET_OPTIONS.filter((o) => showCreatorFields || o.value !== "creator").map((o) => (
                            <Chip
                                key={o.value}
                                active={filters.searchIn.includes(o.value)}
                                onClick={() => {
                                    const next = toggle(filters.searchIn, o.value) as typeof filters.searchIn;
                                    // 全部外すと検索できなくなるので、見えている項目の最後の1つは外せない
                                    if (next.some((v) => showCreatorFields || v !== "creator")) set({ searchIn: next });
                                }}
                            >
                                {t(`target_${o.value}`)}
                            </Chip>
                        ))}
                    </div>
                </fieldset>

                <fieldset>
                    <legend className="text-xs font-bold text-on-surface-subtle mb-2">{t("s002")}</legend>
                    <div className="flex flex-wrap gap-2">
                        {PRICE_FILTER_OPTIONS.map((o) => (
                            <Chip key={o.value} active={filters.price === o.value} onClick={() => set({ price: o.value })}>
                                {t(`price_${o.value}`)}
                            </Chip>
                        ))}
                    </div>
                </fieldset>

                {showCreatorFields && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <label className="flex flex-col gap-2 text-xs font-bold text-on-surface-subtle">
                            Rhing Seed
                            <input
                                value={filters.seed}
                                onChange={(e) => set({ seed: e.target.value })}
                                placeholder="@aaa"
                                className={inputClass}
                            />
                        </label>
                        <label className="flex flex-col gap-2 text-xs font-bold text-on-surface-subtle">
                            {t("s003")}
                            <input
                                value={filters.nickname}
                                onChange={(e) => set({ nickname: e.target.value })}
                                placeholder={t("s004")}
                                className={inputClass}
                            />
                        </label>
                    </div>
                )}

                {categories.length > 0 && (
                    <fieldset>
                        <legend className="text-xs font-bold text-on-surface-subtle mb-2">{t("s005")}</legend>
                        <div className="flex flex-wrap gap-2">
                            {categories.map((c) => (
                                <Chip key={c} active={filters.categories.includes(c)} onClick={() => set({ categories: toggle(filters.categories, c) })}>
                                    {categoryLabel(c)}
                                </Chip>
                            ))}
                        </div>
                    </fieldset>
                )}

                {tags.length > 0 && (
                    <fieldset>
                        <legend className="text-xs font-bold text-on-surface-subtle mb-2">{t("s006")}</legend>
                        <div className="flex flex-wrap gap-2">
                            {tags.map((t) => (
                                <Chip key={t} active={filters.tags.includes(t)} onClick={() => set({ tags: toggle(filters.tags, t) })}>
                                    #{t}
                                </Chip>
                            ))}
                        </div>
                    </fieldset>
                )}
            </div>

            {showSummary && (
            <div className="flex flex-wrap items-center gap-2">
                {applied.map((a) => (
                    <button
                        key={a.key}
                        type="button"
                        onClick={a.clear}
                        aria-label={t("removeFilter", { label: a.label })}
                        className="inline-flex items-center gap-1 pl-3 pr-2 py-1 rounded-full bg-primary-container text-on-primary-container text-xs font-bold hover:ring-1 hover:ring-primary/30 transition"
                    >
                        {a.label}
                        <X className="w-3.5 h-3.5" />
                    </button>
                ))}
                {applied.length > 0 && (
                    <button
                        type="button"
                        onClick={() => onChange(EMPTY_FILTERS)}
                        className="text-xs text-on-surface-subtle hover:text-red-600 underline underline-offset-4 ml-1"
                    >
                        {t("s007")}
                    </button>
                )}
                <p className="text-sm text-on-surface-subtle ml-auto" role="status">
                    {t("resultCount", { n: resultCount })}
                </p>
            </div>
            )}
        </div>
    );
}
