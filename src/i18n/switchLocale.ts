import type { Locale } from "@/i18n/routing";

// 新しい言語の画面が描かれるのを待つための解決関数。LocaleChangeWatcher が呼ぶ
let pending: (() => void) | null = null;

/** 新しい言語の画面が描かれた後に、待っている切り替えを進める */
export function resolveLocaleSwitch(): void {
    const resolve = pending;
    if (!resolve) return;
    pending = null;
    requestAnimationFrame(() => resolve());
}

// 右のドロワーが、今、開いているか。ヘッダーが、開閉のたびに報告する。
// 言語の切り替えで画面が切り替わると、ヘッダーも作り直され、状態が消える。新しいヘッダーは、
// 作り直された時点で、ドロワーが開いていたなら、開いたまま始まる（Header.tsx）。ドロワーは、言語の切り替えでは、収納しない。
// 押した瞬間に覚えると、画面が消える間に収納された時に、閉じたはずのドロワーが、開いて現れてしまう
let drawerOpenNow = false;

export function reportDrawerOpen(open: boolean): void {
    drawerOpenNow = open;
}

/** 作り直された後のヘッダーが、一度だけ呼ぶ。言語の切り替えの最中で、直前までドロワーが開いていたら true */
export function takeKeepDrawerOpen(): boolean {
    return switching && drawerOpenNow;
}

type Replace = (href: string, options: { locale: Locale; scroll?: boolean }) => void;

// 切り替えの直前のスクロール位置。画面内の遷移は、既定で最上部へ戻すので、scroll: false にして、描画の前に、LocaleChangeWatcher が戻す
let savedScrollY: number | null = null;

/** 切り替えの前に覚えたスクロール位置を、一度だけ返す */
export function takeSavedScrollY(): number | null {
    const y = savedScrollY;
    savedScrollY = null;
    return y;
}

// 古い画面が滲んで消える時間と、新しい画面が滲んで現れる時間（globals.css の `body[data-locale-switching]` の transition と同じ値にする）。
// 切り替えに時間が掛かる間も、画面が止まって見えないよう、長めにしている
export const LOCALE_FADE_MS = 600;
// 描画を待つ上限。超えたら、そのまま新しい画面を出す
const MAX_WAIT_MS = 4000;

// 切り替えの状態。画面が切り替わる時に、React が `<html>`・`<body>` の属性を付け直し、付けた値が消えるので、
// 状態は、ここに持ち、DOM の属性には、LocaleChangeWatcher が描画の前に、付け直す
let switching = false;
let leaving = false;

/** 状態を、`<body>` の属性へ反映する。滲みの見た目は、globals.css の `body[data-locale-switching]`・`body[data-locale-leaving]` */
export function applyLocaleSwitchState(): void {
    const body = document.body;
    body.toggleAttribute("data-locale-switching", switching);
    body.toggleAttribute("data-locale-leaving", leaving);
}

/**
 * 言語を切り替える。読み込み直しはせず、画面内の遷移で切り替える。
 * 押した瞬間に、今の画面を、動いたまま滲ませて消し始める（`body[data-locale-leaving]`、globals.css）。
 * 切り替えの完了を待つ間も、粒子は動き続けるので、止まって見えない。
 * 消え切ったら遷移を始め、新しい言語の画面が描かれたら、`data-locale-leaving` を外し、新しい画面が滲んで現れる。
 * pathname は、言語の接頭辞を含まない現在のパス（next-intl の `usePathname` の値）。
 */
export function switchLocale(replace: Replace, pathname: string, locale: Locale): void {
    if (switching) return; // 切り替え中は、重ねて始めない
    const href = `${pathname}${window.location.search}${window.location.hash}`;
    savedScrollY = window.scrollY;

    switching = true;
    leaving = true;
    applyLocaleSwitchState();

    // 今の画面が、滲んで消え切ってから、遷移を始める。先に始めると、ローカルのように速い時は、消える途中で、新しい画面に入れ替わる。
    // 待つ間も、粒子は動き続ける。新しい画面が描かれたら、leaving を外して、滲んで現れる
    let finished = false;
    const finish = () => {
        if (finished) return;
        finished = true;
        window.clearTimeout(timer);
        leaving = false;
        applyLocaleSwitchState();
        window.setTimeout(() => {
            switching = false;
            applyLocaleSwitchState();
        }, LOCALE_FADE_MS + 50);
    };
    let timer = 0;
    window.setTimeout(() => {
        timer = window.setTimeout(finish, MAX_WAIT_MS);
        pending = finish;
        replace(href, { locale, scroll: false });
    }, LOCALE_FADE_MS);
}
