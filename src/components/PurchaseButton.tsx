"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { useRouter } from "@/i18n/navigation";
import { ShoppingCart } from "lucide-react";
import { auth, onAuthStateChanged, type User } from "@/lib/firebaseAuth";
import { isPackOwnedByUser } from "@/lib/stickerPacks";
import { createCheckoutSession } from "@/lib/firebaseFunctions";
import { PACKS_OWNED_EVENT } from "@/lib/bulkAcquire";
import { useCart } from "@/components/CartProvider";
import { flyFromChip, flyToChip } from "@/lib/flyToChip";
import { freezeChipCount } from "@/lib/chipCount";

type Status = "loading" | "owned" | "purchasable";

// extra: カートに追加の隣に置く部品（お気に入りのハートなど）
export default function PurchaseButton({ packId, extra }: { packId: string; extra?: ReactNode }) {
    const t = useTranslations("purchaseButton");
    const router = useRouter();
    const [user, setUser] = useState<User | null>(null);
    const [authReady, setAuthReady] = useState(false);
    const [status, setStatus] = useState<Status>("loading");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => onAuthStateChanged(auth, (u) => {
        setUser(u);
        setAuthReady(true);
    }), []);

    useEffect(() => {
        if (!authReady) return;
        if (!user) {
            setStatus("purchasable");
            return;
        }
        let cancelled = false;
        isPackOwnedByUser(user.uid, packId).then((owned) => {
            if (!cancelled) setStatus(owned ? "owned" : "purchasable");
        });
        return () => {
            cancelled = true;
        };
    }, [authReady, user, packId]);

    // 一括入手（BulkAcquireButton）で入手済みになったら、表示を更新する
    useEffect(() => {
        const onOwned = (e: Event) => {
            const ids = (e as CustomEvent<{ packIds: string[] }>).detail?.packIds ?? [];
            if (ids.includes(packId)) setStatus("owned");
        };
        window.addEventListener(PACKS_OWNED_EVENT, onOwned);
        return () => window.removeEventListener(PACKS_OWNED_EVENT, onOwned);
    }, [packId]);

    const cart = useCart();
    const inCart = cart.has(packId);
    const handleCartClick = async (e: React.MouseEvent) => {
        const button = e.currentTarget;
        if (!user) {
            router.push(`/login?redirect=${encodeURIComponent(`/daidai-yokocho/${packId}`)}`);
            return;
        }
        setError(null);
        // カートに入っている時は、もう一度押すと、カートから外す（お気に入りと同じ）
        // 追加は、点が着くまで、外すのは、点が飛び立つまで、チップの件数を変えない
        const release = freezeChipCount("cart");
        if (inCart) {
            await cart.remove(packId);
            flyFromChip(button, "cart", release);
            return;
        }
        const r = await cart.add(packId);
        if (!r.ok) {
            release();
            setError(r.reason === "limit" ? t("s001") : t("s002"));
        } else flyToChip(button, "cart", release);
    };

    const handleClick = async () => {
        if (!user) {
            router.push(`/login?redirect=${encodeURIComponent(`/daidai-yokocho/${packId}`)}`);
            return;
        }
        setError(null);
        setSubmitting(true);
        try {
            const result = await createCheckoutSession({ packId, origin: window.location.origin });
            if (result.url) {
                window.location.href = result.url;
                return;
            }
            if (result.granted) {
                setStatus("owned");
                router.refresh();
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : t("s003"));
        } finally {
            setSubmitting(false);
        }
    };

    if (!authReady || status === "loading") {
        return (
            <button disabled className="w-full bg-outline-variant text-outline px-8 py-3.5 rounded-full cursor-not-allowed">
                {t("s004")}
            </button>
        );
    }

    if (status === "owned") {
        return (
            <div className="flex items-center gap-2">
                <span className="flex-1 text-center bg-primary-container text-on-primary-container border border-primary/30 px-8 py-3.5 rounded-full font-bold">
                    {t("s005")}
                </span>
                {extra}
            </div>
        );
    }

    const getButton = (
        <button
            onClick={handleClick}
            disabled={submitting}
            className="w-full bg-primary text-on-primary px-8 py-3.5 rounded-full font-bold tracking-wider hover:bg-primary/90 hover:shadow-elevation-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
            {submitting ? t("s006") : t("s007")}
        </button>
    );

    const cartButton = (
        <button
            onClick={handleCartClick}
            aria-label={inCart ? t("s008") : t("s009")}
            className={`inline-flex items-center justify-center gap-2 flex-1 px-6 py-3 rounded-full border font-bold transition ${
                inCart
                    ? "border-primary bg-primary-container text-on-primary-container"
                    : "border-primary/50 text-primary-text hover:bg-primary-container/60"
            }`}
        >
            <ShoppingCart className="w-5 h-5" />
            {inCart ? t("s008") : t("s009")}
        </button>
    );

    return (
        <div className="flex flex-col gap-3 w-full">
            {getButton}
            <div className="flex items-center gap-2">
                {cartButton}
                {extra}
            </div>
            {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
        </div>
    );
}
