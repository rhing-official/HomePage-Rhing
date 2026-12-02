"use client";

import { useEffect } from "react";
import { isEmbedded } from "@/lib/embed";

// アプリ内の横丁タブ（埋め込み、lib/embed.ts）で、左上に「daidai横丁」を置き、ページ内の同じ見出しを隠す（2026-12-02）。
// DaiDaiアプリのWebView（yokocho_webview_tab.dart）が差し込んでいる内容と同じ。iframe（Web版）には差し込めない為、
// 横丁側で持つ。両方が動いても、同じidを見て1つだけ作る。見た目はglobals.cssの`#daidai-app-home`。
export default function EmbedChrome() {
    useEffect(() => {
        if (!isEmbedded()) return;
        const hideTitle = () => {
            document.querySelectorAll("h1").forEach((h) => {
                if (h.textContent?.trim() === "daidai横丁") {
                    const box = (h.closest(".container") as HTMLElement | null) ?? h.parentElement;
                    if (box) box.style.display = "none";
                }
            });
        };
        hideTitle();
        const observer = new MutationObserver(hideTitle);
        observer.observe(document.documentElement, { childList: true, subtree: true });
        if (!document.getElementById("daidai-app-home")) {
            const a = document.createElement("a");
            a.id = "daidai-app-home";
            a.href = "/daidai-yokocho";
            a.textContent = "daidai横丁";
            document.body.appendChild(a);
        }
        return () => observer.disconnect();
    }, []);
    return null;
}
