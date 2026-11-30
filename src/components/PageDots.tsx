"use client";

import { usePathname } from "next/navigation";

// ページの背景に散らす水玉。ページごとに決まった並びにして（乱数の種をパスから作る）、
// サーバーとクライアントで同じ結果になるようにする（ハイドレーションの不一致を避ける）。
const DOT_COUNT = 44;
const AREA_HEIGHT_PX = 5200; // これより下は、ページの範囲で切り抜かれる

// 水玉の色は、ロゴから流用する（globals.cssの.page-dot[data-tone]）。
// 緑と赤はRhingのロゴの葉と実、橙はDaiDaiのロゴ、薄い緑はRhingのロゴの幹
const TONE_COUNT = 4;

function hashString(text: string): number {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) {
        h ^= text.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return h >>> 0;
}

// mulberry32: 種から0以上1未満の乱数を出す
function createRandom(seed: number): () => number {
    let a = seed;
    return () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

// 水玉同士が重ならないようにする（半透明なので、重なると丸の中に丸が見えてしまう）。
// 横の位置は幅の割合で決めるので、幅が一番狭い時（MIN_WIDTH_PX）で距離を確かめる。
// 幅が広がると横の距離は増えるだけなので、それより広い画面でも重ならない
const MIN_WIDTH_PX = 320;
const GAP_PX = 8;
const MAX_TRIES = 40;

type Dot = { left: number; top: number; size: number; delay: number; opacity: number; tone: number };

function overlaps(a: Pick<Dot, "left" | "top" | "size">, b: Pick<Dot, "left" | "top" | "size">): boolean {
    const dx = ((a.left - b.left) / 100) * MIN_WIDTH_PX + (a.size - b.size) / 2;
    const dy = a.top - b.top + (a.size - b.size) / 2;
    return Math.hypot(dx, dy) < (a.size + b.size) / 2 + GAP_PX;
}

export function makeDots(seed: number): Dot[] {
    const random = createRandom(seed);
    const dots: Dot[] = [];
    for (let n = 0; n < DOT_COUNT; n++) {
        let pos = { left: 0, top: 0, size: 0 };
        let placed = false;
        for (let t = 0; t < MAX_TRIES && !placed; t++) {
            pos = { left: random() * 100, top: random() * AREA_HEIGHT_PX, size: 28 + random() * 92 };
            placed = !dots.some((d) => overlaps(pos, d));
        }
        if (!placed) continue; // 置き場が無ければ、その水玉は出さない
        dots.push({
            ...pos,
            delay: random() * 0.7,
            opacity: 0.6 + random() * 0.35,
            tone: Math.floor(random() * TONE_COUNT),
        });
    }
    return dots;
}

export default function PageDots() {
    const dots = makeDots(hashString(usePathname()));

    return (
        <div className="page-bleed-area" aria-hidden="true">
            {dots.map((dot, i) => (
                <span
                    key={i}
                    className="page-dot"
                    data-tone={dot.tone}
                    style={{
                        left: `${dot.left}%`,
                        top: `${dot.top}px`,
                        width: `${dot.size}px`,
                        height: `${dot.size}px`,
                        opacity: dot.opacity,
                        animationDelay: `${dot.delay}s`,
                    }}
                />
            ))}
        </div>
    );
}
