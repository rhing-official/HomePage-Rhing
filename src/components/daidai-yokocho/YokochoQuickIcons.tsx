"use client";

import { useEffect, useLayoutEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Link } from "@/i18n/navigation";
import { Heart, ShoppingCart } from "lucide-react";
import { useCart } from "@/components/CartProvider";
import { publishChipCount, useShownChipCount } from "@/lib/chipCount";
import { HEADER_BAR_SLOT_ID, useHeaderBarMerged } from "@/lib/usePhonePortrait";

// アカウントのメニュー（DaidaiYokochoMenu）の、バーの中の、アカウントのボタンの左に有る場所の id。
// カートとお気に入りは、daidai横丁の中でだけ、CartProvider の下で動かす必要が有る。そのため、メニュー本体（全てのページに有る）とは別に、
// daidai横丁のレイアウトから、この場所へ、ポータルで入れる。
export const ACCOUNT_CHIPS_SLOT_ID = "account-chips-slot";

// お気に入り・カートのバーの中の、1つ分のボタン
export const quickIconClass =
    "flex items-center justify-center w-12 h-12 hover:bg-surface-container-lowest/90 transition-colors duration-300";

// 横丁へ入る時と、出る時の、横への滑り。幅は、グリッドの列の 0fr と 1fr の間で動かす（DaidaiYokochoMenu.tsx のバーの滑りと同じ作り）。
const SLIDE_MS = 1050;
const SLIDE_EASING = "cubic-bezier(0.2, 0, 0, 1)";

function SlidingChips({ slot, merged, children }: { slot: HTMLElement; merged: boolean; children: ReactNode }) {
    const wrapRef = useRef<HTMLDivElement>(null);
    const mergedRef = useRef(merged);
    // 描画の最中には、ref を書かない。下の2つの効果より先に、毎回の描画の後で、書き込む
    useLayoutEffect(() => {
        mergedRef.current = merged;
    });

    useLayoutEffect(() => {
        const wrap = wrapRef.current;
        if (!wrap || !mergedRef.current) return;
        const inner = wrap.firstElementChild as HTMLElement | null;
        if (inner) inner.style.overflow = "hidden";
        const anim = wrap.animate(
            [
                { gridTemplateColumns: "0fr", opacity: 0, transform: "translateX(32px)" },
                { gridTemplateColumns: "1fr", opacity: 1, transform: "translateX(0)" },
            ],
            { duration: SLIDE_MS, easing: SLIDE_EASING },
        );
        const done = () => {
            if (inner) inner.style.overflow = "";
        };
        anim.onfinish = done;
        anim.oncancel = done;
    }, [slot]);

    useLayoutEffect(() => {
        const mountedAt = performance.now();
        const wrap = wrapRef.current;
        return () => {
            // 開発モードの StrictMode は、描画の直後に、片付けを試しに呼ぶ。本当に消える時だけ、複製を残す
            if (performance.now() - mountedAt < 100) return;
            if (!wrap || !mergedRef.current) return;
            const ghost = wrap.cloneNode(true) as HTMLElement;
            ghost.setAttribute("aria-hidden", "true");
            ghost.setAttribute("inert", "");
            const inner = ghost.firstElementChild as HTMLElement | null;
            if (inner) inner.style.overflow = "hidden";
            slot.insertBefore(ghost, wrap);
            const anim = ghost.animate(
                [
                    { gridTemplateColumns: "1fr", opacity: 1, transform: "translateX(0)" },
                    { gridTemplateColumns: "0fr", opacity: 0, transform: "translateX(32px)" },
                ],
                { duration: SLIDE_MS, easing: SLIDE_EASING, fill: "forwards" },
            );
            anim.onfinish = () => ghost.remove();
            anim.oncancel = () => ghost.remove();
        };
    }, [slot]);

    return (
        <div ref={wrapRef} className="grid grid-cols-[1fr]">
            <div className="flex min-w-0 items-center">{children}</div>
        </div>
    );
}

// ログイン中の、お気に入りとカートのチップ。daidai横丁のレイアウトの中に置く
export default function YokochoQuickIcons() {
    const { user, totalCount: realCartCount, favoriteCount: realFavoriteCount } = useCart();
    // 追加した分の件数は、点がチップに着くまで、表示に含めない（lib/chipCount.ts）
    useEffect(() => publishChipCount("cart", realCartCount), [realCartCount]);
    useEffect(() => publishChipCount("favorite", realFavoriteCount), [realFavoriteCount]);
    const cartCount = useShownChipCount("cart");
    const favoriteCount = useShownChipCount("favorite");

    const slot = useSyncExternalStore(
        () => () => {},
        () => document.getElementById(ACCOUNT_CHIPS_SLOT_ID),
        () => null,
    );
    const headerSlot = useSyncExternalStore(
        () => () => {},
        () => document.getElementById(HEADER_BAR_SLOT_ID),
        () => null,
    );
    const merged = useHeaderBarMerged(headerSlot);

    if (!user || !slot) return null;

    const dividerClass = merged ? "block h-6 w-px bg-outline/80" : "block h-px w-6 md:h-6 md:w-px bg-outline/80";
    return createPortal(
        <SlidingChips slot={slot} merged={merged}>
            <Link
                href="/daidai-yokocho/favorites"
                data-fly-target="favorite"
                aria-label={favoriteCount > 0 ? `お気に入り（${favoriteCount}件）` : "お気に入り"}
                className={`relative ${quickIconClass} ${merged ? "rounded-full" : ""}`}
            >
                <Heart className="w-5 h-5 text-on-surface-variant" />
                {favoriteCount > 0 && (
                    <span data-fly-badge className="pointer-events-none absolute top-1 right-1 min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                        {favoriteCount}
                    </span>
                )}
            </Link>
            <span aria-hidden className={dividerClass} />
            <Link
                href="/daidai-yokocho/cart"
                data-fly-target="cart"
                aria-label={cartCount > 0 ? `カート（${cartCount}件）` : "カート"}
                className={`relative ${quickIconClass} ${merged ? "rounded-full" : ""}`}
            >
                <ShoppingCart className="w-5 h-5 text-on-surface-variant" />
                {cartCount > 0 && (
                    <span data-fly-badge className="pointer-events-none absolute top-1 right-1 min-w-4 h-4 px-1 rounded-full bg-primary text-on-primary text-[10px] font-bold flex items-center justify-center">
                        {cartCount}
                    </span>
                )}
            </Link>
            <span aria-hidden className={dividerClass} />
        </SlidingChips>,
        slot,
    );
}
