// 自作のプルダウンのキー操作。開いている間の、強調する項目の動かし方だけを持つ純粋な関数。
export type NavKey = "ArrowDown" | "ArrowUp" | "Home" | "End";

/** 強調中の項目の番号を、キーに合わせて動かす。端では回り込まない。項目が無ければ -1 */
export function nextActiveIndex(current: number, key: NavKey, length: number): number {
    if (length <= 0) return -1;
    if (key === "Home") return 0;
    if (key === "End") return length - 1;
    if (current < 0) return key === "ArrowDown" ? 0 : length - 1;
    const next = key === "ArrowDown" ? current + 1 : current - 1;
    return Math.min(length - 1, Math.max(0, next));
}
