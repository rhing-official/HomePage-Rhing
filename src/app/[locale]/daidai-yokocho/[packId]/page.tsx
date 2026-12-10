import { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { notFound } from "next/navigation";
import { getStickerPackById, getStickerPacksByCreator, formatPackDate, formatPackPrice } from "@/lib/stickerPacks";
import { getCreatorProfile } from "@/lib/creatorProfiles";
import PurchaseButton from "@/components/PurchaseButton";
import FavoriteButton from "@/components/FavoriteButton";
import PackGallery from "@/components/PackGallery";
import PackViewTracker from "@/components/PackViewTracker";
import StickerPackCard from "@/components/StickerPackCard";

export const dynamic = "force-dynamic";

export async function generateMetadata({
    params,
}: {
    params: Promise<{ packId: string }>;
}): Promise<Metadata> {
    const t = await getTranslations("packDetail");
    const { packId } = await params;
    const pack = await getStickerPackById(packId);
    if (!pack) {
        return { title: t("s001") };
    }
    return {
        title: t("metaTitle", { name: pack.name }),
        description: t("metaDescription", { name: pack.name }),
        // 限定公開は、検索に出さない
        ...(pack.visibility === "unlisted" ? { robots: { index: false, follow: false } } : {}),
    };
}

export default async function StickerPackDetailPage({
    params,
    searchParams,
}: {
    params: Promise<{ packId: string }>;
    searchParams: Promise<{ purchase?: string }>;
}) {
    const t = await getTranslations("packDetail");
    const locale = await getLocale();
    const tCat = await getTranslations("stickerCategories");
    // 固定の候補に有るカテゴリだけ、言語の文言にする。それ以外は、そのまま出す
    const categoryLabel = (c: string) => (tCat.has(c) ? tCat(c) : c);
    const { packId } = await params;
    const { purchase } = await searchParams;
    const pack = await getStickerPackById(packId);

    if (!pack) {
        notFound();
    }

    const [creator, creatorPacks] = await Promise.all([
        getCreatorProfile(pack.creatorId),
        getStickerPacksByCreator(pack.creatorId),
    ]);
    const otherPacks = creatorPacks.filter((p) => p.id !== pack.id).slice(0, 3);
    const priceClass = pack.price === 0 ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400";
    const favoriteSlot = (
        <span className="shrink-0 w-12 h-12 flex items-center justify-center rounded-full border border-outline">
            <FavoriteButton packId={pack.id} />
        </span>
    );

    return (
        <div className="w-full pb-24">
            <div className="container mx-auto px-6 max-w-6xl">
                <PackViewTracker packId={pack.id} />

                {purchase === "success" && (
                    <div className="mb-6 rounded-m3-md border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-200 px-6 py-4 text-sm font-bold">
                        {t("s002")}
                    </div>
                )}
                {purchase === "cancel" && (
                    <div className="mb-6 rounded-m3-md border border-outline-variant bg-surface-container text-on-surface-variant px-6 py-4 text-sm">
                        {t("s003")}
                    </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] gap-8 lg:gap-14 items-start">
                    {/* 左: 画像 */}
                    <PackGallery stickers={pack.stickers} coverStickerId={pack.coverStickerId} packName={pack.name} />

                    {/* 右: 商品情報と購入（PCでは追従） */}
                    <div className="md:sticky md:top-28 flex flex-col gap-6">
                        <div>
                            {pack.category && (
                                <span className="text-xs font-bold tracking-widest text-on-surface-subtle mb-2 block">{categoryLabel(pack.category)}</span>
                            )}
                            <h1 className="text-2xl md:text-3xl font-bold text-on-surface tracking-wider">{pack.name}</h1>

                            {creator && (
                                <Link
                                    href={`/daidai-yokocho/creator/${pack.creatorId}`}
                                    className="mt-4 flex items-center gap-2 w-fit group"
                                >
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

                        <p className={`text-4xl font-bold ${priceClass} ${pack.price > 0 ? "embed-paid" : ""}`}>{formatPackPrice(pack.price, { free: t("free"), locale })}</p>

                        {/* 購入パネル */}
                        <div className={pack.price > 0 ? "embed-paid" : undefined}>
                            <PurchaseButton packId={pack.id} extra={favoriteSlot} />
                        </div>

                        <ul className="text-xs text-on-surface-subtle leading-relaxed list-disc pl-5 space-y-1">
                            <li>{t("s004")}</li>
                            <li>{t("s005")}</li>
                            {pack.price > 0 && <li>{t("minorNote")}</li>}
                        </ul>

                        {/* 商品情報 */}
                        <dl className="text-sm border-t border-outline-variant">
                            <div className="flex gap-4 py-3 border-b border-outline-variant">
                                <dt className="w-24 shrink-0 text-on-surface-subtle">{t("s006")}</dt>
                                <dd className="text-on-surface">{t("stickerCount", { count: pack.stickers.length })}</dd>
                            </div>
                            {pack.category && (
                                <div className="flex gap-4 py-3 border-b border-outline-variant">
                                    <dt className="w-24 shrink-0 text-on-surface-subtle">{t("s007")}</dt>
                                    <dd className="text-on-surface">{categoryLabel(pack.category)}</dd>
                                </div>
                            )}
                            {pack.createdAt && (
                                <div className="flex gap-4 py-3 border-b border-outline-variant">
                                    <dt className="w-24 shrink-0 text-on-surface-subtle">{t("s008")}</dt>
                                    <dd className="text-on-surface">
                                        {formatPackDate(pack.createdAt)}
                                        {pack.updatedAt && pack.updatedAt !== pack.createdAt && (
                                            <span className="text-outline">{t("lastUpdated", { date: formatPackDate(pack.updatedAt) })}</span>
                                        )}
                                    </dd>
                                </div>
                            )}
                            {pack.tags.length > 0 && (
                                <div className="flex gap-4 py-3 border-b border-outline-variant">
                                    <dt className="w-24 shrink-0 text-on-surface-subtle">{t("s009")}</dt>
                                    <dd className="text-on-surface-variant flex flex-wrap gap-x-3 gap-y-1">
                                        {pack.tags.map((tag) => (
                                            <span key={tag}>#{tag}</span>
                                        ))}
                                    </dd>
                                </div>
                            )}
                        </dl>

                        <div>
                            <button
                                disabled
                                className="text-xs text-outline cursor-not-allowed underline decoration-dotted"
                                title={t("s010")}
                            >
                                {t("s011")}
                            </button>
                        </div>
                    </div>
                </div>

                {/* このクリエイターの、ほかのぺったん */}
                {otherPacks.length > 0 && (
                    <section className="mt-20">
                        <h2 className="text-lg font-bold text-on-surface tracking-wider mb-6">{t("s012")}</h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                            {otherPacks.map((p) => (
                                <StickerPackCard key={p.id} pack={p} creator={creator} />
                            ))}
                        </div>
                    </section>
                )}
            </div>

        </div>
    );
}
