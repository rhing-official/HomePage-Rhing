"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import Image from "next/image";
import { usePathname, useRouter } from "@/i18n/navigation";
import { reportDrawerOpen, takeKeepDrawerOpen } from "@/i18n/switchLocale";
import { motion, AnimatePresence, animate, useMotionValue } from "framer-motion";
import ThemeToggle from "@/components/ThemeToggle";
import LanguageMenu from "@/components/LanguageMenu";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { useTranslations } from "next-intl";
import { Skeleton } from "@/components/Skeleton";
import { HEADER_BAR_SLOT_ID, usePhonePortrait } from "@/lib/usePhonePortrait";

// labelKey が有る項目は、言語ごとに表記が変わる（辞書 header.nav）。無い項目は、全ての言語で同じ表記
const navItems: { href: string; label: string; labelKey?: "yokocho" }[] = [
    { href: "/", label: "TOP" },
    { href: "/about", label: "ABOUT" },
    { href: "/services", label: "SERVICES" },
    { href: "/donate", label: "DONATE" },
    { href: "/financial", label: "FINANCIAL" },
    { href: "/daidai-yokocho", label: "daidai横丁", labelKey: "yokocho" },
    { href: "https://note.com/rhing_official/all", label: "NEWS" },
];

// 画面がヒンジで左右2つに分かれる端末（foldバリアント、globals.css）の、左に常時表示するサイドメニュー。
// この時は、右上のハンバーガー・ドロワー・左上のロゴは出さず、ロゴもここに入れる。
function FoldSideMenu() {
    const pathname = usePathname();
    const t = useTranslations("header");
    return (
        <nav
            aria-label={t("sideMenu")}
            className="hidden fold:flex fixed top-0 left-0 z-50 h-full w-[var(--fold-menu-width)] flex-col gap-2 overflow-y-auto bg-surface/80 backdrop-blur-md border-r border-outline-variant/60 shadow-elevation-3 px-4 py-8"
        >
            <Link href="/" className="mb-6 block px-2">
                <Image src="/Rhing logo.svg" alt="Rhing" width={240} height={80} className="h-12 w-auto aspect-[3/1] object-contain" />
            </Link>
            {navItems.map((item) => {
                const current = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                return (
                    <Link
                        key={item.href}
                        href={item.href}
                        aria-current={current ? "page" : undefined}
                        className={`rounded-full px-4 py-3 font-bold transition-colors ${
                            current ? "bg-primary-container text-on-primary-container" : "text-on-surface hover:bg-primary-container/60 hover:text-primary-text"
                        }`}
                    >
                        {item.labelKey ? t(`nav.${item.labelKey}`) : item.label}
                    </Link>
                );
            })}
            <div className="mt-auto flex items-center gap-1 self-start">
                <ThemeToggle />
                <LanguageMenu placement="up" />
            </div>
        </nav>
    );
}

// 選んだ項目を見せてから、ドロワーを閉じ始めるまでの時間。縦棒が移り、輪が広がるのを見せる。
const DRAWER_SELECT_MS = 300;
// ページが、傾きから水平へ戻る時間。globals.css の .page-frame の transition と同じ値にする。
const RECEDE_RETURN_MS = 450;
// ドロワーの幅（w-64）。右端から引き出す操作で、指に追従させる距離に使う
const DRAWER_WIDTH = 256;
const EASE_M3 = [0.2, 0, 0, 1] as const;

// ドロワーの項目。縦の線路の上に、選ばれた項目の横へ黒い棒を付け、選び直すと、棒が項目の間を滑って移る。
// 選ばれた項目は濃く、他は薄くする。押した項目の文字の上には、二重の輪が広がる。
// 動きを減らす設定の時は、棒を即座に移し、輪は出さない。
function DrawerLink({
    href,
    selected,
    onSelect,
    children,
}: {
    href: string;
    selected: boolean;
    onSelect: () => void;
    children: React.ReactNode;
}) {
    const [ripple, setRipple] = useState(0);
    return (
        <Link
            href={href}
            data-drawer-href={href}
            draggable={false}
            onClick={() => {
                setRipple((n) => n + 1);
                onSelect();
            }}
            className={`relative block py-3 px-5 font-bold tracking-[0.16em] transition-colors duration-300 ease-m3-standard ${
                selected ? "text-primary-text" : "text-on-surface-variant/70"
            }`}
        >
            {ripple > 0 &&
                [0, 0.12].map((delay) => (
                    <motion.span
                        key={`${ripple}-${delay}`}
                        aria-hidden
                        className="pointer-events-none absolute left-3 top-1/2 h-10 w-10 -translate-y-1/2 rounded-full border border-on-surface/40"
                        initial={{ scale: 0.4, opacity: 0.7 }}
                        animate={{ scale: 1.7, opacity: 0 }}
                        transition={{ duration: 0.5, delay, ease: EASE_M3 }}
                    />
                ))}
            {children}
        </Link>
    );
}

