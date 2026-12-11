// アプリ内のWebView（横丁タブ）で、`#token=`のカスタムトークンでサインインし終えるまでの状態。
// サインイン中は、`user`がまだnullでも、未ログインではない。未ログインと取り違えると、
// 一括カート追加のボタンなどが、仮の表示で一瞬出て消える（2026-12-10）。
// ハッシュは、`EmbedAuth`が使ったあと消すため、最初に読み込まれた時点で記録する。
let pending = typeof window !== "undefined" && /[#&]token=/.test(window.location.hash);
const listeners = new Set<() => void>();

export function isEmbedSignInPending(): boolean {
    return pending;
}

export function settleEmbedSignIn(): void {
    if (!pending) return;
    pending = false;
    listeners.forEach((l) => l());
}

export function subscribeEmbedSignIn(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}
