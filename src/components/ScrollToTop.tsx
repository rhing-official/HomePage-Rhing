"use client";

import { useState, useEffect, useRef } from "react";
import { ArrowUp } from "lucide-react";

// 最後に表示していたか。言語の切り替えで、画面が作り直されても、ボタンを、出したまま始める（消えて、下から出直さない）。
// 最初の読み込みでは、モジュールが新しいので false で、サーバーの描画と合う
let lastVisible = false;

export default function ScrollToTop() {
    const [isVisible, setIsVisibleState] = useState(lastVisible);
    const setIsVisible = (v: boolean) => {
        lastVisible = v;
        setIsVisibleState(v);
    };
    // ポインタ操作で飛ばした時刻。直後の離す操作と click は、二重に飛ばさない為に無視する
    const jumpedAtRef = useRef(0);
    // 最後にスクロールした時刻。指を離した後の慣性で流れている間かどうかを、これで判断する
    const lastScrollAtRef = useRef(0);

    // スクロール量を監視して、ボタンの表示・非表示を切り替える
    useEffect(() => {
        const toggleVisibility = () => {
            lastScrollAtRef.current = performance.now();
            // ドロワーを開いて、ページを傾けている間は、スクロール位置を固定して出し入れする（Header.tsx）。
            // その間の値は一時的なので、見ない。見ると、開閉のたびにボタンが出入りして、カクつく
            if (document.documentElement.dataset.recede) return;
            // 言語を切り替えている間は、スクロール位置が一時的に動くことが有る。見ない
            if (document.body.hasAttribute("data-locale-switching")) return;
            // 下に300pxスクロールしたら表示
            if (window.scrollY > 300) {
                setIsVisible(true);
            } else {
                setIsVisible(false);
            }
        };

        window.addEventListener("scroll", toggleVisibility);
        return () => window.removeEventListener("scroll", toggleVisibility);
    }, []);

    // 一番上へ、滲んで戻る。実際にスクロールはせず、位置を0へ飛ばして、古い見た目が滲んで消え、新しい見た目が滲んで現れる（モード切り替えと同じ。globals.cssの::view-transition-*）。
    // View Transitions APIに対応していないブラウザでは、動きを付けず、その場で上へ飛ぶ
    const scrollToTop = (touch: boolean) => {
        // behavior を明示する: ブラウザの滑らかなスクロールの設定（Firefox系の general.smoothScroll など）や CSS が有っても、飛ばす
        const jump = () => {
            const html = document.documentElement;
            // タッチの慣性スクロール中は、位置を0へ飛ばしても、慣性が続いて、下へ流れる。一瞬だけスクロールを止めて、慣性を切る。
            // マウスでは、スクロールバーの幅が一瞬変わって、ページが揺れるので、タッチの時だけにする
            if (touch) {
                html.style.overflow = "hidden";
                requestAnimationFrame(() => {
                    html.style.overflow = "";
                });
            }
            window.scrollTo({ top: 0, left: 0, behavior: "instant" });
        };
        if (typeof document.startViewTransition === "function") {
            document.startViewTransition(jump);
        } else {
            jump();
        }
    };

    return (
        <button
            // 慣性で流れている間に押すと、最初の接触は、スクロールを止める為に使われ、click が届かない。モバイルで、止まるだけで飛ばなかった（2026-12-03、ユーザー報告）。
            // そこで、慣性で流れている間は、触れた瞬間に飛ばす。止まっている時は、離した時点で飛ばす。
            // click は、キーボード操作の為に残し、直前にポインタで飛ばしていた時は、無視する
            onPointerDown={(e) => {
                if (e.pointerType !== "touch" || performance.now() - lastScrollAtRef.current > 150) return;
                jumpedAtRef.current = performance.now();
                scrollToTop(true);
            }}
            onPointerUp={(e) => {
                if (e.button !== 0) return;
                if (performance.now() - jumpedAtRef.current < 600) return;
                jumpedAtRef.current = performance.now();
                scrollToTop(e.pointerType === "touch");
            }}
            onClick={() => {
                if (performance.now() - jumpedAtRef.current < 600) return;
                scrollToTop(false);
            }}
            className={`absolute bottom-8 right-8 p-4 bg-on-surface text-surface group rounded-full shadow-lg transition-all duration-300 ${isVisible ? "opacity-100 translate-y-0 pointer-events-auto" : "opacity-0 translate-y-10 pointer-events-none"
                }`}
            aria-label="ページトップへ戻る"
        >
            {/* ホバーで、矢印だけをアクセントカラーにする。ボタンの背景は、ホバーで変えない（変えると、全体の色が変わって見える）。背景（ライトは濃い紺、ダークは明るい灰）の上で読める、--color-primary-container を使う（アクセントを設定した時は、この変数も置き換わる。lib/accentTheme.ts） */}
            <ArrowUp className="w-6 h-6 transition-colors duration-300 group-hover:text-primary-container" />
        </button>
    );
}