// data-recede の付け外しで、ページ内の backdrop-filter が切り替わる。カードやボタンは transition-all を持つので、
// そのまま切り替えると、ぼかしが300ms かけて動き、その間 GPU が詰まって、コマが落ちる（2026-12-05、トレースで確認。PCの120Hzで目立つ）。
// 切り替えの間だけ、ページの中の transition を止め、スタイルを確定させてから戻す。ぼかしは、一瞬で切り替わる。
function withoutPageTransitions(change: () => void) {
    const html = document.documentElement;
    html.dataset.recedeSwap = "1";
    change();
    void html.getBoundingClientRect();
    delete html.dataset.recedeSwap;
}

// ページを傾けて奥へ退かせる動きの、html への印と、スクロール位置の固定と復元。見た目は globals.css の data-recede が決める。
// drag: 右端から引き出している間。傾けず、指の位置（--recede-progress、0 が水平、1 が全開）に合わせて、毎コマ傾ける。離した時に、tilt か flat へ移る。
// instant: 言語の切り替えで作り直された時。既に傾いていたページなので、傾く動きは見せず、最初から傾いた状態にする。
function startRecede(scrollY: number, mode: "tilt" | "drag" | "instant" = "tilt") {
    const html = document.documentElement;
    // 枠が固定になると、文書の高さが縮む。スクロール位置を保つため、元の高さを body に持たせる。
    document.body.style.minHeight = `${html.scrollHeight}px`;
    html.style.overflow = "hidden";
    html.style.setProperty("--recede-offset", `${scrollY}px`);
    if (mode === "drag") {
        html.style.setProperty("--recede-progress", "0");
        withoutPageTransitions(() => { html.dataset.recede = "drag"; });
        return;
    }
    if (mode === "instant") {
        html.dataset.recedeInstant = "1"; // 枠・ボタンの層・後ろの絵の transition を止める（globals.css）
        withoutPageTransitions(() => { html.dataset.recede = "tilt"; });
        void html.getBoundingClientRect();
        delete html.dataset.recedeInstant;
        return;
    }
    withoutPageTransitions(() => { html.dataset.recede = "flat"; });
    // flat の描画を確定させてから tilt にして、transition を働かせる。
    void html.getBoundingClientRect();
    html.dataset.recede = "tilt";
}

function setRecedePhase(phase: "flat" | "tilt" | "offset0") {
    const html = document.documentElement;
    if (phase === "offset0") html.style.setProperty("--recede-offset", "0px");
    else html.dataset.recede = phase;
}

// 【一時の計測】収納の後のカクつきの原因を探す為。原因が分かったら消す。開発サーバーだけで動く。
// 収納の押下から1.2秒の間、毎コマの間隔と、長いフレームの中身を、console に [drawer-jank] として出す。
let closeTraceT0 = 0;
function traceCloseJank() {
    if (process.env.NODE_ENV === "production") return;
    const t0 = performance.now();
    closeTraceT0 = t0;
    const rel = (t: number) => Math.round(t - t0);
    const observers: PerformanceObserver[] = [];
    for (const type of ["long-animation-frame", "longtask"]) {
        try {
            const o = new PerformanceObserver((list) => {
                for (const e of list.getEntries()) {
                    const scripts = ((e as unknown as { scripts?: { sourceFunctionName?: string; invoker?: string; duration: number }[] }).scripts ?? [])
                        .map((x) => `${x.invoker || x.sourceFunctionName || "?"} ${Math.round(x.duration)}ms`);
                    console.log(`[drawer-jank] ${type} 開始${rel(e.startTime)}ms 長さ${Math.round(e.duration)}ms`, scripts.join(" / "));
                }
            });
            o.observe({ type, buffered: false });
            observers.push(o);
        } catch {
            // このブラウザが対応していない種類は、飛ばす
        }
    }
    let last = t0;
    const frames: string[] = [];
    const tick = (now: number) => {
        const d = now - last;
        last = now;
        if (d > 20) frames.push(`${rel(now)}ms:${Math.round(d)}`);
        if (now - t0 < 1200) requestAnimationFrame(tick);
        else {
            observers.forEach((o) => o.disconnect());
            console.log("[drawer-jank] 20msを超えたコマ（押下からの時刻:間隔）", frames.join(", ") || "無し");
        }
    };
    requestAnimationFrame(tick);
}

function endRecede(scrollY: number) {
    const html = document.documentElement;
    console.log(`[drawer-jank] endRecede 実行 押下から${Math.round(performance.now() - closeTraceT0)}ms`);
    delete html.dataset.recede;
    html.style.overflow = "";
    html.style.removeProperty("--recede-offset");
    html.style.removeProperty("--recede-progress");
    document.body.style.minHeight = "";
    window.scrollTo(0, scrollY);
}

