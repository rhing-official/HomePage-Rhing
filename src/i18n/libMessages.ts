// lib 配下の関数（検査・変換など）が返す、利用者向けの文言を、言語ごとに出すための仕組み。
// 関数は `msg(名前空間, キー, 日本語の文, 値)` で文言を作る。翻訳が登録されていなければ、日本語の文のまま返すので、
// 単体テストと、日本語の表示は、これまでどおり。表示側のコンポーネントは、`useLibMessages(名前空間)` で、翻訳を登録する。
import { useTranslations } from "next-intl";

type Values = Record<string, string | number>;
type Translator = { (key: string, values?: Values): string; has: (key: string) => boolean };

const translators = new Map<string, Translator>();

function interpolate(template: string, values: Values): string {
    return template.replace(/\{(\w+)\}/g, (_, name: string) => String(values[name] ?? `{${name}}`));
}

export function msg(namespace: string, key: string, ja: string, values: Values = {}): string {
    const t = translators.get(namespace);
    if (t && t.has(key)) return t(key, values);
    return interpolate(ja, values);
}

/** 名前空間の翻訳を登録する。検査などを呼ぶ前（描画の中）で呼ぶ。同じ値の再登録は、何も変えない */
export function useLibMessages(namespace: string): void {
    const t = useTranslations(namespace) as unknown as Translator;
    translators.set(namespace, t);
}
