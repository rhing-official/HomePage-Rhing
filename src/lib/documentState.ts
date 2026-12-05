import { THEME_INIT_SCRIPT } from "@/lib/theme";
import { EMBED_INIT_SCRIPT } from "@/lib/embed";

/**
 * `<html>` に、描画の前の小さなスクリプト（layout.tsx の `<head>`）が付ける状態、つまりダークの `dark` クラスと
 * `color-scheme`、アプリ内の表示の `data-embed` を、付け直す。
 * 画面内の遷移で `<html>` が作り直されると、`<head>` のスクリプトは走り直さず、この状態が落ちる（言語の切り替えで、ライトへ戻った）。
 * 同じ文字列を実行するので、読み込み時の状態と食い違わない。
 */
export function restoreDocumentState(): void {
    for (const script of [THEME_INIT_SCRIPT, EMBED_INIT_SCRIPT]) {
        try {
            new Function(script)();
        } catch {
            // 付け直せなくても、表示は続ける
        }
    }
}
