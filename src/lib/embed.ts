// DaiDaiアプリ内のWebView（アプリの「横丁」タブ）で開かれた時の表示（2026-11-28）。
// アプリが`?embed=1&platform=android|ios&theme=light|dark`を付けて開く。ページを移動しても
// 続くよう、sessionStorageに覚える。ヘッダー・フッター・ロゴを隠し、ストア版の規約に合わせて
// 有料の価格と購入の導線を隠す（アプリ内の購入は、アプリ内課金で別に作る）。

export const EMBED_STORAGE_KEY = "rhing-embed";

/** layout.tsxの`<head>`に、そのまま埋め込む。描画の前に`<html data-embed>`を付ける（ちらつき防止） */
export const EMBED_INIT_SCRIPT = `(function(){try{var q=new URLSearchParams(location.search);var s=window.sessionStorage;if(q.get("embed")==="1"){s.setItem("${EMBED_STORAGE_KEY}","1");var pf=q.get("platform");if(pf)s.setItem("${EMBED_STORAGE_KEY}-platform",pf);var th=q.get("theme");if(th==="dark"||th==="light")s.setItem("${EMBED_STORAGE_KEY}-theme",th)}if(s.getItem("${EMBED_STORAGE_KEY}")==="1"){var e=document.documentElement;e.dataset.embed="1";var t=s.getItem("${EMBED_STORAGE_KEY}-theme");if(t==="dark"){e.classList.add("dark");e.style.colorScheme="dark"}else if(t==="light"){e.classList.remove("dark");e.style.colorScheme="light"}}}catch(_){}})()`;

export function isEmbedded(): boolean {
    return typeof document !== "undefined" && document.documentElement.dataset.embed === "1";
}
