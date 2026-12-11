"use client";

import { useEffect } from "react";
import { auth, signInWithCustomToken } from "@/lib/firebaseAuth";
import { settleEmbedSignIn } from "@/lib/embedAuthState";

// アプリ内のWebView（横丁タブ）で、アプリのアカウントのまま入る（2026-11-28）。
// アプリがURLの`#token=...`（Cloud Functions createWebSignInTokenのカスタムトークン）を付けて開く。
// ハッシュはサーバーに送られないので、ログに残らない。使ったら、アドレスから消す。
export default function EmbedAuth() {
    useEffect(() => {
        const match = window.location.hash.match(/[#&]token=([^&]+)/);
        if (!match) return;
        const token = decodeURIComponent(match[1]);
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
        signInWithCustomToken(auth, token)
            .catch(() => {
                // 失敗しても、横丁は未ログインで見られる。ログインが要る操作の時に、通常のログインへ進む
            })
            .finally(settleEmbedSignIn);
    }, []);
    return null;
}
