"use client";

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { doc, getDoc } from "firebase/firestore";
import { motion, AnimatePresence } from "framer-motion";
import { Bell, Heart, KeyRound, LogOut, PackageCheck, PenTool, ShoppingCart, Trash2, Users } from "lucide-react";
import { db } from "@/lib/firebase";
import { auth, onAuthStateChanged, signOut, type User } from "@/lib/firebaseAuth";
import { useGoogleSignIn } from "@/hooks/useGoogleSignIn";
import AccountDeleteDialog from "@/components/AccountDeleteDialog";
import PersonIcon from "./PersonIcon";
import ProfileEditModal from "./ProfileEditModal";
import { Skeleton } from "@/components/Skeleton";
import OnboardingModal from "./OnboardingModal";
import PasskeySignInDialog from "./PasskeySignInDialog";
import PasskeyRecoveryDialog from "./PasskeyRecoveryDialog";
import { usePasskeyAuth } from "@/hooks/usePasskeyAuth";
import { useCart } from "@/components/CartProvider";
import GoogleSignInButton from "@/components/GoogleSignInButton";
import { formatUnreadCount } from "@/lib/notices";
import { fetchUnreadCount } from "@/lib/noticesClient";
import { usePathname } from "next/navigation";
import { HEADER_BAR_SLOT_ID, useHeaderBarMerged } from "@/lib/usePhonePortrait";
import { publishChipCount, useShownChipCount } from "@/lib/chipCount";

interface OwnProfile {
    rhingSeed: string;
    nickname: string | null;
    iconUrl: string | null;
    onboarded: boolean;
}

// users/{uid}はログイン済みユーザーなら誰でも読めるため、本人の分もクライアント
// から直接読む。呼び名・アイコンはdaidai横丁専用のdaidaiNickname/daidaiIconUrl
// のみを見る（DaiDai本体の身だしなみ=icons[]/nicknames[]は借用しない。
// 初回ログイン時にOnboardingModalで本人に設定してもらう設計のため）。
async function fetchOwnProfile(uid: string): Promise<OwnProfile | null> {
    try {
        const snapshot = await getDoc(doc(db, "users", uid));
        if (!snapshot.exists()) {
            console.warn("プロフィール（users/{uid}）が有りません:", uid);
            return null;
        }
        const data = snapshot.data();
        return {
            rhingSeed: typeof data.rhingSeed === "string" ? data.rhingSeed : "",
            nickname: typeof data.daidaiNickname === "string" ? data.daidaiNickname : null,
            iconUrl: typeof data.daidaiIconUrl === "string" ? data.daidaiIconUrl : null,
            onboarded: data.daidaiOnboarded === true,
        };
    } catch (err) {
        // VPN・拡張機能などでFirestoreに届かないときも、ここに来る（画面は、Googleの表示名で代用する）
        console.error("プロフィールを読み込めませんでした:", err);
        return null;
    }
}

// お気に入り・カートのバーの中の、1つ分のボタン
const quickIconClass =
    "flex items-center justify-center w-12 h-12 hover:bg-surface-container-lowest/90 transition-colors duration-300";

const menuItemClass =
    "flex items-center gap-3 w-full text-left px-4 py-2.5 rounded-xl text-sm text-on-surface-variant font-bold hover:bg-surface-container-lowest/70 hover:text-blue-600 transition-colors";

