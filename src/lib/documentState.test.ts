// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { restoreDocumentState } from "./documentState";
import { THEME_STORAGE_KEY } from "./theme";
import { EMBED_STORAGE_KEY } from "./embed";

describe("restoreDocumentState", () => {
    beforeEach(() => {
        localStorage.clear();
        sessionStorage.clear();
        document.documentElement.className = "";
        document.documentElement.removeAttribute("data-embed");
        document.documentElement.removeAttribute("style");
        window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
    });

    it("保存したテーマがダークなら、dark クラスを付け直す", () => {
        localStorage.setItem(THEME_STORAGE_KEY, "dark");
        restoreDocumentState();
        expect(document.documentElement.classList.contains("dark")).toBe(true);
    });

    it("ライトなら、dark クラスを付けない", () => {
        localStorage.setItem(THEME_STORAGE_KEY, "light");
        restoreDocumentState();
        expect(document.documentElement.classList.contains("dark")).toBe(false);
    });

    it("アプリ内の表示なら、data-embed を付け直す", () => {
        sessionStorage.setItem(EMBED_STORAGE_KEY, "1");
        restoreDocumentState();
        expect(document.documentElement.dataset.embed).toBe("1");
    });
});
