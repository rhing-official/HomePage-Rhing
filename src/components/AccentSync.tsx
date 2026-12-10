"use client";

import { useEffect } from "react";
import { doc, getDoc } from "firebase/firestore";
import { auth, onAuthStateChanged } from "@/lib/firebaseAuth";
import { db } from "@/lib/firebase";
import { particleColorsToStore, pickCustomAccentsFromPreferences, PARTICLE_COLORS_STORAGE_KEY } from "@/lib/particleColors";
import { ACCENT_STORAGE_KEY, ON_ACCENT_STORAGE_KEY, pickAccentFromPreferences, pickOnAccentFromPreferences } from "@/lib/accentTheme";

declare global {
    interface Window {
        __rhingApplyAccent?: () => void;
    }
}

// DaiDaiにログイン中の本人のアクセントカラーを読み、横丁・ホームページの青をその色にする（2026-12-06）。
// 読むのは本人の設定だけ。他の人の色は読まない。ログアウト・設定なしの時は、覚えた色を消して、今の青へ戻す。
// アプリ内の横丁（?embed=1）は、アプリが色を渡す（EMBED_INIT_SCRIPT）ので、ここでは何もしない。
// 色は端末に覚え、次の読み込みの描画前に当てる（ACCENT_INIT_SCRIPT）ので、初回以外は、青がちらつかない。
export default function AccentSync() {
    useEffect(() => {
        if (document.documentElement.dataset.embed === "1") return;
        let cancelled = false;
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            let accent: string | null = null;
            let onAccent: string | null = null;
            let particleColors: string | null = null;
            if (user) {
                try {
                    const snap = await getDoc(doc(db, "users", user.uid));
                    accent = pickAccentFromPreferences(snap.data()?.preferences);
                    onAccent = pickOnAccentFromPreferences(snap.data()?.preferences);
                    particleColors = particleColorsToStore(pickCustomAccentsFromPreferences(snap.data()?.preferences), accent);
                } catch {
                    // 読めなければ、覚えてある色（または青）のまま
                    return;
                }
            }
            if (cancelled) return;
            if (accent) window.localStorage.setItem(ACCENT_STORAGE_KEY, accent);
            else window.localStorage.removeItem(ACCENT_STORAGE_KEY);
            if (accent && onAccent) window.localStorage.setItem(ON_ACCENT_STORAGE_KEY, onAccent);
            else window.localStorage.removeItem(ON_ACCENT_STORAGE_KEY);
            // 粒子の色: プリセット、登録色、アクセントを混ぜた一覧。取れなければ消して、既定の色へ戻す
            if (particleColors) window.localStorage.setItem(PARTICLE_COLORS_STORAGE_KEY, particleColors);
            else window.localStorage.removeItem(PARTICLE_COLORS_STORAGE_KEY);
            window.__rhingApplyAccent?.();
            window.__rhingApplyParticleColors?.();
        });
        return () => {
            cancelled = true;
            unsubscribe();
        };
    }, []);
    return null;
}
