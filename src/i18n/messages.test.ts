import { describe, expect, it } from "vitest";
import ja from "../../messages/ja.json";
import en from "../../messages/en.json";
import fr from "../../messages/fr.json";

// 入れ子のキーを「a.b.c」の形に平たくする
function keys(obj: Record<string, unknown>, prefix = ""): string[] {
    return Object.entries(obj).flatMap(([k, v]) =>
        v && typeof v === "object" ? keys(v as Record<string, unknown>, `${prefix}${k}.`) : [`${prefix}${k}`],
    );
}

describe("辞書のキー", () => {
    const base = keys(ja).sort();
    it("英語版は、日本語版と同じキーを持つ", () => {
        expect(keys(en).sort()).toEqual(base);
    });
    it("仏語版は、日本語版と同じキーを持つ", () => {
        expect(keys(fr).sort()).toEqual(base);
    });
    it("空の文字列が無い", () => {
        for (const dict of [ja, en, fr]) {
            for (const k of keys(dict)) {
                const v = k.split(".").reduce<unknown>((o, p) => (o as Record<string, unknown>)[p], dict);
                expect(v, k).not.toBe("");
            }
        }
    });
});
