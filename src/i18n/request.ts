import { getRequestConfig } from "next-intl/server";
import { hasLocale } from "next-intl";
import { routing } from "./routing";

export default getRequestConfig(async ({ requestLocale }) => {
    const requested = await requestLocale;
    const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
    // 辞書が無い名前空間は、日本語へ落とす（未訳のページが、キーの名前で出ないように）
    const ja = (await import("../../messages/ja.json")).default;
    const own = locale === "ja" ? ja : (await import(`../../messages/${locale}.json`)).default;
    return { locale, messages: { ...ja, ...own } };
});
