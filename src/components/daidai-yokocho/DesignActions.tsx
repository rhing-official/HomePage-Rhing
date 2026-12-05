"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { Check } from "lucide-react";
import { auth, onAuthStateChanged, type User } from "@/lib/firebaseAuth";
import { addToDesignList, isInDesignList, removeFromDesignList } from "@/lib/designLists";
import { isThemePackOwned } from "@/lib/themePackReview";
import { useCart } from "@/components/CartProvider";
import WipeIcon from "@/components/ui/WipeIcon";
import { flyFromChip, flyToChip } from "@/lib/flyToChip";
import { freezeChipCount } from "@/lib/chipCount";

type Fav = "loading" | "favorited" | "not-favorited";
type Own = "loading" | "owned" | "notOwned";

// 意匠のお気に入りとカートのボタン。ぺったんの StickerPackCardActions（カード）と FavoriteButton（詳細）に揃える。
// variant="card": カードのサムネイル右上に重ねる小さな丸。カード全体が<Link>なので、クリックは遷移に巻き込まない
// variant="detail": 詳細ページの取得ボタンの隣に並べる大きめのボタン
export default function DesignActions({
    packId,
    status = "approved",
    variant,
}: {
    packId: string;
    status?: string;
    variant: "card" | "detail";
}) {
    const t = useTranslations("designActions");
    const router = useRouter();
    const cart = useCart();
    const [user, setUser] = useState<User | null>(null);
    const [authReady, setAuthReady] = useState(false);
    const [favState, setFav] = useState<Fav>("loading");
    const [ownState, setOwn] = useState<Own>("loading");
    const fav: Fav = authReady && !user ? "not-favorited" : favState;
    const own: Own = authReady && !user ? "notOwned" : ownState;

    useEffect(() => onAuthStateChanged(auth, (u) => {
        setUser(u);
        setAuthReady(true);
    }), []);

    useEffect(() => {
        if (!authReady || !user) return;
        let cancelled = false;
        isInDesignList(user.uid, "favoriteDesigns", packId).then((v) => !cancelled && setFav(v ? "favorited" : "not-favorited"));
        isThemePackOwned(user.uid, packId)
            .then((v) => !cancelled && setOwn(v ? "owned" : "notOwned"))
            .catch(() => !cancelled && setOwn("notOwned"));
        return () => {
            cancelled = true;
        };
    }, [authReady, user, packId]);

    const loginPath = `/login?redirect=${encodeURIComponent(`/daidai-yokocho/designs/${packId}`)}`;
    const inCart = cart.hasDesign(packId);
    // 公開中でない意匠は、新しくカートに入れられない（入っているものは外せる）
    const canAddToCart = status === "approved" && own === "notOwned";

    const toggleFavorite = async (e: React.MouseEvent) => {
        const button = e.currentTarget; // await の後では、取れなくなる
        if (variant === "card") {
            e.preventDefault();
            e.stopPropagation();
        }
        if (!user) {
            router.push(loginPath);
            return;
        }
        // 失敗したとき（通信の失敗等）は、表示を元に戻す
        const before = fav;
        // 追加は、点が着くまで、解除は、点が飛び立つまで、チップの件数を変えない
        const release = freezeChipCount("favorite");
        try {
            if (before === "favorited") {
                setFav("not-favorited");
                await removeFromDesignList(user.uid, "favoriteDesigns", packId);
                flyFromChip(button, "favorite", release);
            } else {
                setFav("favorited");
                await addToDesignList(user.uid, "favoriteDesigns", packId);
                flyToChip(button, "favorite", release);
            }
        } catch {
            setFav(before);
            release();
        }
    };

    const toggleCart = async (e: React.MouseEvent) => {
        const button = e.currentTarget;
        if (variant === "card") {
            e.preventDefault();
            e.stopPropagation();
        }
        if (!user) {
            router.push(loginPath);
            return;
        }
        // カートに入っている時は、もう一度押すと、カートから外す（お気に入りと同じ）
        // 追加は、点が着くまで、外すのは、点が飛び立つまで、チップの件数を変えない
        if (inCart) {
            const release = freezeChipCount("cart");
            await cart.removeDesign(packId);
            flyFromChip(button, "cart", release);
            return;
        }
        if (!canAddToCart) return;
        const release = freezeChipCount("cart");
        if ((await cart.addDesign(packId)).ok) flyToChip(button, "cart", release);
        else release();
    };

    if (!authReady || fav === "loading" || own === "loading") return null;

    const favLabel = fav === "favorited" ? t("s001") : t("s002");
    const cartLabel = own === "owned" ? t("s003") : inCart ? t("s004") : t("s005");
    const cartDisabled = own === "owned" || (!inCart && !canAddToCart && !!user);

    if (variant === "card") {
        const round =
            "p-2 rounded-full bg-surface-container-lowest/80 backdrop-blur-sm shadow-sm border border-glass-edge/70 hover:bg-surface-container-lowest/95 transition-colors disabled:cursor-not-allowed disabled:opacity-60";
        return (
            <div className="absolute top-2 right-2 flex gap-2">
                <button type="button" onClick={toggleFavorite} aria-label={favLabel} className={round}>
                    <WipeIcon kind="heart" on={fav === "favorited"} className="w-4 h-4" />
                </button>
                <button type="button" onClick={toggleCart} disabled={cartDisabled} aria-label={cartLabel} className={round}>
                    {own === "owned" ? (
                        <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                        <WipeIcon kind="cart" on={inCart} className="w-4 h-4" />
                    )}
                </button>
            </div>
        );
    }

    const flat = "p-3 rounded-full border border-outline-variant bg-surface-container-lowest hover:bg-surface-container transition disabled:cursor-not-allowed disabled:opacity-50";
    return (
        <div className="flex gap-3">
            <button type="button" onClick={toggleFavorite} aria-label={favLabel} aria-pressed={fav === "favorited"} className={flat}>
                <WipeIcon kind="heart" on={fav === "favorited"} className="w-6 h-6" />
            </button>
            <button type="button" onClick={toggleCart} disabled={cartDisabled} aria-label={cartLabel} className={flat}>
                {own === "owned" ? (
                    <Check className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                ) : (
                    <WipeIcon kind="cart" on={inCart} className="w-6 h-6" />
                )}
            </button>
        </div>
    );
}
