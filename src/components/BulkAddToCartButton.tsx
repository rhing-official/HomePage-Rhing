"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { addManyToCart, selectAddableToCart, type AddManyResult } from "@/lib/cart";
import type { StickerPack } from "@/lib/stickerPacks";
import { useCart } from "@/components/CartProvider";
import Button from "@/components/ui/Button";
import { flyToChip } from "@/lib/flyToChip";
import { freezeChipCount } from "@/lib/chipCount";

// 表示中のぺったんを、まとめてカートに追加するボタン（入手はカートのページで行う）
export default function BulkAddToCartButton({ packs, label }: { packs: StickerPack[]; label: string }) {
    const t = useTranslations("bulkAddToCart");
    const router = useRouter();
    const pathname = usePathname();
    const { user, authReady, ids, cartReady } = useCart();
    const [count, setCount] = useState<number | null>(null);
    const [running, setRunning] = useState(false);
    const [result, setResult] = useState<AddManyResult | null>(null);

    // カートに追加できる件数（入手済み・自分の出品・カート済みを除く）
    useEffect(() => {
        if (!authReady) return;
        if (!user) {
            setCount(packs.length);
            return;
        }
        // カートを読み込む前の件数は、仮のもの。ここで数えると、後で件数が変わって、ボタンが出入りする
        if (!cartReady) {
            setCount(null);
            return;
        }
        let cancelled = false;
        selectAddableToCart(packs, user.uid, ids).then((r) => {
            if (!cancelled) setCount(r.addable.length);
        });
        return () => {
            cancelled = true;
        };
    }, [authReady, user, cartReady, packs, ids]);

    const handleClick = async (e: React.MouseEvent) => {
        const button = e.currentTarget;
        // 件数が分かる前は、何もしない。ログインの確認が済んでいないと、ログイン中でも、ログインの画面へ移ってしまう
        if (count === null) return;
        if (!user) {
            router.push(`/login?redirect=${encodeURIComponent(pathname)}`);
            return;
        }
        setRunning(true);
        setResult(null);
        // 点が着くまで、チップの件数を増やさない
        const release = freezeChipCount("cart");
        try {
            const r = await addManyToCart(packs, user.uid, ids);
            setResult(r);
            if (r.added > 0) flyToChip(button, "cart", release);
            else release();
        } catch {
            release();
            setResult({ added: 0, skippedOwned: 0, skippedInCart: 0, skippedOwnPack: 0, skippedOverLimit: -1 });
        } finally {
            setRunning(false);
        }
    };

    // 件数が分かる前も、ボタンは、ページと同時に出す。件数を待つと、ボタンが遅れて現れる。
    // 仮の件数は、表示中の全件。未ログインなら、そのまま正しい。見た目が変わらないよう、disabled にはしない
    // ログイン中で件数が未確定の間は、仮の件数を見せない（0件と分かると消えて、一瞬だけ出るため）。場所だけ確保する
    const hidden = count === null && !!user;
    const shownCount = count ?? packs.length;
    if (shownCount === 0 && !result) return null;

    const failed = result?.skippedOverLimit === -1;

    return (
        <div className="flex flex-col items-start gap-2">
            {shownCount > 0 && (
                <div className={hidden ? "invisible" : undefined} aria-hidden={hidden || undefined}>
                    <Button variant="filled" onClick={handleClick} disabled={running || hidden} aria-busy={count === null}>
                        {running ? t("s001") : t("runningLabel", { label, count: shownCount })}
                    </Button>
                </div>
            )}
            {result && !running && (
                <>
                    <p className="text-sm text-on-surface-variant" role="status">
                        {failed ? (
                            t("s002")
                        ) : (
                            <>
                                {t("addedN", { n: result.added })}
                                {result.skippedOverLimit > 0 && t("overLimit", { n: result.skippedOverLimit })}
                            </>
                        )}
                    </p>
                    {!failed && (
                        <Button href="/daidai-yokocho/cart" variant="outlined">
                            {t("s003")}
                        </Button>
                    )}
                </>
            )}
        </div>
    );
}