export default function DaidaiYokochoMenu() {
    const containerRef = useRef<HTMLDivElement>(null);
    const [open, setOpen] = useState(false);
    const [user, setUser] = useState<User | null>(null);
    const [authReady, setAuthReady] = useState(false);
    // どのアカウントの、プロフィールを読み込んだか（uidで突き合わせて、読み込み中と、失敗・未設定を区別する）。
    // profile: null は、読み込みに失敗した、またはドキュメントが無い場合
    const [profileState, setProfileState] = useState<{ uid: string; profile: OwnProfile | null } | null>(null);
    const setProfile = (update: (prev: OwnProfile | null) => OwnProfile | null) =>
        setProfileState((s) => (s ? { ...s, profile: update(s.profile) } : s));
    const [showDeleteDialog, setShowDeleteDialog] = useState(false);
    const [showProfileEdit, setShowProfileEdit] = useState(false);
    const [showOnboarding, setShowOnboarding] = useState(false);
    const [showPasskeySignIn, setShowPasskeySignIn] = useState(false);
    const [showPasskeyRecovery, setShowPasskeyRecovery] = useState(false);
    const { mode, redirecting, startGoogleRedirect, buttonContainerRef, error, resolver, code, handleCodeChange, handleCodePaste, submitTotpCode, submitting, cancelMfa } =
        useGoogleSignIn();
    const { submitting: registeringPasskey, error: passkeyRegisterError, registerWithPasskey } = usePasskeyAuth();

    useEffect(() => onAuthStateChanged(auth, (u) => {
        setUser(u);
        setAuthReady(true);
    }), []);

    useEffect(() => {
        if (!user) return;
        let cancelled = false;
        fetchOwnProfile(user.uid).then(async (p) => {
            if (cancelled) return;
            setProfileState({ uid: user.uid, profile: p });
            // 初回ログイン（daidaiOnboarded未達成）ならアカウントメニューを
            // 開かなくても自動でオンボーディングを表示する。ただし、管理者のアカウント
            // （管理者クレーム、DaiDaiが管理者に居住地アンケートを出さないのと同じ）には出さない。
            // 呼び名・アイコンは、メニューから後で設定できる。
            if (p && !p.onboarded) {
                const isAdmin = await user
                    .getIdTokenResult()
                    .then((token) => token.claims.admin === true)
                    .catch(() => false);
                if (!cancelled && !isAdmin) setShowOnboarding(true);
            }
        });
        return () => {
            cancelled = true;
        };
    }, [user]);

    // パネル外クリックで閉じる（ドロップダウンなので暗いオーバーレイは使わない）。
    useEffect(() => {
        if (!open) return;
        const handleClick = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClick);
        return () => document.removeEventListener("mousedown", handleClick);
    }, [open]);

    // ログアウト直後も直前のプロフィールを表示し続けないよう、描画時にuserと
    // 突き合わせる（setState-in-effectを避けるため、effect内ではリセットしない）。
    const profileLoaded = !!user && profileState?.uid === user.uid;
    const displayProfile = profileLoaded ? profileState.profile : null;
    // ログイン済みで、プロフィールを読み込み中（呼び名・アイコンが、あとから変わってちらつくのを避ける）
    const profileLoading = !!user && authReady && !profileLoaded;

    // 未読のお知らせの数。メニューの表示時と、ページを移った時に取りにいく（常時の待ち受けはしない）
    const pathname = usePathname();
    const [unread, setUnread] = useState(0);
    useEffect(() => {
        if (!user) return;
        let cancelled = false;
        fetchUnreadCount(user.uid)
            .then((n) => {
                if (!cancelled) setUnread(n);
            })
            .catch(() => {});
        return () => {
            cancelled = true;
        };
    }, [user, pathname]);
    // お知らせのページを開いている間は、既読になるため0として扱う
    const unreadLabel = user && pathname !== "/daidai-yokocho/notices" ? formatUnreadCount(unread) : null;

    const { totalCount: realCartCount, favoriteCount: realFavoriteCount } = useCart();
    // 追加した分の件数は、点がチップに着くまで、表示に含めない（lib/chipCount.ts）
    useEffect(() => publishChipCount("cart", realCartCount), [realCartCount]);
    useEffect(() => publishChipCount("favorite", realFavoriteCount), [realFavoriteCount]);
    const cartCount = useShownChipCount("cart");
    const favoriteCount = useShownChipCount("favorite");
    const close = () => setOpen(false);

    const handleAccountDeleted = async () => {
        setShowDeleteDialog(false);
        close();
        await signOut();
    };

    // ハンバーガーのバーが出ている画面（折りたたみ端末のサイドメニューの時を除く全ての画面）では、ヘッダーの右上のバーの中（ハンバーガーとモード切り替えの左）へ入れて、1つのバーにする。
    // それ以外では、今までどおり、ヘッダーの下に固定する
    const headerSlot = useSyncExternalStore(
        () => () => {},
        () => document.getElementById(HEADER_BAR_SLOT_ID),
        () => null,
    );
    const merged = useHeaderBarMerged(headerSlot);
    // ヘッダーのバーへ入る時と、出る時に、横へ滑らせる（2026-11-29、ユーザー指示）。
    // 幅は、固定の px ではなく、グリッドの列の 0fr と 1fr の間で動かす。入る間に、ログインの確認が終わって、お気に入りとカートが増えても、列が中身に合わせて伸びるので、途中で切れて、最後に飛ぶことが無い。
    // 以前は、入る時に測った幅（ログインの確認前の、狭い幅）まで動かしていた。そのため、確認が終わると、増えた分が隠れ、終わった瞬間に、残りが一気に現れた。
    // 入る: 列を 0fr から広げながら、右から滑り込む。バーは右端に固定なので、ハンバーガーとモード切り替えは、右へ寄った位置から、元の位置へ滑って戻る。
    // 出る: このメニューは、ページの移動で、描画ごと消える。消える直前（layout effect の片付け。DOM を外す前）に、今の見た目を複製して、バーの中へ残し、その複製を畳んで消す。
    const slideRef = useRef<HTMLDivElement>(null);
    const slideElRef = useRef<HTMLElement | null>(null);
    // ログインの確認と、プロフィールの読み込みが終わるまでは、畳んで隠したまま待つ。
    // 待たずに入ると、動いている途中で、お気に入りとカートが現れ、バーの幅が、一気に増える。
    const slideReady = authReady && !profileLoading;
    const enteredRef = useRef(false);
    useLayoutEffect(() => {
        const wrap = slideRef.current;
        const el = containerRef.current;
        if (!merged || !wrap || !el) {
            slideElRef.current = null;
            return;
        }
        slideElRef.current = wrap;
        // 一度入った後に、ログインやプロフィールの読み込みで、また待ち状態に戻っても、畳み直さない
        if (enteredRef.current) return;
        if (!slideReady) {
            wrap.style.gridTemplateColumns = "0fr";
            wrap.style.opacity = "0";
            el.style.overflow = "hidden";
            return;
        }
        enteredRef.current = true;
        wrap.style.gridTemplateColumns = "";
        wrap.style.opacity = "";
        el.style.overflow = "hidden";
        const anim = wrap.animate(
            [
                { gridTemplateColumns: "0fr", opacity: 0, transform: "translateX(32px)" },
                { gridTemplateColumns: "1fr", opacity: 1, transform: "translateX(0)" },
            ],
            { duration: 1050, easing: "cubic-bezier(0.2, 0, 0, 1)" },
        );
        const done = () => {
            el.style.overflow = "";
        };
        anim.onfinish = done;
        anim.oncancel = done;
    }, [merged, slideReady]);
    useLayoutEffect(() => {
        const mountedAt = performance.now();
        return () => {
            // 開発モードの StrictMode は、描画の直後に、片付けを試しに呼ぶ。本当に消える時だけ、複製を残す
            if (performance.now() - mountedAt < 100) return;
            const wrap = slideElRef.current;
            const parent = wrap?.parentElement;
            if (!wrap || !parent) return;
            const ghost = wrap.cloneNode(true) as HTMLElement;
            ghost.setAttribute("aria-hidden", "true");
            ghost.setAttribute("inert", "");
            const inner = ghost.firstElementChild as HTMLElement | null;
            if (inner) inner.style.overflow = "hidden";
            parent.insertBefore(ghost, wrap);
            const anim = ghost.animate(
                [
                    { gridTemplateColumns: "1fr", opacity: 1, transform: "translateX(0)" },
                    { gridTemplateColumns: "0fr", opacity: 0, transform: "translateX(32px)" },
                ],
                { duration: 1050, easing: "cubic-bezier(0.2, 0, 0, 1)", fill: "forwards" },
            );
            anim.onfinish = () => ghost.remove();
            anim.oncancel = () => ghost.remove();
        };
    }, []);
    const dividerClass = merged ? "block h-6 w-px bg-outline/80" : "block h-px w-6 md:h-6 md:w-px bg-outline/80";

    const core = (
        <div ref={containerRef} className={merged ? "flex min-w-0 items-center" : "recede-hide fixed top-24 right-6 lg:top-28 lg:right-8 z-40"}>
            {/* 入った時は、開いた一覧の位置の基準を、ヘッダーのバー（relative）にする。基準を、この中に置かない */}
            <div className={merged ? "flex items-center" : "relative"}>
                    {/* お気に入り・カート・アカウントを1つのバーにする（モバイルは縦、PCは横）。お気に入りとカートは、ログイン中だけ */}
                    <nav
                        aria-label="お気に入り・カート・アカウント"
                        className={
                            merged
                                ? "flex flex-row items-center"
                                : "flex flex-col-reverse md:flex-row items-center bg-surface-container-lowest/80 backdrop-blur-md rounded-full shadow-lg border border-glass-edge/60 shadow-blue-300/10 overflow-hidden"
                        }
                    >
                        {user && (
                            <>
                                <Link
                                    href="/daidai-yokocho/favorites"
                                    data-fly-target="favorite"
                                    aria-label={favoriteCount > 0 ? `お気に入り（${favoriteCount}件）` : "お気に入り"}
                                    className={`relative ${quickIconClass} ${merged ? "rounded-full" : ""}`}
                                >
                                    <Heart className="w-5 h-5 text-on-surface-variant" />
                                    {favoriteCount > 0 && (
                                        <span data-fly-badge className="pointer-events-none absolute top-1 right-1 min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                                            {favoriteCount}
                                        </span>
                                    )}
                                </Link>
                                <span aria-hidden className={dividerClass} />
                                <Link
                                    href="/daidai-yokocho/cart"
                                    data-fly-target="cart"
                                    aria-label={cartCount > 0 ? `カート（${cartCount}件）` : "カート"}
                                    className={`relative ${quickIconClass} ${merged ? "rounded-full" : ""}`}
                                >
                                    <ShoppingCart className="w-5 h-5 text-on-surface-variant" />
                                    {cartCount > 0 && (
                                        <span data-fly-badge className="pointer-events-none absolute top-1 right-1 min-w-4 h-4 px-1 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center">
                                            {cartCount}
                                        </span>
                                    )}
                                </Link>
                                <span aria-hidden className={dividerClass} />
                            </>
                        )}
                        <button
                            onClick={() => setOpen((o) => !o)}
                            aria-label="アカウント設定を開く"
                            aria-expanded={open}
                            className={`relative ${quickIconClass} ${merged ? "rounded-full" : ""}`}
                        >
                            {unreadLabel && (
                                <span aria-label="未読のお知らせが有ります" className="pointer-events-none absolute top-2 right-2 w-2.5 h-2.5 rounded-full bg-red-500 border border-glass-edge" />
                            )}
                            {profileLoading ? (
                                <Skeleton className="w-9 h-9 rounded-full" />
                            ) : displayProfile?.iconUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={displayProfile.iconUrl} alt="" className="w-9 h-9 rounded-full object-cover" />
                            ) : (
                                <PersonIcon className="w-6 h-6 text-on-surface-variant" />
                            )}
                        </button>
                        {merged && <span aria-hidden className={dividerClass} />}
                    </nav>

                <AnimatePresence>
                    {open && (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: -4 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: -4 }}
                            transition={{ duration: 0.15 }}
                            className="absolute top-full right-0 mt-2 w-72 bg-surface-container-lowest/90 backdrop-blur-md rounded-2xl shadow-2xl border border-glass-edge/70 p-4 flex flex-col gap-2"
                        >
                            <div className="mb-1">
                                {!authReady ? null : user ? (
                                    <button
                                        onClick={() => {
                                            setOpen(false);
                                            setShowProfileEdit(true);
                                        }}
                                        className="flex items-center gap-3 px-1 py-1.5 w-full rounded-xl hover:bg-surface-container-lowest/70 transition-colors"
                                    >
                                        {profileLoading ? (
                                            <Skeleton className="w-12 h-12 rounded-full shrink-0" />
                                        ) : displayProfile?.iconUrl ? (
                                            // eslint-disable-next-line @next/next/no-img-element
                                            <img
                                                src={displayProfile.iconUrl}
                                                alt=""
                                                className="w-12 h-12 rounded-full object-cover border border-glass-edge/80 shrink-0"
                                            />
                                        ) : (
                                            <div className="w-12 h-12 rounded-full bg-outline-variant shrink-0" />
                                        )}
                                        <div className="min-w-0 text-left">
                                            {profileLoading ? (
                                                <div className="flex flex-col gap-1.5">
                                                    <Skeleton className="h-4 w-28 rounded-full" />
                                                    <Skeleton className="h-3 w-16 rounded-full" />
                                                </div>
                                            ) : (
                                                <>
                                                    <p className="font-bold text-on-surface truncate">
                                                        {displayProfile?.nickname ?? user.displayName ?? "DaiDaiアカウント"}
                                                    </p>
                                                    {displayProfile?.rhingSeed && (
                                                        <p className="text-xs text-outline truncate">@{displayProfile.rhingSeed}</p>
                                                    )}
                                                </>
                                            )}
                                        </div>
                                    </button>
                                ) : resolver ? (
                                    <form
                                        onSubmit={(e) => {
                                            e.preventDefault();
                                            if (submitting || !code.trim()) return;
                                            submitTotpCode();
                                        }}
                                        className="flex flex-col gap-3 px-1"
                                    >
                                        <p className="text-sm text-on-surface-variant">認証アプリの6桁コードを入力してください</p>
                                        <input
                                            value={code}
                                            onChange={(e) => handleCodeChange(e.target.value)}
                                            onPaste={(e) => {
                                                if (handleCodePaste(e.clipboardData.getData("text"))) e.preventDefault();
                                            }}
                                            placeholder="123456"
                                            inputMode="numeric"
                                            maxLength={6}
                                            autoFocus
                                            className="w-full text-center rounded-lg border border-outline/50 px-4 py-2 text-lg tracking-widest"
                                        />
                                        <div className="flex gap-2">
                                            <button
                                                type="button"
                                                onClick={cancelMfa}
                                                className="flex-1 px-4 py-2 rounded-full border border-primary/50 text-primary hover:bg-primary-container/60 transition text-sm"
                                            >
                                                キャンセル
                                            </button>
                                            <button
                                                type="submit"
                                                disabled={submitting || !code.trim()}
                                                className="flex-1 bg-primary text-on-primary px-4 py-2 rounded-full hover:bg-primary/90 transition shadow disabled:opacity-50 text-sm"
                                            >
                                                {submitting ? "確認中..." : "確認"}
                                            </button>
                                        </div>
                                    </form>
                                ) : (
                                    <div className="flex flex-col items-center gap-3">
                                        <GoogleSignInButton mode={mode} redirecting={redirecting} onRedirect={startGoogleRedirect} containerRef={buttonContainerRef} />
                                        <div className="w-full border-t border-outline-variant/70" />
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setOpen(false);
                                                setShowPasskeySignIn(true);
                                            }}
                                            className="flex items-center justify-center gap-2 w-full px-4 py-2 rounded-full border border-outline/50 text-sm text-on-surface-variant hover:bg-surface-container-lowest/70 transition-colors"
                                        >
                                            <KeyRound className="w-4 h-4" />
                                            パスキーでログイン
                                        </button>
                                        <button
                                            type="button"
                                            disabled={registeringPasskey}
                                            onClick={async () => {
                                                try {
                                                    await registerWithPasskey();
                                                    setOpen(false);
                                                } catch {
                                                    // エラー表示はpasskeyRegisterErrorに反映済み
                                                }
                                            }}
                                            className="text-xs text-on-surface-subtle hover:text-on-surface transition-colors disabled:opacity-50"
                                        >
                                            {registeringPasskey ? "作成中..." : "Rhing Seedでアカウントを作成"}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setOpen(false);
                                                setShowPasskeyRecovery(true);
                                            }}
                                            className="text-xs text-on-surface-subtle hover:text-on-surface transition-colors"
                                        >
                                            パスキーが使えない場合
                                        </button>
                                        {passkeyRegisterError && (
                                            <p className="text-xs text-red-600 dark:text-red-400">{passkeyRegisterError}</p>
                                        )}
                                    </div>
                                )}
                                {error && <p className="mt-2 text-xs text-red-600 dark:text-red-400 px-1">{error}</p>}
                            </div>

                            {user && !resolver && (
                                <div className="flex flex-col gap-0.5 border-t border-outline-variant/70 pt-2">
                                    <Link href="/daidai-yokocho/notices" onClick={close} className={menuItemClass}>
                                        <Bell className="w-4 h-4 shrink-0" />
                                        <span className="flex-1">お知らせ</span>
                                        {unreadLabel && (
                                            <span className="min-w-5 h-5 px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                                                {unreadLabel}
                                            </span>
                                        )}
                                    </Link>
                                    <Link href="/daidai-yokocho/owned" onClick={close} className={menuItemClass}>
                                        <PackageCheck className="w-4 h-4 shrink-0" />
                                        購入済み
                                    </Link>
                                    <Link href="/daidai-yokocho/follows" onClick={close} className={menuItemClass}>
                                        <Users className="w-4 h-4 shrink-0" />
                                        フォロー中のクリエイター
                                    </Link>
                                    <Link href="/daidai-yokocho/cart" onClick={close} className={menuItemClass}>
                                        <ShoppingCart className="w-4 h-4 shrink-0" />
                                        <span className="flex-1">カート</span>
                                        {cartCount > 0 && (
                                            <span className="min-w-5 h-5 px-1 rounded-full bg-blue-600 text-white text-[10px] flex items-center justify-center">
                                                {cartCount}
                                            </span>
                                        )}
                                    </Link>
                                    <Link href="/daidai-yokocho/favorites" onClick={close} className={menuItemClass}>
                                        <Heart className="w-4 h-4 shrink-0" />
                                        <span className="flex-1">お気に入り</span>
                                        {favoriteCount > 0 && (
                                            <span className="min-w-5 h-5 px-1 rounded-full bg-rose-500 text-white text-[10px] flex items-center justify-center">
                                                {favoriteCount}
                                            </span>
                                        )}
                                    </Link>
                                    <Link href="/daidai-yokocho/creator" onClick={close} className={menuItemClass}>
                                        <PenTool className="w-4 h-4 shrink-0" />
                                        作成と管理
                                    </Link>
                                    <button
                                        onClick={() => {
                                            close();
                                            signOut();
                                        }}
                                        className={menuItemClass}
                                    >
                                        <LogOut className="w-4 h-4 shrink-0" />
                                        ログアウト
                                    </button>
                                    <button
                                        onClick={() => {
                                            close();
                                            setShowDeleteDialog(true);
                                        }}
                                        className={`${menuItemClass} text-red-600 dark:text-red-400 hover:text-red-700`}
                                    >
                                        <Trash2 className="w-4 h-4 shrink-0" />
                                        アカウント削除
                                    </button>
                                </div>
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>
                </div>
            </div>
    );
    const bar = merged ? (
        <div ref={slideRef} className="grid grid-cols-[1fr]">
            {core}
        </div>
    ) : (
        core
    );

    return (
        <>
            {merged && headerSlot ? createPortal(bar, headerSlot) : bar}

            {showProfileEdit && user && (
                <AnimatePresence>
                    <ProfileEditModal
                        uid={user.uid}
                        current={{
                            nickname: displayProfile?.nickname ?? null,
                            iconUrl: displayProfile?.iconUrl ?? null,
                            rhingSeed: displayProfile?.rhingSeed ?? "",
                        }}
                        onClose={() => setShowProfileEdit(false)}
                        onSaved={(next) => {
                            setProfile((prev) => (prev ? { ...prev, ...next } : prev));
                            setShowProfileEdit(false);
                        }}
                    />
                </AnimatePresence>
            )}

            {showOnboarding && user && (
                <AnimatePresence>
                    <OnboardingModal
                        uid={user.uid}
                        onDone={(next) => {
                            setProfile((prev) => (prev ? { ...prev, ...next, onboarded: true } : prev));
                            setShowOnboarding(false);
                        }}
                    />
                </AnimatePresence>
            )}

            {showPasskeySignIn && (
                <AnimatePresence>
                    <PasskeySignInDialog
                        onClose={() => setShowPasskeySignIn(false)}
                        onSignedIn={() => setShowPasskeySignIn(false)}
                    />
                </AnimatePresence>
            )}

            {showPasskeyRecovery && (
                <AnimatePresence>
                    <PasskeyRecoveryDialog
                        onClose={() => setShowPasskeyRecovery(false)}
                        onRecovered={() => setShowPasskeyRecovery(false)}
                    />
                </AnimatePresence>
            )}

            {showDeleteDialog && user && (
                <AnimatePresence>
                    <AccountDeleteDialog
                        uid={user.uid}
                        onClose={() => setShowDeleteDialog(false)}
                        onDeleted={handleAccountDeleted}
                    />
                </AnimatePresence>
            )}
        </>
    );
}
