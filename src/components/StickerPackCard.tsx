import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { StickerPack } from "@/lib/stickerPacks";
import { formatPackPrice, getPackCover } from "@/lib/stickerPacks";
import type { CreatorProfile } from "@/lib/creatorProfiles";
import StickerPackCardActions from "@/components/StickerPackCardActions";
import LoadingImage from "@/components/LoadingImage";
import { Skeleton } from "@/components/Skeleton";

export default function StickerPackCard({
    pack,
    creator,
}: {
    pack: StickerPack;
    // undefined: クリエイター情報を取得中（スケルトン表示）
    // null: creatorProfilesが存在しない（非表示）
    creator?: CreatorProfile | null;
}) {
    // ぺったんの代表（出品者が選んだぺったん。未設定なら先頭）
    const cover = getPackCover(pack);
    const t = useTranslations("stickerPackCard");
    const locale = useLocale();

    return (
        // カード全体を単一の<Link>にすると、クリエイター行を別リンクとして
        // 入れ子にできない（<a>の中に<a>はHTML的に無効）ため、外枠は<div>にし
        // 「画像・ぺったん名」への遷移リンクと「クリエイター」への遷移リンクを
        // 兄弟要素として分ける。
        <div className="group flex flex-col bg-surface-container-lowest border border-outline-variant shadow-sm hover:shadow-xl hover:shadow-blue-300/15 transition-all duration-300 overflow-hidden rounded-2xl">
            <Link href={`/daidai-yokocho/${pack.id}`} className="flex flex-col">
                <div className="relative w-full aspect-[4/3] bg-surface-container-lowest flex items-center justify-center overflow-hidden">
                    {cover?.imageUrl ? (
                        <LoadingImage
                            src={cover.imageUrl}
                            alt={pack.name}
                            className="w-full h-full object-contain p-4 transition-transform duration-500 group-hover:scale-105"
                        />
                    ) : (
                        <span className="text-outline text-sm">No Image</span>
                    )}
                    <StickerPackCardActions packId={pack.id} />
                </div>
                {/* 価格を一番上、その下にぺったん名。左端を揃える */}
                <div className="px-6 pt-3 flex flex-col gap-1">
                    <span className={`text-sm font-bold whitespace-nowrap ${pack.price === 0 ? "" : "embed-paid"} ${pack.price === 0 ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400"}`}>
                        {formatPackPrice(pack.price, { free: t("free"), locale })}
                    </span>
                    <h2 className="text-base font-bold text-on-surface group-hover:text-blue-600 transition-colors truncate">
                        {pack.name}
                    </h2>
                </div>
            </Link>

            <div className="px-6 pt-2 pb-6 flex flex-col gap-3">
                {creator === undefined ? (
                    <div className="flex items-center gap-2">
                        <Skeleton className="w-5 h-5 -ml-0.5 rounded-full" />
                        <Skeleton className="h-3 w-16 rounded-full" />
                    </div>
                ) : creator ? (
                    <Link
                        href={`/daidai-yokocho/creator/${creator.userId}`}
                        className="group/creator flex items-center gap-2 min-w-0 w-fit"
                    >
                        {creator.iconUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                                src={creator.iconUrl}
                                alt=""
                                className="w-5 h-5 -ml-0.5 rounded-full object-cover shrink-0 border border-glass-edge/80"
                            />
                        ) : (
                            <div className="w-5 h-5 -ml-0.5 rounded-full bg-outline-variant shrink-0" />
                        )}
                        <span className="text-xs text-on-surface-subtle group-hover/creator:text-blue-600 transition-colors truncate">
                            {creator.nickname ?? (creator.rhingSeed && `@${creator.rhingSeed}`)}
                        </span>
                    </Link>
                ) : null}

                {(pack.category || pack.tags.length > 0) && (
                    <div className="flex flex-wrap gap-2">
                        {pack.category && (
                            <span className="text-[10px] font-bold bg-primary-container text-on-primary-container px-3 py-1 rounded-full uppercase tracking-wider">
                                {pack.category}
                            </span>
                        )}
                        {pack.tags.map((tag) => (
                            <span key={tag} className="text-[10px] text-outline px-2 py-1">
                                #{tag}
                            </span>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
