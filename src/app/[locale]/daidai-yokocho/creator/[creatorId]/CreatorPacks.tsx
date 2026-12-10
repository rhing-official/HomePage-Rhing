"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import type { StickerPack } from "@/lib/stickerPacks";
import type { CreatorProfile } from "@/lib/creatorProfiles";
import { applyPackFilters, EMPTY_FILTERS, type PackFilters } from "@/lib/packFilter";
import StickerPackCard from "@/components/StickerPackCard";
import BulkAddToCartButton from "@/components/BulkAddToCartButton";
import PackFilterPanel from "@/components/PackFilterPanel";
import KindSwitch, { type CatalogKind } from "@/components/daidai-yokocho/KindSwitch";
import CreatorDesigns from "@/components/daidai-yokocho/CreatorDesigns";

// クリエイターの出品ぺったん。ぺったん名・タグと価格で絞り込める。
// 「全てカートに追加」は、画面に表示されているぺったん全てが対象（無料のみにしたいときは、先に絞り込む）
export default function CreatorPacks({ packs, creator }: { packs: StickerPack[]; creator: CreatorProfile }) {
    const t = useTranslations("creatorPacks");
    // ぺったんと意匠の切り替え。意匠の側は、初めて開いた時に読み込み、以後は隠すだけにする
    const [kind, setKind] = useState<CatalogKind>("petan");
    const [designOpened, setDesignOpened] = useState(false);
    const [query, setQuery] = useState("");
    const [filters, setFilters] = useState<PackFilters>(EMPTY_FILTERS);

    const filtered = useMemo(() => applyPackFilters(packs, query, filters, null), [packs, query, filters]);

    // 絞り込みパネルに出す、カテゴリとタグの候補（このクリエイターのぺったんから集める）
    const categories = useMemo(() => Array.from(new Set(packs.map((p) => p.category).filter(Boolean))).sort(), [packs]);
    const tags = useMemo(() => Array.from(new Set(packs.flatMap((p) => p.tags))).sort(), [packs]);

    return (
        <>
            <KindSwitch
                value={kind}
                onChange={(next) => {
                    if (next === "design") setDesignOpened(true);
                    setKind(next);
                }}
                className="mb-10"
            />
            {designOpened && (
                <div hidden={kind !== "design"}>
                    <CreatorDesigns creator={creator} />
                </div>
            )}
            <div hidden={kind !== "petan"}>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                <h2 className="text-lg font-bold text-on-surface">{t("s001")}</h2>
                {filtered.length > 0 && (
                    <BulkAddToCartButton packs={filtered} label={t("s002")} />
                )}
            </div>

            {packs.length === 0 ? (
                <p className="text-on-surface-subtle">{t("s003")}</p>
            ) : (
                <>
                    <div className="mb-8 flex flex-col gap-4">
                        <input
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder={t("s004")}
                            className="w-full px-5 py-3 rounded-full bg-surface-container-lowest/70 backdrop-blur-sm border border-glass-edge/80 shadow-sm shadow-primary/5 text-sm text-on-surface-variant placeholder:text-outline focus:outline-none focus:border-primary/40 focus:bg-surface-container-lowest/90 transition-all duration-300"
                        />
                        <PackFilterPanel
                            filters={filters}
                            onChange={setFilters}
                            categories={categories}
                            tags={tags}
                            resultCount={filtered.length}
                            showCreatorFields={false}
                        />
                    </div>

                    {filtered.length === 0 ? (
                        <p className="text-on-surface-subtle">{t("s005")}</p>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                            {filtered.map((pack) => (
                                <StickerPackCard key={pack.id} pack={pack} creator={creator} />
                            ))}
                        </div>
                    )}
                </>
            )}
            </div>
        </>
    );
}
