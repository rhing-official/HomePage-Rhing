"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Heart } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { auth, onAuthStateChanged, type User } from "@/lib/firebaseAuth";
import { isPackFavorited, addFavoritePack, removeFavoritePack } from "@/lib/favorites";
import WipeIcon from "@/components/ui/WipeIcon";
import { flyFromChip, flyToChip } from "@/lib/flyToChip";
import { freezeChipCount } from "@/lib/chipCount";

type Status = "loading" | "favorited" | "not-favorited";

export default function FavoriteButton({ packId }: { packId: string }) {
    const t = useTranslations("favoriteButton");
    const router = useRouter();
    const [user, setUser] = useState<User | null>(null);
    const [authReady, setAuthReady] = useState(false);
    const [status, setStatus] = useState<Status>("loading");
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => onAuthStateChanged(auth, (u) => {
        setUser(u);
        setAuthReady(true);
    }), []);

    useEffect(() => {
        if (!authReady) return;
        if (!user) {
            setStatus("not-favorited");
            return;
        }
        let cancelled = false;
        isPackFavorited(user.uid, packId).then((favorited) => {
            if (!cancelled) setStatus(favorited ? "favorited" : "not-favorited");
        });
        return () => {
            cancelled = true;
        };
    }, [authReady, user, packId]);

    const handleClick = async (e: React.MouseEvent) => {
        const button = e.currentTarget;
        if (!user) {
            router.push(`/login?redirect=${encodeURIComponent(`/daidai-yokocho/${packId}`)}`);
            return;
        }
        setSubmitting(true);
        // 追加は、点が着くまで、解除は、点が飛び立つまで、チップの件数を変えない
        const release = freezeChipCount("favorite");
        try {
            if (status === "favorited") {
                await removeFavoritePack(user.uid, packId);
                setStatus("not-favorited");
                flyFromChip(button, "favorite", release);
            } else {
                await addFavoritePack(user.uid, packId);
                setStatus("favorited");
                flyToChip(button, "favorite", release);
            }
        } catch {
            // 失敗したとき（通信の失敗等）は、表示を変えない
            release();
        } finally {
            setSubmitting(false);
        }
    };

    // 記号（ハート）だけで状態が分かるようにする。文字は出さず、読み上げ用のラベルだけ付ける
    if (!authReady || status === "loading") {
        return (
            <button disabled aria-label={t("s001")} className="p-2 rounded-full text-outline cursor-not-allowed">
                <Heart className="w-6 h-6" />
            </button>
        );
    }

    const favorited = status === "favorited";
    return (
        <button
            onClick={handleClick}
            disabled={submitting}
            aria-label={favorited ? t("s002") : t("s003")}
            aria-pressed={favorited}
            className="p-2 rounded-full transition hover:bg-surface-container-high disabled:opacity-50 disabled:cursor-not-allowed"
        >
            <WipeIcon kind="heart" on={favorited} className="w-6 h-6" />
        </button>
    );
}
