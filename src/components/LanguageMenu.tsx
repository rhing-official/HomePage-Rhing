"use client";

import { useEffect, useRef, useState } from "react";
import { Languages } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { switchLocale } from "@/i18n/switchLocale";
import { routing, type Locale } from "@/i18n/routing";
import { LANGUAGE_LABELS } from "@/components/LanguageSwitcher";

/**
 * ヘッダーの言語の切り替え。ThemeToggle と同じ丸いボタンで、押すと、言語の一覧が開く。
 * placement は、一覧を開く向き。バーの中は下へ、画面の下に有るサイドメニューは上へ開く。
 */
export default function LanguageMenu({ className = "", placement = "down" }: { className?: string; placement?: "down" | "up" }) {
    const t = useTranslations("header");
    const locale = useLocale();
    const pathname = usePathname();
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    // 押している間（押したまま一覧へ動かし、離した所の言語を選ぶ操作）
    const [pressing, setPressing] = useState(false);
    const [dragOver, setDragOver] = useState<Locale | null>(null);
    // 押した時に、一覧が既に開いていたか。押して離しただけ（クリック）の時に、開閉を決めるのに使う
    const wasOpenRef = useRef(false);

    const localeAt = (x: number, y: number): Locale | null => {
        const el = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-locale]");
        return (el?.dataset.locale as Locale | undefined) ?? null;
    };

    // 押している間だけ、離した位置の言語を追う。離した所が言語なら選び、ボタンの上なら開いたままにし、それ以外なら閉じる
    useEffect(() => {
        if (!pressing) return;
        const onMove = (e: PointerEvent) => setDragOver(localeAt(e.clientX, e.clientY));
        const onUp = (e: PointerEvent) => {
            setPressing(false);
            setDragOver(null);
            const code = localeAt(e.clientX, e.clientY);
            if (code) {
                setOpen(false);
                if (code !== locale) switchLocale(router.replace, pathname, code);
                return;
            }
            const onButton = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-language-button]");
            if (!onButton) setOpen(false);
        };
        const onCancel = () => {
            setPressing(false);
            setDragOver(null);
        };
        document.addEventListener("pointermove", onMove);
        document.addEventListener("pointerup", onUp);
        document.addEventListener("pointercancel", onCancel);
        return () => {
            document.removeEventListener("pointermove", onMove);
            document.removeEventListener("pointerup", onUp);
            document.removeEventListener("pointercancel", onCancel);
        };
    }, [pressing, locale, pathname, router]);

    useEffect(() => {
        if (!open) return;
        const onPointerDown = (e: PointerEvent) => {
            if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
        };
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") setOpen(false);
        };
        document.addEventListener("pointerdown", onPointerDown);
        document.addEventListener("keydown", onKeyDown);
        return () => {
            document.removeEventListener("pointerdown", onPointerDown);
            document.removeEventListener("keydown", onKeyDown);
        };
    }, [open]);

    return (
        <div ref={rootRef} className="relative" data-no-drawer-swipe>
            <button
                type="button"
                aria-label={t("language")}
                aria-haspopup="menu"
                aria-expanded={open}
                data-language-button
                onPointerDown={(e) => {
                    if (e.button !== 0) return;
                    wasOpenRef.current = open;
                    if (!open) setOpen(true);
                    setPressing(true);
                }}
                onClick={(e) => {
                    // マウス・タッチは、押した時に開いている。一覧が開いていた時に押して離したなら、閉じる。キーボード（detail が0）は、開閉を切り替える
                    if (e.detail === 0) setOpen((v) => !v);
                    else if (wasOpenRef.current) setOpen(false);
                }}
                style={{ touchAction: "none" }} // タッチで押したまま動かした時に、スクロールへ奪われないように
                className={`flex h-10 w-10 items-center justify-center rounded-full text-on-surface ${className}`}
            >
                <Languages className="h-5 w-5" aria-hidden />
            </button>
            {open && (
                <ul
                    role="menu"
                    className={`absolute z-[70] min-w-36 rounded-2xl border border-outline-variant/60 bg-surface/95 p-1 shadow-elevation-3 backdrop-blur-md ${
                        placement === "up" ? "bottom-full mb-2 left-0" : "top-full mt-2 right-0"
                    }`}
                >
                    {routing.locales.map((code) => (
                        <li key={code} role="none">
                            <button
                                type="button"
                                role="menuitemradio"
                                aria-checked={code === locale}
                                lang={code}
                                data-locale={code}
                                onClick={() => {
                                    setOpen(false);
                                    switchLocale(router.replace, pathname, code);
                                }}
                                className={`w-full rounded-xl px-4 py-2 text-left text-sm transition-colors hover:bg-primary-container/60 ${
                                    code === locale ? "font-black text-primary-text underline underline-offset-4" : "font-bold text-on-surface-variant"
                                } ${dragOver === code ? "bg-primary-container/60" : ""}`}
                            >
                                {LANGUAGE_LABELS[code]}
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
