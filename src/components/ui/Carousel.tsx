"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { carouselLayout } from "@/lib/carouselLayout";

// 画面の横いっぱいに並べた項目を、ドラッグ・スワイプ・矢印で送るカルーセル（embla-carousel）。
// 一定の間隔で自動で送り、端まで来たら、最初へ戻ってループする。マウスを載せている間、指で触れている間、フォーカスが中に有る間、タブが隠れている間は、止める。
// 項目が画面の横を埋めない時は、中央に寄せて静止させ、送る操作も矢印も無くす（判定は lib/carouselLayout.ts）。
// 項目の幅は、slideClassName（basis-*）で決める。カードの間隔は、各項目の左右の余白にする（中央寄せがずれないように）。
// Tailwind は、完成した文字列しか拾えないので、間隔は、決めた値の名前で選ぶ。
const GAPS = {
    "6": "px-3",
    "10": "px-5",
} as const;

const arrowClass =
    "absolute top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-outline-variant/60 bg-surface/80 text-on-surface shadow-elevation-3 backdrop-blur-md transition-opacity duration-300 ease-m3-standard hover:bg-surface-container-lowest/90 disabled:pointer-events-none disabled:opacity-0 md:flex";

export default function Carousel({
    children,
    slideClassName,
    gap = "6",
    label,
    autoplayMs = 5000,
}: {
    children: React.ReactNode[];
    slideClassName: string;
    gap?: keyof typeof GAPS;
    label: string;
    autoplayMs?: number;
}) {
    const t = useTranslations("carousel");
    const [{ moving, copies }, setLayout] = useState({ moving: false, copies: 1 });
    // 常に1枚ずつ送る（"auto" だと、端の近くで、1枚送りと複数枚送りが混ざる）
    // active: false の間は、embla は何もしない（ドラッグもスワイプも効かない）
    const [emblaRef, api] = useEmblaCarousel({ active: moving, align: "center", slidesToScroll: 1, loop: true });
    const viewportElement = useRef<HTMLDivElement | null>(null);
    const viewportRef = useCallback(
        (el: HTMLDivElement | null) => {
            viewportElement.current = el;
            emblaRef(el);
        },
        [emblaRef],
    );
    // 自動で送るのを止める理由。どれか1つでも立っている間は、送らない
    const hold = useRef({ hover: false, focus: false, touch: false });
    const [canPrev, setCanPrev] = useState(false);
    const [canNext, setCanNext] = useState(false);

    const update = useCallback(() => {
        if (!api) return;
        setCanPrev(api.canScrollPrev());
        setCanNext(api.canScrollNext());
    }, [api]);

    useEffect(() => {
        if (!api) return;
        // 初回の読み取りは、購読の登録と同じ流れで行う
        const id = window.requestAnimationFrame(update);
        api.on("select", update).on("reInit", update).on("resize", update);
        return () => {
            window.cancelAnimationFrame(id);
            api.off("select", update).off("reInit", update).off("resize", update);
        };
    }, [api, update]);

    // 画面の幅と項目の幅を測って、送るか静止するかを決める。
    // 幅は computed style で読む。ドロワーを開いて、ページが縮んで傾いている間も、値が変わらない
    const count = children.length;
    useLayoutEffect(() => {
        const viewport = viewportElement.current;
        const slide = viewport?.firstElementChild?.firstElementChild;
        if (!viewport || !slide) return;
        const measure = () => {
            const next = carouselLayout(viewport.clientWidth, parseFloat(getComputedStyle(slide).width), count);
            setLayout((prev) => (prev.moving === next.moving && prev.copies === next.copies ? prev : next));
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(viewport);
        observer.observe(slide);
        return () => observer.disconnect();
    }, [count]);

    useEffect(() => {
        if (!api || !moving) return;
        let timer: number | undefined;
        const stop = () => window.clearInterval(timer);
        const start = () => {
            stop();
            timer = window.setInterval(() => {
                const h = hold.current;
                if (h.hover || h.focus || h.touch || document.hidden) return;
                api.scrollNext();
            }, autoplayMs);
        };
        // 触れた後は、離してから、間隔を数え直す。矢印で送った時も、数え直す
        const onDown = () => {
            hold.current.touch = true;
        };
        const onUp = () => {
            hold.current.touch = false;
            start();
        };
        start();
        api.on("pointerDown", onDown).on("pointerUp", onUp).on("select", start);
        return () => {
            stop();
            api.off("pointerDown", onDown).off("pointerUp", onUp).off("select", start);
        };
    }, [api, autoplayMs, moving]);

    const g = GAPS[gap];
    const showArrows = moving && (canPrev || canNext);

    return (
        <div
            // 静止している時は、この上からの左への引きで、ドロワーを開ける
            data-no-drawer-swipe={moving ? "" : undefined}
            role="region"
            aria-roledescription="carousel"
            aria-label={label}
            className="relative"
            onMouseEnter={() => (hold.current.hover = true)}
            onMouseLeave={() => (hold.current.hover = false)}
            onFocus={() => (hold.current.focus = true)}
            onBlur={() => (hold.current.focus = false)}
        >
            {/* 影が欠けないよう、上下に余白を取って、同じ量だけ打ち消す */}
            <div ref={viewportRef} onDragStart={(e) => e.preventDefault()} className="carousel-viewport -my-4 overflow-hidden py-4">
                <div className={`flex ${moving ? "" : "justify-center"}`}>
                    {Array.from({ length: copies }, (_, copy) =>
                        children.map((child, i) => (
                            // 2組目からは、送りを続ける為の複製なので、読み上げない
                            <div key={`${copy}-${i}`} role="group" aria-roledescription="slide" aria-hidden={copy > 0 || undefined} className={`min-w-0 shrink-0 grow-0 ${g} ${slideClassName}`}>
                                {child}
                            </div>
                        )),
                    )}
                </div>
            </div>
            {showArrows && (
                <>
                    <button type="button" aria-label={t("s001")} disabled={!canPrev} onClick={() => api?.scrollPrev()} className={`${arrowClass} left-2`}>
                        <ChevronLeft className="h-6 w-6" />
                    </button>
                    <button type="button" aria-label={t("s002")} disabled={!canNext} onClick={() => api?.scrollNext()} className={`${arrowClass} right-2`}>
                        <ChevronRight className="h-6 w-6" />
                    </button>
                </>
            )}
        </div>
    );
}
