// 背景の粒子の色を、DaiDaiアプリの背景の粒子と同じ決め方にする（2026-12-10）。
//
// 点の色: 次の一覧から、粒子ごとにランダムに選ぶ。重複は除く。
//   1. 標準のプリセット9色
//   2. そのアカウントが登録した色（最大5色）
//   3. 今のアクセントカラー
// 線の色: 今のアクセントカラー。
// 色が1つも取れない時（アカウントなし・未ログイン・設定なし）は、ロゴの4色と薄い緑のグレー（ParticlesBackground.tsx）。
//
// 値の出所（優先順位は accentTheme.ts と同じ）:
//   1. アプリ内の横丁（?embed=1）: アプリが、sessionStorage の点の色の一覧と、アクセントを差し込む。
//      一覧は、上の1〜3を全て混ぜたもので、サイト側では混ぜ直さない。
//   2. ログイン中の本人: AccentSync が、設定から混ぜた一覧を作り、端末に覚える。
//   3. どちらも無ければ、既定の色。

import { ACCENT_STORAGE_KEY } from "./accentTheme";

/** 標準のプリセット9色 */
export const PRESET_PARTICLE_COLORS = ["FF0000", "0033FF", "1AAAAA", "88B04B", "E0457B", "B5479A", "0F7B9E", "7A5AF8", "A997CC"];

/** アプリが渡す、点の色の一覧。6桁のHEXをカンマ区切り（sessionStorage） */
export const EMBED_PARTICLE_COLORS_KEY = "rhing-embed-particle-colors";
/** アプリが渡す、今のアクセント。6桁のHEX（sessionStorage。lib/embed.ts の`rhing-embed-accent`と同じ値） */
export const EMBED_ACCENT_KEY = "rhing-embed-accent";
/** ログイン中の本人の、点の色の一覧（localStorage） */
export const PARTICLE_COLORS_STORAGE_KEY = "rhing-particle-colors";

/** 登録色の上限 */
export const MAX_CUSTOM_COLORS = 5;

/** カンマ区切りの6桁のHEX（`#`は有っても無くてもよい）を、`#rrggbb`の配列にする。不正な値と重複は除く */
export function parseHexList(text: string | null | undefined): string[] {
    if (!text) return [];
    const out: string[] = [];
    for (const part of text.split(",")) {
        const m = /^#?([0-9a-fA-F]{6})$/.exec(part.trim());
        if (!m) continue;
        const hex = `#${m[1].toLowerCase()}`;
        if (!out.includes(hex)) out.push(hex);
    }
    return out;
}

/**
 * ログイン中の本人の設定（users/{uid}.preferences）から、登録した色（customAccentColorsArgb）を選ぶ。
 * ARGBの数値の配列で、アルファは捨てる。Firestoreの整数は、符号付きの場合が有る為、下位24ビットだけ取る。
 */
export function pickCustomAccentsFromPreferences(prefs: unknown): string[] {
    if (!prefs || typeof prefs !== "object") return [];
    const list = (prefs as { customAccentColorsArgb?: unknown }).customAccentColorsArgb;
    if (!Array.isArray(list)) return [];
    const out: string[] = [];
    for (const argb of list) {
        if (typeof argb !== "number" || !Number.isFinite(argb)) continue;
        out.push(((argb >>> 0) & 0xffffff).toString(16).padStart(6, "0"));
        if (out.length >= MAX_CUSTOM_COLORS) break;
    }
    return out;
}

/** プリセット、登録色、アクセントの順に並べ、重複を除いた`#rrggbb`の配列 */
export function mixParticleColors(custom: string[], accent: string | null): string[] {
    return parseHexList([...PRESET_PARTICLE_COLORS, ...custom, ...(accent ? [accent] : [])].join(","));
}

/**
 * ログイン中の本人の、端末に覚える形（カンマ区切り）。登録色もアクセントも無ければ、色が取れないものとして、nullを返す。
 */
export function particleColorsToStore(prefsCustom: string[], accent: string | null): string | null {
    if (prefsCustom.length === 0 && !accent) return null;
    return mixParticleColors(prefsCustom, accent).join(",");
}

export type ParticleColors = {
    /** 点の色の一覧 */
    dots: string[];
    /** 線の色。アクセントが無ければnull（既定の色を使う） */
    link: string | null;
};

/** 今の粒子の色。取れなければnull（既定の色を使う） */
export function readParticleColors(): ParticleColors | null {
    try {
        const embed = document.documentElement.dataset.embed === "1";
        const store = embed ? window.sessionStorage : window.localStorage;
        const dots = parseHexList(store.getItem(embed ? EMBED_PARTICLE_COLORS_KEY : PARTICLE_COLORS_STORAGE_KEY));
        if (dots.length === 0) return null;
        const accent = parseHexList(store.getItem(embed ? EMBED_ACCENT_KEY : ACCENT_STORAGE_KEY))[0] ?? null;
        return { dots, link: accent };
    } catch {
        return null;
    }
}

// 色が変わった時（アプリが色を差し込んだ、ログイン状態が変わった）の通知。
// 粒子は作り直さず、ParticlesBackground が、今の粒子のコンテナへ色だけを当て直す。
const listeners = new Set<() => void>();

export function subscribeParticleColors(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

/** useSyncExternalStore 用。色が取れなければ空文字。変わった時だけ値が変わるよう、文字列にする */
export function getParticleColorsSnapshot(): string {
    const c = readParticleColors();
    return c ? `${c.dots.join(",")}|${c.link ?? ""}` : "";
}

/** 読み直しを促す。`window.__rhingApplyParticleColors()`として公開し、アプリとAccentSyncが呼ぶ */
export function notifyParticleColors(): void {
    listeners.forEach((l) => l());
}

declare global {
    interface Window {
        __rhingApplyParticleColors?: () => void;
    }
}
