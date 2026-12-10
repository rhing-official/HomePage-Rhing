"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { usePathname, useRouter } from "@/i18n/navigation";
import { addManyDesignsToCart, selectAddableDesigns, type AddManyDesignsResult } from "@/lib/designLists";
import type { PublicThemePack } from "@/lib/themePackReview";
import { useCart } from "@/components/CartProvider";
import Button from "@/components/ui/Button";
import { flyToChip } from "@/lib/flyToChip";
import { freezeChipCount } from "@/lib/chipCount";

// 表示中の意匠を、まとめてカートに追加するボタン（取得はカートのページで行う）。
// ぺったんの BulkAddToCartButton と同じ作り
export default function BulkAddDesignsButton({ packs, label }: { packs: PublicThemePack[]; label: string }) {
    const t = useTranslations("bulkAddDesigns");
    const router = useRouter();
    const pathname = usePathname();
    const { user, authReady, designIds } = useCart();
    const [count, setCount] = useState<number | null>(null);
    const [running, setRunning] = useState(false);
    const [result, setResult] = useState<AddManyDesignsResult | null>(null);

    // カートに追加できる件数（取得済み・カート済みを除く）
    useEffect(() => {
        if (!authReady) return;
        if (!user) {
            setCount(packs.length);
            return;
        }
        let cancelled = false;
        selectAddableDesigns(packs, user.uid, designIds)
            .then((r) => !cancelled && setCount(r.addable.length))
            .catch(() => !cancelled && setCount(0));
        return () => {
            cancelled = true;
        };
    }, [authReady, user, packs, designIds]);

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
            const r = await addManyDesignsToCart(packs, user.uid, designIds);
            setResult(r);
            if (r.added > 0) flyToChip(button, "cart", release);
            else release();
        } catch {
            release();
            setResult({ added: 0, skippedOwned: 0, skippedInCart: 0, skippedOverLimit: -1 });
        } finally {
            setRunning(false);
        }
    };

    // 件数が分かる前も、ボタンは、ページと同時に出す。件数を待つと、ボタンが遅れて現れる。
    // 仮の件数は、表示中の全件。未ログインなら、そのまま正しい。見た目が変わらないよう、disabled にはしない
    const shownCount = count ?? packs.length;
    if (shownCount === 0 && !result) return null;

    const failed = result?.skippedOverLimit === -1;

    return (
        <div className="flex flex-col items-start gap-2">
            {shownCount > 0 && (
                <Button variant="filled" onClick={handleClick} disabled={running} aria-busy={count === null}>
                    {running ? t("s001") : t("runningLabel", { label, count: shownCount })}
                </Button>
            )}
            {result && !running && (
                <p className="text-sm text-on-surface-variant" role="status">
                    {failed ? (
                        t("s002")
                    ) : (
                        <>
                            {t("addedN", { n: result.added })}
                            {result.skippedOverLimit > 0 && t("overLimit", { n: result.skippedOverLimit })}
                            {" "}
                            <Link href="/daidai-yokocho/cart" className="text-blue-600 dark:text-blue-400 hover:underline">
                                {t("s003")}
                            </Link>
                        </>
                    )}
                </p>
            )}
        </div>
    );
}
