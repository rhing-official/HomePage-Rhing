import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// 塗り・枠・輪・影・アイコンには、アクセントそのままの`primary`系を使う。`blue-数字`は、アクセントから
// 明度を変えて作る文字用の段なので、文字以外には使わない（accentTheme.ts）。

const FORBIDDEN = /(bg|border|ring|from|via|to|fill|stroke|outline|shadow|divide|decoration|accent|caret)-blue-\d+/;

// 画面の説明文とコメントに、クラス名が文字として出てくるだけの所
const ALLOWED_LINES = [/ホバー時には、明るいガラス/, /^\s*- bg-surface-container-lowest\/80/];

function walk(dir: string): string[] {
    return readdirSync(dir).flatMap((name) => {
        const p = join(dir, name);
        return statSync(p).isDirectory() ? walk(p) : /\.tsx$/.test(name) ? [p] : [];
    });
}

describe("塗り・枠・輪・影に、blue-数字を使わない", () => {
    const hits: string[] = [];
    for (const file of walk(join(__dirname, ".."))) {
        readFileSync(file, "utf8")
            .split("\n")
            .forEach((line, i) => {
                if (FORBIDDEN.test(line) && !ALLOWED_LINES.some((r) => r.test(line))) hits.push(`${file}:${i + 1}`);
            });
    }
    it("残っていない", () => {
        expect(hits).toEqual([]);
    });
});
