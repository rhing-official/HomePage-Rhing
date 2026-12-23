"use client";

import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCatalogKind } from "@/hooks/useCatalogKind";
import { useEffect, useMemo, useState } from "react";
import type { StickerPack } from "@/lib/stickerPacks";
import { getCreatorProfiles, type CreatorProfile } from "@/lib/creatorProfiles";
import StickerPackCard from "@/components/StickerPackCard";
import BulkAddToCartButton from "@/components/BulkAddToCartButton";
import PackFilterPanel from "@/components/PackFilterPanel";
import DesignFilterPanel from "@/components/DesignFilterPanel";
import { countActiveDesignFilters, EMPTY_DESIGN_FILTERS, type DesignFilters } from "@/lib/designFilter";
import KindSwitch, { type CatalogKind } from "@/components/daidai-yokocho/KindSwitch";
import DesignCatalog from "@/components/daidai-yokocho/DesignCatalog";
import BulkAddDesignsButton from "@/components/daidai-yokocho/BulkAddDesignsButton";
import type { PublicThemePack } from "@/lib/themePackReview";
import { applyPackFilters, countActiveFilters, EMPTY_FILTERS, type PackFilters } from "@/lib/packFilter";

// initialKind: URLに?kind=が有る時だけ渡る。無ければ、前に開いていた側（詳細ページから戻った時など）を使う
export default function CatalogClient({ packs, initialKind }: { packs: StickerPack[]; initialKind?: CatalogKind }) {
    const t = useTranslations("catalogClient");
    const [kind, setKind] = useCatalogKind(initialKind);
    // 意匠の側は、初めて開いた時に読み込み、以後は表示を隠すだけにする（切り替えるたびに読み込み直さない）
    const [designVisited, setDesignOpened] = useState(false);
    const designOpened = designVisited || kind === "design";
    // 切り替えを、URLにも残す（?kind=design）。再読み込みや共有で、同じ側が開く。ページの再取得はしない
    const switchKind = (next: CatalogKind) => {
        if (next === "design") setDesignOpened(true);
        setKind(next);
        const url = new URL(window.location.href);
        if (next === "design") url.searchParams.set("kind", "design");
        else url.searchParams.delete("kind");
        window.history.replaceState(null, "", url);
    };
    const [creatorProfiles, setCreatorProfiles] = useState<Map<string, CreatorProfile> | null>(null);
    const [query, setQuery] = useState("");
    const [filters, setFilters] = useState<PackFilters>(EMPTY_FILTERS);
    // 意匠の側で、今の検索に合う件数（読み込み前はnull）
    const [designFilters, setDesignFilters] = useState<DesignFilters>(EMPTY_DESIGN_FILTERS);
    const designActive = countActiveDesignFilters(designFilters);
    const [designCount, setDesignCount] = useState<number | null>(null);
    // 表示中の意匠（「全てカートに追加」の対象）
    const [shownDesigns, setShownDesigns] = useState<PublicThemePack[]>([]);

    useEffect(() => {
        const creatorIds = packs.map((p) => p.creatorId);
        getCreatorProfiles(creatorIds).then(setCreatorProfiles);
    }, [packs]);

    const filteredPacks = useMemo(
        () => applyPackFilters(packs, query, filters, creatorProfiles),
        [packs, creatorProfiles, query, filters],
    );

    const activeFilterCount = countActiveFilters(filters);

    // 絞り込みパネルに出す、カテゴリとタグの候補（今あるぺったんから集める）
    const categories = useMemo(() => Array.from(new Set(packs.map((p) => p.category).filter(Boolean))).sort(), [packs]);
    const tags = useMemo(() => Array.from(new Set(packs.flatMap((p) => p.tags))).sort(), [packs]);

    return (
        <div className="container mx-auto px-6 max-w-6xl">
            {/* 切り替えと検索を、同じ行に置く。左右の端は、下のカードの一覧に揃える。絞り込みは、検索欄に触れた時に、下へ重ねて開く（ぺったんを隠さないため） */}
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
                <KindSwitch value={kind} onChange={switchKind} className="sm:mx-0 shrink-0" />
                <div className="group relative flex-1">
                    <input
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={t("s001")}
                        aria-label={t("s001")}
                        className="h-12 w-full pl-5 pr-11 rounded-full bg-surface-container-lowest/70 backdrop-blur-sm border border-glass-edge/80 shadow-sm shadow-primary/5 text-sm text-on-surface-variant placeholder:text-outline focus:outline-none focus:border-primary/40 focus:bg-surface-container-lowest/90 transition-all duration-300"
                    />
                    {query && (
                        <button
                            type="button"
                            onClick={() => setQuery("")}
                            aria-label={t("s002")}
                            className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-outline hover:text-on-surface-variant transition-colors"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    )}
                    <div className="absolute left-0 top-full z-30 hidden w-full max-w-2xl pt-2 group-hover:block group-focus-within:block">
                        <div className="max-h-[70vh] overflow-y-auto rounded-m3-lg bg-surface-container-lowest shadow-2xl">
                            {kind === "petan" ? (
                                <PackFilterPanel
                                    showSummary={false}
                                    filters={filters}
                                    onChange={setFilters}
                                    categories={categories}
                                    tags={tags}
                                    resultCount={filteredPacks.length}
                                />
                            ) : (
                                <DesignFilterPanel filters={designFilters} onChange={setDesignFilters} />
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* 説明と、結果の状態を、1行にまとめる。右側のボタンは、有ったり無かったりして高さが変わるので、上揃えにする。
                中央揃えだと、ぺったんと意匠の切り替えで、説明文が上下に動く。説明文と右側は、同じ高さ（ボタンの高さ）を取る */}
            {/* 狭い幅（md未満）では、常に縦に積む。flex-wrap の折り返しは、説明文の長さで決まる為、意匠の説明は長く、
                幅680〜720pxの縦画面で、意匠だけ右側が次の行へ落ちて、ぺったんより余白が48px広くなっていた。
                縦積みの間は、説明と右側の最低の高さ（min-h-10）を外し、右側が空なら詰める。最低の高さは、横並び（md以上）で、
                右側の有無による説明文の上下動を防ぐ為のもの */}
            <div className="mb-6 flex flex-col items-start gap-y-2 md:flex-row md:flex-wrap md:justify-between md:gap-x-6">
                <p className="flex items-center text-sm text-on-surface-subtle md:min-h-10">
                    {kind === "petan" ? t("s003") : t("s004")}
                </p>
                {/* md未満では、件数もボタンも見えない時は、行ごと詰める。隠している側のボタンは数えない */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 md:min-h-10 max-md:[&:not(:has(>span,>[data-active]>*))]:hidden" role="status">
                    {kind === "petan" ? (
                        <>
                            {(query.trim() !== "" || activeFilterCount > 0) && (
                                <span className="text-sm text-on-surface-subtle">
                                    {t("countFiltered", { count: filteredPacks.length, filter: activeFilterCount > 0 ? t("filterApplied", { n: activeFilterCount }) : "" })}
                                    {activeFilterCount > 0 && (
                                        <button
                                            type="button"
                                            onClick={() => setFilters(EMPTY_FILTERS)}
                                            className="ml-3 text-xs underline underline-offset-4 hover:text-red-600"
                                        >
                                            {t("s005")}
                                        </button>
                                    )}
                                </span>
                            )}
                        </>
                    ) : (
                        <>
                        {designCount !== null && (query.trim() !== "" || designActive > 0) && (
                            <span className="text-sm text-on-surface-subtle">
                                {t("countFiltered", { count: designCount, filter: designActive > 0 ? t("filterApplied", { n: designActive }) : "" })}
                                {designActive > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => setDesignFilters(EMPTY_DESIGN_FILTERS)}
                                        className="ml-3 text-xs underline underline-offset-4 hover:text-red-600"
                                    >
                                        {t("s005")}
                                    </button>
                                )}
                            </span>
                        )}
                        </>
                    )}
                    {/* まとめて追加するボタンは、両方を置いたまま、選んでいない側を隠す。切り替えのたびに作り直すと、件数を
                        数え直す間の見えない枠が下の一覧を押し下げ、0件と分かると消えて、画面が跳ねる（アプリで横スワイプを
                        戻した時に目立った） */}
                    <div data-active={kind === "petan" ? "" : undefined} className={kind === "petan" ? "contents" : "hidden"}>
                        {filteredPacks.length > 0 && <BulkAddToCartButton packs={filteredPacks} label={t("s006")} />}
                    </div>
                    <div data-active={kind === "design" ? "" : undefined} className={kind === "design" ? "contents" : "hidden"}>
                        {shownDesigns.length > 0 && <BulkAddDesignsButton packs={shownDesigns} label={t("s007")} />}
                    </div>
                </div>
            </div>

            {designOpened && (
                <div hidden={kind !== "design"}>
                    <DesignCatalog query={query} filters={designFilters} onCount={setDesignCount} onShown={setShownDesigns} />
                </div>
            )}
            <div hidden={kind !== "petan"}>
                <>
            {filteredPacks.length === 0 ? (
                <div className="text-center text-on-surface-subtle">
                    <p>{packs.length === 0 ? t("s008") : t("s009")}</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                    {filteredPacks.map((pack) => (
                        <StickerPackCard
                            key={pack.id}
                            pack={pack}
                            creator={creatorProfiles ? (creatorProfiles.get(pack.creatorId) ?? null) : undefined}
                        />
                    ))}
                </div>
            )}
                </>
            </div>
        </div>
    );
}
