import type { Metadata } from "next";
import { routing } from "@/i18n/routing";

const BASE_URL = "https://rhing.jp";

// og:locale の表記
const OG_LOCALES: Record<string, string> = { ja: "ja_JP", en: "en_US", fr: "fr_FR" };

/** 言語ごとの URL。日本語は接頭辞なし、他は /en・/fr を付ける */
export function localizedUrl(locale: string, path: string): string {
    const prefix = locale === routing.defaultLocale ? "" : `/${locale}`;
    return `${BASE_URL}${prefix}${path}` || BASE_URL;
}

/**
 * 訳し終えたページの `alternates`（canonical と hreflang）と `og:locale`。各ページの `generateMetadata` に、展開して使う。
 * 訳していないページには付けない（日本語の本文が出るので、言語の代替として示すと、検索エンジンに重複として見られる）。
 * sitemap.ts の `translatedPaths` と、同じパスの組にする。
 */
export function localizedMetadata(locale: string, path: string): Pick<Metadata, "alternates" | "openGraph"> {
    return {
        alternates: {
            canonical: localizedUrl(locale, path),
            languages: {
                ...Object.fromEntries(routing.locales.map((l) => [l, localizedUrl(l, path)])),
                "x-default": localizedUrl(routing.defaultLocale, path),
            },
        },
        openGraph: {
            siteName: "Rhing",
            type: "website",
            url: localizedUrl(locale, path),
            locale: OG_LOCALES[locale] ?? OG_LOCALES.ja,
            alternateLocale: routing.locales.filter((l) => l !== locale).map((l) => OG_LOCALES[l]),
        },
    };
}