export default function Header() {
    // 言語の切り替えで、ヘッダーが作り直された時に、ドロワーが開いていたら、開いたまま始める（収納しない）。最初の描画で、一度だけ読む
    const [restored] = useState(() => (typeof window === "undefined" ? false : takeKeepDrawerOpen()));
    const [isOpen, setIsOpen] = useState(restored);
    const [selected, setSelected] = useState<string | null>(null);
    const pathname = usePathname();
    const router = useRouter();
    // 画面の右端から引き出している間の、ドロワーの横位置（DRAWER_WIDTH で隠れ、0 で全開）。指に追従させる
    const drawerX = useMotionValue(restored ? 0 : DRAWER_WIDTH);
    const [edgeDragging, setEdgeDragging] = useState(false);
    // 指を押したまま滑らせて、項目を選ぶ操作の状態。axis は、最初の数ピクセルの動きで、縦（項目を選ぶ）か横（閉じる）かを決める
    // 縦棒。項目の位置を測って、棒を1本だけ動かす（収支の月・年度の下線と同じ作り）。
    // 以前の layoutId の共有レイアウト方式は、ドロワーが動いている間や、項目が現れる間の測り直しで、棒が下へ跳ねた
    const railRef = useRef<HTMLDivElement>(null);
    const barRef = useRef<HTMLSpanElement>(null);
    useEffect(() => {
        const rail = railRef.current;
        const bar = barRef.current;
        if (!isOpen || !rail || !bar) return;
        const el = selected ? rail.querySelector<HTMLElement>(`[data-drawer-href="${CSS.escape(selected)}"]`) : null;
        if (!el) {
            bar.style.opacity = "0";
            return;
        }
        const place = (animated: boolean) => {
            bar.style.transition = animated ? "transform 0.25s cubic-bezier(0.2, 0, 0, 1), opacity 0.2s" : "none";
            bar.style.transform = `translateY(${el.offsetTop + 8}px)`;
            bar.style.height = `${el.offsetHeight - 16}px`;
            bar.style.opacity = "1";
        };
        place(bar.dataset.placed === "1");
        bar.dataset.placed = "1";
    }, [selected, isOpen]);
    const scrubRef = useRef<{ x: number; y: number; axis: "none" | "scrub" | "close"; start: string | null; from: string | null; last: string | null } | null>(null);
    const tHeader = useTranslations("header");
    const phonePortrait = usePhonePortrait();
    // ページを傾ける動きは、スマホの縦画面だけ。動きを減らす設定は、見ない（2026-11-28、ユーザー指示）。
    const recede = phonePortrait;

    // 傾いている間の、元のスクロール位置と、ページ移動の有無。
    const recedeRef = useRef<{ scrollY: number; pathname: string; active: boolean; timer?: number }>({ scrollY: 0, pathname, active: false });

    // 傾いている間に、別のページへ移ったら、新しいページの先頭を、傾いた紙に映す。
    useEffect(() => {
        const state = recedeRef.current;
        if (state.active && pathname !== state.pathname) {
            setRecedePhase("offset0");
        }
    }, [pathname]);

    const selectCurrent = () => {
        const current = navItems.find((item) => (item.href === "/" ? pathname === "/" : item.href.startsWith("/") && pathname.startsWith(item.href)));
        setSelected(current ? current.href : null);
    };

    // ページを傾けて退かせる動きを始める（スマホ・タブレットの縦画面など）
    const beginRecede = (instant = false) => {
        const state = recedeRef.current;
        if (!recede) return;
        window.clearTimeout(state.timer);
        if (!state.active) {
            state.scrollY = window.scrollY;
            state.pathname = pathname;
            state.active = true;
            startRecede(state.scrollY, instant ? "instant" : "tilt");
        } else {
            setRecedePhase("tilt");
        }
    };

    const openDrawer = () => {
        // 退場の途中で開き直すと、AnimatePresence は退場を取り消し、onExitComplete を呼ばない。ここで戻す
        exitingRef.current = false;
        selectCurrent();
        beginRecede();
        setIsOpen(true);
    };

    // 開閉を、言語の切り替えの仕組みへ報告する（作り直された時に、開いたまま始めるかの判断に使う）
    useEffect(() => {
        reportDrawerOpen(isOpen);
    }, [isOpen]);

    // このヘッダーが消える時（言語の切り替えで作り直される時など）、傾きを解くタイマーを止める。
    // 残すと、作り直された後に走り、新しいヘッダーが付け直した傾きを消してしまう
    useEffect(() => {
        const state = recedeRef.current;
        return () => window.clearTimeout(state.timer);
    }, []);

    // 作り直されて、開いたまま始まった時は、ページを傾ける動きも、付け直す。画面が切り替わる時に、`<html>` の data-recede などは、React に消される。
    // 描画の前に行い、傾いていないページが、一瞬見えないようにする
    useLayoutEffect(() => {
        if (!restored) return;
        selectCurrent();
        beginRecede(true);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // 閉じる全ての経路が通る。ページは水平に戻りながら全面に広がり、戻りきったら、通常の配置とスクロール位置に戻す。
    const closeDrawer = () => {
        traceCloseJank();
        exitingRef.current = true;
        setIsOpen(false);
        const state = recedeRef.current;
        if (!state.active) return;
        setRecedePhase("flat");
        window.clearTimeout(state.timer);
        state.timer = window.setTimeout(() => {
            state.active = false;
            endRecede(pathname === state.pathname ? state.scrollY : 0);
        }, RECEDE_RETURN_MS);
    };

    // ドロワーを指で動かしている間（右端から引き出す時と、開いたドロワーを横へ引いて収納する時）の印。
    const draggingRef = useRef(false);
    // 閉じる動き（退場のアニメーション）の最中か。この間に、次の引き出しが始まることが有る
    const exitingRef = useRef(false);
    // 引き出しの開始時の、ドロワーの位置。指の動いた量は、ここからの差として足す
    const baseXRef = useRef(DRAWER_WIDTH);
    // ドロワーの位置に合わせて、ページの傾き（--recede-progress）を、毎コマ更新する。引き出す時も、収納する時も、同じ作り。
    // 指を離して、閉じずに元へ戻る時は、ドロワーが全開の位置へ戻ったところで、傾きの動きを tilt に戻す
    useEffect(
        () =>
            drawerX.on("change", (v) => {
                const html = document.documentElement;
                if (html.dataset.recede !== "drag") return;
                const x = Math.min(Math.max(v, 0), DRAWER_WIDTH);
                html.style.setProperty("--recede-progress", String(1 - x / DRAWER_WIDTH));
                if (!draggingRef.current && x <= 0.5) setRecedePhase("tilt");
            }),
        [drawerX],
    );

    // 画面のどこからでも、左へ横に引いて、ドロワーを開く。ドロワーは指に追従して出てくる（勝手に最後まで伸びない）。
    // ただし、横の操作を持つ場所（カルーセル、収支の表、横にスクロールできる要素、ダイアログなど）の上で始めた指は、その場所に任せる。右端24px の中で始めた指だけは、どこでも開く。
    // 途中で指を戻せば、そのまま指に追従して収納される。離した時に、半分を超えていたら開き、手前なら閉じる。速く払った時は、その向きに従う。
    // ハンバーガーが見えている幅だけで効く（PC用のナビバーや、画面が左右に分かれる端末では、ボタンが見えないので効かない）。
    // ページを傾ける動きは、離して開くと決まってから始める（傾きは時間で動くので、指には追従させない）。
    const edgeRef = useRef<{ opened: boolean; begin: () => void; beginClose: () => void; settle: (open: boolean) => void }>({ opened: false, begin: () => {}, beginClose: () => {}, settle: () => {} });
    useEffect(() => {
        edgeRef.current = {
            opened: isOpen,
            begin: () => {
                // 速く連続して引いた時は、前の閉じる動きが、まだ続いている。動いているアニメーションを止め、今の位置から引き継ぐ
                drawerX.stop();
                const base = exitingRef.current ? Math.min(Math.max(drawerX.get(), 0), DRAWER_WIDTH) : DRAWER_WIDTH;
                exitingRef.current = false;
                baseXRef.current = base;
                drawerX.set(base);
                selectCurrent();
                // ページも、指に合わせて傾ける（globals.css の data-recede="drag"）
                if (recede) {
                    const state = recedeRef.current;
                    const html = document.documentElement;
                    // 閉じる動きの後片付け（傾きを解くタイマー）が、引き出しの最中に働かないよう、必ず止める
                    window.clearTimeout(state.timer);
                    if (!state.active) {
                        state.scrollY = window.scrollY;
                        state.pathname = pathname;
                        state.active = true;
                        startRecede(state.scrollY, "drag");
                    } else {
                        // 傾きを解いている途中（flat）なら、drag に戻して、指に追従させる
                        html.style.setProperty("--recede-progress", String(1 - base / DRAWER_WIDTH));
                        html.dataset.recede = "drag";
                    }
                }
                draggingRef.current = true;
                setEdgeDragging(true);
                setIsOpen(true);
            },
            // 開いているドロワーを、右へ引いて収納する操作の始まり。位置は、今の位置（全開、または動いている途中）から引き継ぐ
            beginClose: () => {
                drawerX.stop();
                const base = Math.min(Math.max(drawerX.get(), 0), DRAWER_WIDTH);
                baseXRef.current = base;
                drawerX.set(base);
                if (recedeRef.current.active) {
                    const html = document.documentElement;
                    window.clearTimeout(recedeRef.current.timer);
                    html.style.setProperty("--recede-progress", String(1 - base / DRAWER_WIDTH));
                    html.dataset.recede = "drag";
                }
                // animate の指定は、外さない。外すと、framer が、隠れた位置（initial）へ向けて、勝手に動かし始める
                draggingRef.current = true;
            },
            settle: (open) => {
                draggingRef.current = false;
                // 指の速さを、ばねに引き継がない。引き継ぐと、開く時は全開の位置を行き過ぎ、閉じる時は逆向きに動いて、ドロワーが全開より左に描かれる。
                // なお、行き過ぎを、値の変化の通知の中で止める作り（change の中で jump(0)）は、通知が入れ子になり、古い値が描画に残るので、使わない
                drawerX.jump(drawerX.get());
                if (open) {
                    if (recedeRef.current.active) setRecedePhase("tilt"); // 指の位置から、全開の傾きまで動く
                    // edgeDragging は戻さない。戻すと、animate={{ x: 0 }} が遅れて再開し、直後の収納の引きと重なって、ドロワーが指に追従しなくなる。次に開く時の初期化は、onExitComplete が行う
                    animate(drawerX, 0, { type: "spring", damping: 25, restDelta: 0.5, restSpeed: 5 }); // 収納の途中で戻した場合は、animate の指定が変わらないので、ここで動かす
                } else {
                    closeDrawer(); // 傾きは、指の位置から水平まで戻り、ドロワーは、今の位置から隠れる
                    // 退場するドロワーは、最後に描いた時の属性を保つので、ここで戻して良い。ドロワーが、まだ描かれていない時（速い払い）も、戻しておかないと、次に開く時に、位置が決まらなくなる
                    setEdgeDragging(false);
                }
            },
        };
    });
    useEffect(() => {
        const EDGE_PX = 24; // 右端からこの幅の中で始まった指は、横の操作を持つ場所の上でも、開く
        const INTENT_PX = 8; // この距離以上、横へ動いたら、引き出す操作と見なす
        const FLICK_PX_PER_S = 600; // これ以上の速さで払ったら、位置に関わらず、その向きに従う
        let start: { x: number; y: number } | null = null;
        let dragging = false;
        let mode: "open" | "close" = "open"; // open: 閉じている所から引き出す。close: 開いているドロワーを、右へ引いて収納する
        let samples: { x: number; t: number }[] = []; // 直近100ミリ秒の指の位置。速さは、この間の平均で出す（1コマだけだと、イベントの偏りで、大きくぶれる）
        let velocity = 0; // 右向きが正
        let lastX = DRAWER_WIDTH; // 指が決めた、最後のドロワーの位置。離した時の判断は、アニメーションが書き換え得る drawerX ではなく、これで行う
        const hamburgerVisible = () =>
            (document.querySelector<HTMLElement>("button[data-menu-toggle]")?.getClientRects().length ?? 0) > 0;
        // 指の動いた量だけ、ドロワーも動く（指を置いた位置に関わらず、最初は、隠れた位置から始まる）
        const fingerToX = (clientX: number) => Math.min(Math.max(baseXRef.current + (clientX - (start?.x ?? clientX)), 0), DRAWER_WIDTH);
        // 横の操作を持つ場所か。data-no-drawer-swipe の付いた要素、ダイアログ、入力部品、横にスクロールできる要素の中
        const ownsHorizontalSwipe = (target: EventTarget | null) => {
            for (let n = target instanceof Element ? target : null; n && n !== document.body; n = n.parentElement) {
                if (n.hasAttribute("data-no-drawer-swipe") || n.matches('[role="dialog"], [aria-modal="true"], input, textarea, select')) return true;
                const { overflowX } = getComputedStyle(n);
                if ((overflowX === "auto" || overflowX === "scroll") && n.scrollWidth > n.clientWidth) return true;
            }
            return false;
        };
        // cancelled: ブラウザや OS が操作を取り消した時（touchcancel など）。速さが信用できないので、位置だけで決める
        const finish = (cancelled = false) => {
            if (dragging) {
                dragging = false;
                const x = lastX;
                drawerX.set(x);
                let open: boolean;
                if (cancelled) open = x < DRAWER_WIDTH / 2;
                else if (Math.abs(velocity) > FLICK_PX_PER_S) open = velocity < 0;
                else open = mode === "close" ? x < 40 : x < DRAWER_WIDTH / 2; // 収納は、40px以上引けば閉じる
                edgeRef.current.settle(open);
            }
            start = null;
        };
        const onStart = (e: TouchEvent) => {
            // 前の引きが確定していないなら、先に確定する。しないと、draggingRef が true のまま残り、ドロワーが宙に浮く
            if (dragging) finish(true);
            start = null;
            dragging = false;
            if (e.touches.length !== 1) return;
            const t = e.touches[0];
            if (edgeRef.current.opened) {
                // 開いている間は、画面のどこで始まった指も、収納の引きの対象（背景の押す範囲が全面を覆うので、ページ側の操作とは重ならない）
                mode = "close";
            } else {
                mode = "open";
                // ピンチインで拡大している間は、横の払いは、拡大した画面の移動に使う。ドロワーは出さない
                if ((window.visualViewport?.scale ?? 1) > 1.01) return;
                if (t.clientX < window.innerWidth - EDGE_PX && ownsHorizontalSwipe(e.target)) return;
            }
            if (!hamburgerVisible()) return;
            start = { x: t.clientX, y: t.clientY };
            samples = [{ x: t.clientX, t: e.timeStamp }];
            velocity = 0;
        };
        const onMove = (e: TouchEvent) => {
            if (!start) return;
            const t = e.touches[0];
            if (!dragging) {
                const dx = t.clientX - start.x;
                const dy = t.clientY - start.y;
                // 縦に動いた時は、ページのスクロールなので、見送る
                if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 10) {
                    start = null;
                    return;
                }
                // 開く操作は左向き、収納の操作は右向き。逆向きは、この操作ではない
                if (mode === "open" ? dx > INTENT_PX : dx < -INTENT_PX) {
                    start = null;
                    return;
                }
                if (Math.abs(dx) < INTENT_PX) return;
                dragging = true;
                if (mode === "open") edgeRef.current.begin();
                else edgeRef.current.beginClose();
                lastX = baseXRef.current;
            }
            // ページが横に動かないよう、引き出している間は、ブラウザの既定の動きを止める
            if (e.cancelable) e.preventDefault();
            const now = e.timeStamp; // 指が動いた時刻。処理が遅れて、まとめて届いても、速さがぶれない
            samples.push({ x: t.clientX, t: now });
            samples = samples.filter((s) => now - s.t <= 100);
            const first = samples[0];
            velocity = ((t.clientX - first.x) / Math.max(now - first.t, 16)) * 1000; // 16ミリ秒未満の短い間は、16ミリ秒として割る
            const x = fingerToX(t.clientX);
            lastX = x;
            drawerX.set(x);
            document.documentElement.style.setProperty("--recede-progress", String(1 - x / DRAWER_WIDTH));
        };
        window.addEventListener("touchstart", onStart, { passive: true });
        window.addEventListener("touchmove", onMove, { passive: false });
        const onEnd = () => finish(false);
        const onCancel = () => finish(true);
        window.addEventListener("touchend", onEnd, { passive: true });
        window.addEventListener("touchcancel", onCancel, { passive: true });
        window.addEventListener("blur", onCancel);
        document.addEventListener("visibilitychange", onCancel);
        return () => {
            window.removeEventListener("touchstart", onStart);
            window.removeEventListener("touchmove", onMove);
            window.removeEventListener("touchend", onEnd);
            window.removeEventListener("touchcancel", onCancel);
            window.removeEventListener("blur", onCancel);
            document.removeEventListener("visibilitychange", onCancel);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // 横の払いを、ブラウザに取らせない（履歴の移動や横スクロールに奪われると、touchcancel や、止められない touchmove になり、ドロワーが乱れる）。
    // ハンバーガーが見えている幅だけ。縦のスクロールとピンチは、そのまま。
    // ピンチインで拡大している間は、この制限を外す。pan-y のままだと、拡大した画面を、横にも斜めにも動かせない（2026-11-29、ユーザー報告）。
    // 拡大中は、横の払いでドロワーを開かない（onStart）ので、ブラウザに任せて問題が無い
    useEffect(() => {
        const html = document.documentElement;
        const vv = window.visualViewport;
        const update = () => {
            const visible = (document.querySelector<HTMLElement>("button[data-menu-toggle]")?.getClientRects().length ?? 0) > 0;
            const zoomed = (vv?.scale ?? 1) > 1.01;
            html.style.touchAction = visible && !zoomed ? "pan-y pinch-zoom" : "";
        };
        update();
        window.addEventListener("resize", update);
        vv?.addEventListener("resize", update);
        return () => {
            window.removeEventListener("resize", update);
            vv?.removeEventListener("resize", update);
            html.style.touchAction = "";
        };
    }, []);

    // 見張り。どの経路を通っても、閉じている間は「ドロワーは隠れ、ページは水平」、開いている間は「全開で、ページは傾く」に収束させる。
    useEffect(() => {
        const id = window.setInterval(() => {
            if (draggingRef.current || exitingRef.current) return;
            const html = document.documentElement;
            const state = recedeRef.current;
            if (!edgeRef.current.opened) {
                if (drawerX.isAnimating()) return;
                if (drawerX.get() !== DRAWER_WIDTH) drawerX.set(DRAWER_WIDTH);
                if (state.active || html.dataset.recede) {
                    window.clearTimeout(state.timer);
                    state.active = false;
                    endRecede(state.scrollY);
                }
            } else if (!drawerX.isAnimating() && drawerX.get() !== 0) {
                drawerX.set(0);
                if (state.active) setRecedePhase("tilt");
            }
        }, 400);
        return () => window.clearInterval(id);
    }, [drawerX]);

    // 項目を選ぶと、縦棒と輪の動きを見せてから、ドロワーを閉じる。
    const selectItem = (href: string) => {
        pickedRef.current = true;
        setSelected(href);
        window.setTimeout(closeDrawer, DRAWER_SELECT_MS);
    };

    // 項目の上を指でなぞる間、棒が指に付いて動く。離した所の項目へ移る
    // 項目がある横の行は、左右の余白も含めて、全て、その項目として扱う（2026-11-29、ユーザー指示）。縦は、項目の間の隙間の半分まで含める。
    // 横の位置は見ない。ドロワーの外へ出た指は、呼び出し側が、ドロワーの外として扱う
    const rowAt = (y: number): HTMLElement | null => {
        const nav = document.querySelector<HTMLElement>("nav[data-drawer]");
        if (!nav) return null;
        const items = Array.from(nav.querySelectorAll<HTMLElement>("[data-drawer-href]"));
        for (let i = 0; i < items.length; i++) {
            const r = items[i].getBoundingClientRect();
            const next = items[i + 1]?.getBoundingClientRect();
            const prev = items[i - 1]?.getBoundingClientRect();
            const top = prev ? (prev.bottom + r.top) / 2 : r.top;
            const bottom = next ? (r.bottom + next.top) / 2 : r.bottom;
            if (y >= top && y < bottom) return items[i];
        }
        return null;
    };
    const hrefAt = (_x: number, y: number) => rowAt(y)?.dataset.drawerHref ?? null;
    const onScrubDown = (e: React.PointerEvent) => {
        scrubRef.current = { x: e.clientX, y: e.clientY, axis: "none", start: hrefAt(e.clientX, e.clientY), from: selected, last: null };
    };
    // マウス（コンピューター）では、押さなくても、ポインターの下の項目が選ばれ、棒が追従する。離れると、今のページの項目へ戻る
    const pickedRef = useRef(false);
    const onScrubMove = (e: React.PointerEvent) => {
        const s = scrubRef.current;
        if (e.pointerType === "mouse" && e.buttons === 0 && !pickedRef.current) {
            const href = hrefAt(e.clientX, e.clientY);
            if (href) setSelected(href);
            return;
        }
        if (!s) return;
        if (s.axis === "none") {
            const dx = e.clientX - s.x;
            const dy = e.clientY - s.y;
            // 項目の外（余白）は、少し動いただけで、閉じる動きに入る。項目の上は、縦の項目移動を優先して、少し長く見る
            if (Math.hypot(dx, dy) < (s.start ? 8 : 3)) return;
            if (Math.abs(dx) > Math.abs(dy) && dx > 0) {
                s.axis = "close"; // 収納の引きは、window のタッチ処理が受け持つ
                return;
            }
            s.axis = "scrub";
        }
        if (s.axis !== "scrub") return;
        const href = hrefAt(e.clientX, e.clientY);
        if (href && href !== s.last) {
            s.last = href;
            setSelected(href);
        }
    };
    const onScrubUp = (e: React.PointerEvent) => {
        const s = scrubRef.current;
        scrubRef.current = null;
        if (!s || s.axis !== "scrub") return;
        const href = hrefAt(e.clientX, e.clientY);
        if (!href || href === s.start) {
            // 元の項目の上で離した時は、そのまま押した扱い（click が移動を担う）。項目の外なら、選びを戻す
            if (!href) setSelected(s.from);
            return;
        }
        pickedRef.current = true;
        setSelected(href);
        if (href.startsWith("/")) router.push(href);
        else window.open(href, "_self");
        window.setTimeout(closeDrawer, DRAWER_SELECT_MS);
    };

    return (
        <>
            {/* 画面が左右2つに分かれる端末の、左のサイドメニュー */}
            <FoldSideMenu />

            {/* ナビゲーションエリア */}
            {/* ドロワーを開いている間は、背景の押す範囲（z-70）とドロワー（z-80）より手前に出して、モード切り替えなどを押せるようにする */}
            <header className={`fixed top-6 right-6 lg:right-8 ${isOpen ? "z-[90]" : "z-50"} pointer-events-none fold:hidden`}>
                {/*
                  🌟 変更：ハンバーガーボタンもガラス風デザインに変更
                  - bg-surface-container-lowest/80, backdrop-blur-sm, border-glass-edge/60, shadow-blue-300/10
                */}
                {/* 画面の幅に関わらず（2026-11-29、ユーザー指示）、モード切り替えとハンバーガーを、1つのバーにする（daidai横丁のメニューと同じ作り）。
                    アカウントのメニューのボタンが、左の場所に入る（DaidaiYokochoMenu.tsx）。daidai横丁のページでは、お気に入りとカートも並ぶ */}
                <div className="relative pointer-events-auto flex items-center rounded-full bg-surface/80 backdrop-blur-md shadow-elevation-3 border border-outline-variant/60">
                    <div id={HEADER_BAR_SLOT_ID} className="flex items-center" />
                    {/* アカウントのメニューは、描画の後で読み込む（AccountMenuLoader）。読み込まれるまで、同じ大きさのスケルトンを出す。
                        メニューが場所に入ると（場所が空でなくなると）、隠れる */}
                    <div
                        aria-hidden="true"
                        className="flex items-center [#header-bar-slot:not(:empty)+&]:hidden"
                    >
                        <span className="flex h-12 w-12 items-center justify-center">
                            <Skeleton className="h-9 w-9 rounded-full" />
                        </span>
                        <span className="block h-6 w-px bg-outline/80" />
                    </div>
                    <div className="">
                        <ThemeToggle className="h-12 w-12" />
                    </div>
                    {/* 言語は、幅が狭い時は、バーが詰まるので、ここに出さず、ドロワーの中に置く（下） */}
                    <div className="hidden min-[640px]:block">
                        <LanguageMenu className="h-12 w-12" />
                    </div>
                    <span aria-hidden className="block h-6 w-px bg-outline/80" />
                    <button
                        aria-label={isOpen ? tHeader("menuClose") : tHeader("menuOpen")}
                        data-menu-toggle // ハンバーガーの目印。表示の文言は言語で変わるので、文言では探さない
                        className="flex h-12 w-12 items-center justify-center rounded-full hover:bg-surface-container-lowest/90 transition-colors duration-300 ease-m3-standard"
                        onClick={isOpen ? closeDrawer : openDrawer}
                    >
                        <div className="space-y-1">
                            <span className="block w-5 h-0.5 bg-on-surface"></span>
                            <span className="block w-5 h-0.5 bg-on-surface"></span>
                            <span className="block w-5 h-0.5 bg-on-surface"></span>
                        </div>
                    </button>
                </div>
            </header>

            {/* ドロワーメニュー */}
            <AnimatePresence
                initial={!restored} // 作り直された時は、既に開いていたので、出てくる動きを付けない
                onExitComplete={() => {
                    exitingRef.current = false;
                    pickedRef.current = false;
                    drawerX.set(DRAWER_WIDTH); // 次に開く時は、必ず隠れた位置から
                    setEdgeDragging(false);
                }}
            >
                {isOpen && (
                    <>
                        {/* スマホの縦画面では、傾いたページが背景になるので、暗幕は付けない。押すと閉じる範囲だけ残す */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0, pointerEvents: "none" }} // 退場の間も、背景がハンバーガーを覆って、押しを吸わないようにする
                            onClick={closeDrawer}
                            className={`fixed inset-0 z-[70] pointer-events-auto ${recede ? "" : "bg-black/20"}`}
                        />
                        {/*
                          🌟 変更1：メニュー本体を半透明の磨りガラスデザインに変更
                          - bg-surface-container-lowest/80, backdrop-blur-md, border-l border-glass-edge/40

                          🌟 変更2：右スワイプで閉じる高機能ドラッグ処理を追加
                          - drag="x" で横方向のみドラッグ可能に。
                          - 右側（画面外）へのみ最大256pxスライド出来るように制限。
                          - 80px以上右へスワイプされたら自動的にメニューを閉じます（onDragEnd）。
                        */}
                        <motion.nav
                            data-drawer
                            onPointerDown={onScrubDown}
                            onPointerMove={onScrubMove}
                            onPointerUp={onScrubUp}
                            onPointerCancel={() => { scrubRef.current = null; }}
                            onClick={(e) => {
                                // 項目の文字の外（行の余白）を押した時も、その行の項目を押した扱いにする
                                if ((e.target as Element).closest("a")) return;
                                rowAt(e.clientY)?.click();
                            }}
                            onPointerLeave={(e) => {
                                if (e.pointerType === "mouse" && !pickedRef.current && e.buttons === 0) selectCurrent();
                            }}
                            style={{ x: drawerX, touchAction: "none" }} // 縦は、テキストの範囲だけの高さにして、画面の中央に置く。ホバーできる端末（PC）だけ、上寄せ（globals.css の nav[data-drawer]）
                            // 描画の位置は、どんな値が入っても、0〜全幅に絞る。ドロワーが、全開の位置より左に描かれることを、作りの上で無くす
                            transformTemplate={({ x }) => `translateX(${Math.min(Math.max(Number.parseFloat(String(x ?? 0)) || 0, 0), DRAWER_WIDTH)}px) translateY(var(--drawer-y, -50%))`}
                            initial={{ x: DRAWER_WIDTH }}
                            animate={edgeDragging ? undefined : { x: 0 }} // 右端から引き出している間は、指が位置を決める
                            exit={{ x: DRAWER_WIDTH, pointerEvents: "none" }}
                            transition={{ type: "spring", damping: 25, restDelta: 0.5, restSpeed: 5 }} // 残りが0.5px未満で止める。既定のままだと、見えない尾が長く続き、退場の完了が遅れる
                            /* 掴んでスライドできることが感覚的にわかるよう、カーソル表現を追加しています */
                            className="fixed top-1/2 right-0 w-64 bg-surface/80 backdrop-blur-md z-[80] p-10 flex flex-col gap-6 pointer-events-auto shadow-elevation-3 rounded-l-3xl border-y border-l border-outline-variant/60 text-on-surface cursor-grab active:cursor-grabbing select-none"
                        >
                            {/* 左端の細い縦線が、棒の通る線路。項目は、時間差を付けて、薄い状態から現れる */}
                            <div ref={railRef} className="relative flex flex-col gap-6">
                                <span aria-hidden className="absolute left-0 inset-y-0 w-px bg-outline-variant" />
                                <span ref={barRef} aria-hidden className="absolute left-0 top-0 w-[3px] rounded-full bg-on-surface [@media(hover:hover)]:bg-primary opacity-0" />
                                {navItems.map((item, index) => (
                                    <motion.div
                                        key={item.href}
                                        initial={{ opacity: 0, x: 14 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ duration: 0.3, delay: 0.1 + index * 0.04, ease: EASE_M3 }}
                                    >
                                        <DrawerLink
                                            href={item.href}
                                            selected={selected === item.href}
                                            onSelect={() => selectItem(item.href)}
                                        >
                                            {item.labelKey ? tHeader(`nav.${item.labelKey}`) : item.label}
                                        </DrawerLink>
                                    </motion.div>
                                ))}
                            </div>
                            {/* 言語。バーに出さない幅（640px未満）だけ。押した操作が、ドロワーの項目の選択や、なぞる操作へ伝わらないようにする */}
                            <div
                                className="min-[640px]:hidden border-t border-outline-variant/60 pt-5"
                                onPointerDown={(e) => e.stopPropagation()}
                                onClick={(e) => e.stopPropagation()}
                            >
                                <LanguageSwitcher label={tHeader("language")} />
                            </div>
                        </motion.nav>
                    </>
                )}
            </AnimatePresence>
        </>
    );
}
