"use client";

import { useLocale } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { switchLocale } from "@/i18n/switchLocale";
import { routing, type Locale } from "@/i18n/routing";

// 言語の自称。どの言語で表示していても、同じ表記で出す
export const LANGUAGE_LABELS: Record<Locale, string> = {
    ja: "日本語",
    en: "English",
    fr: "Français",
};

export default function LanguageSwitcher({ label }: { label: string }) {
    const locale = useLocale();
    const pathname = usePathname();
    const router = useRouter();

    return (
        <div role="group" aria-label={label} className="flex flex-wrap items-center gap-x-4 gap-y-2">
            {routing.locales.map((code) => (
                <button
                    key={code}
                    type="button"
                    lang={code}
                    aria-current={code === locale ? "true" : undefined}
                    onClick={() => {
                        if (code !== locale) switchLocale(router.replace, pathname, code);
                    }}
                    className={`text-sm xl:text-base tracking-wide transition-colors ${code === locale ? "font-black text-primary-text underline underline-offset-4" : "font-bold text-on-surface-variant hover:text-on-surface"}`}
                >
                    {LANGUAGE_LABELS[code]}
                </button>
            ))}
        </div>
    );
}
