import { describe, expect, it } from "vitest";
import { localizedMetadata, localizedUrl } from "./alternates";

describe("localizedUrl", () => {
    it("日本語は接頭辞なし、他の言語は付く", () => {
        expect(localizedUrl("ja", "/about")).toBe("https://rhing.jp/about");
        expect(localizedUrl("en", "/about")).toBe("https://rhing.jp/en/about");
        expect(localizedUrl("fr", "")).toBe("https://rhing.jp/fr");
        expect(localizedUrl("ja", "")).toBe("https://rhing.jp");
    });
});

describe("localizedMetadata", () => {
    it("全ての言語と x-default を、互いの代替として示す", () => {
        const m = localizedMetadata("fr", "/contact");
        expect(m.alternates?.canonical).toBe("https://rhing.jp/fr/contact");
        expect(m.alternates?.languages).toEqual({
            ja: "https://rhing.jp/contact",
            en: "https://rhing.jp/en/contact",
            fr: "https://rhing.jp/fr/contact",
            "x-default": "https://rhing.jp/contact",
        });
    });

    it("お問い合わせの種類別のパスも、言語ごとの代替を示す", () => {
        const m = localizedMetadata("en", "/contact/user");
        expect(m.alternates?.canonical).toBe("https://rhing.jp/en/contact/user");
        expect(m.alternates?.languages).toMatchObject({ ja: "https://rhing.jp/contact/user", fr: "https://rhing.jp/fr/contact/user" });
    });

    it("リンクのプレビュー用に、og:url と og:type を、言語ごとに出す", () => {
        const m = localizedMetadata("en", "/about");
        expect(m.openGraph).toMatchObject({ type: "website", url: "https://rhing.jp/en/about", locale: "en_US" });
    });
});
