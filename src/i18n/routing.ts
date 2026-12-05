import { defineRouting } from "next-intl/routing";

// 日本語は接頭辞なし（/about）、英語は /en/about、仏語は /fr/about。
export const routing = defineRouting({
    locales: ["ja", "en", "fr"],
    defaultLocale: "ja",
    localePrefix: "as-needed",
    // 言語は URL だけで決める。cookie や Accept-Language で振り分けると、/fr を開いた後に /about へ行くと /fr/about へ戻され、日本語へ切り替えられない
    localeDetection: false,
});

export type Locale = (typeof routing.locales)[number];
