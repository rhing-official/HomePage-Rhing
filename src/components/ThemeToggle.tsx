"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { useTranslations } from "next-intl";
import { setPreference, subscribeTheme } from "@/lib/theme";

/**
 * 表示のテーマの切り替え。押すと、ライトとダークが、その場で入れ替わる。
 * まだ選んでいない間は、OSの設定に従い（lib/theme.ts）、押した瞬間の表示が、このブラウザに保存される。
 * アイコンは、今の表示（OSの設定に従っている間も含む）に合わせる。
 */
export default function ThemeToggle({ className = "" }: { className?: string }) {
    const t = useTranslations("header");
    // 押した時の切り替えと、読み上げのラベルだけ、状態から決める。
    // アイコンは、状態ではなく、CSS（dark:）で出し分ける。サーバーの描画は、状態を知らず、ライトとして描かれるため、
    // 状態でアイコンを決めると、ダークでリロードした時に、一瞬だけ、ライトのアイコン（太陽）が見える。
    // <html> の dark クラスは、描画の前に付く（layout.tsx の THEME_INIT_SCRIPT）ので、CSS なら、最初の描画から、合う
    const dark = useSyncExternalStore(subscribeTheme, () => document.documentElement.classList.contains("dark"), () => false);

    return (
        <button
            type="button"
            aria-label={dark ? t("themeToLight") : t("themeToDark")}
            onClick={() => setPreference(dark ? "light" : "dark")}
            className={`flex h-10 w-10 items-center justify-center rounded-full text-on-surface ${className}`}
        >
            <Sun className="h-5 w-5 dark:hidden" aria-hidden />
            <Moon className="hidden h-5 w-5 dark:block" aria-hidden />
        </button>
    );
}
