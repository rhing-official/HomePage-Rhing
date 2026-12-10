"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { doc, getDoc } from "firebase/firestore";
import { motion, AnimatePresence } from "framer-motion";
import { Bell, Heart, KeyRound, LogOut, PackageCheck, PenTool, ShoppingCart, Store, Trash2, Users } from "lucide-react";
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
import GoogleSignInButton from "@/components/GoogleSignInButton";
import { formatUnreadCount } from "@/lib/notices";
import { fetchUnreadCount } from "@/lib/noticesClient";
import { usePathname } from "@/i18n/navigation";
import { HEADER_BAR_SLOT_ID, useHeaderBarMerged } from "@/lib/usePhonePortrait";
import { useShownChipCount } from "@/lib/chipCount";
import { ACCOUNT_CHIPS_SLOT_ID, quickIconClass } from "./YokochoQuickIcons";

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
// 最後に表示した本人のアイコンと呼び名。ログインの確認と、プロフィールの取得が終わるまでの間、これで本人のアイコンを描く。
// 確認の結果が、未ログイン、または別の uid なら、破棄する。
const ACCOUNT_HINT_KEY = "rhing_account_hint";
interface AccountHint {
    uid: string;
    iconUrl: string | null;
    nickname: string | null;
}
function readAccountHint(): AccountHint | null {
    try {
        const raw = window.localStorage.getItem(ACCOUNT_HINT_KEY);
        if (!raw) return null;
        const v = JSON.parse(raw);
        if (typeof v?.uid !== "string") return null;
        return { uid: v.uid, iconUrl: typeof v.iconUrl === "string" ? v.iconUrl : null, nickname: typeof v.nickname === "string" ? v.nickname : null };
    } catch {
        return null;
    }
}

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

const menuItemClass =
    "flex items-center gap-3 w-full text-left px-4 py-2.5 rounded-xl text-sm text-on-surface-variant font-bold hover:bg-surface-container-lowest/70 hover:text-blue-600 transition-colors";

export default function DaidaiYokochoMenu() {
    const t = useTranslations("accountMenu");
    const containerRef = useRef<HTMLDivElement>(null);
    const pathname = usePathname();
    // daidai横丁のページか。カートとお気に入りのチップと、横丁の項目と、オンボーディングは、ここだけ
    const inYokocho = pathname.startsWith("/daidai-yokocho");
    const [open, setOpen] = useState(false);
    const [user, setUser] = useState<User | null>(null);
    const [authReady, setAuthReady] = useState(false);
    // 前に表示した、本人のアイコン。このメニューは、描画の後に読み込む（AccountMenuLoader）ので、最初の描画から、ブラウザで動く
    const [hint] = useState<AccountHint | null>(() => (typeof window === "undefined" ? null : readAccountHint()));
    // どのアカウントの、プロフィールを読み込んだか（uidで突き合わせて、読み込み中と、失敗・未設定を区別する）。
    // profile: null は、読み込みに失敗した、またはドキュメントが無い場合
    const [profileState, setProfileState] = useState<{ uid: string; profile: OwnProfile | null } | null>(null);
    const setProfile = (update: (prev: OwnProfile | null) => OwnProfile | null) =>
        setProfileState((s) => (s ? { ...s, profile: update(s.profile) } : s));
    const [showDeleteDialog, setShowDeleteDialog] = useState(false);
    const [showProfileEdit, setShowProfileEdit] = useState(false);
    // 初回ログインで、オンボーディングが要る人の uid。出すのは、daidai横丁のページにいる時だけ（他のページでは、横丁の文言が唐突になる）
    const [onboardingUid, setOnboardingUid] = useState<string | null>(null);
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
            // 開かなくても、daidai横丁のページで、自動でオンボーディングを表示する。ただし、管理者のアカウント
            // （管理者クレーム、DaiDaiが管理者に居住地アンケートを出さないのと同じ）には出さない。
            // 呼び名・アイコンは、メニューから後で設定できる。
            if (p && !p.onboarded) {
                const isAdmin = await user
                    .getIdTokenResult()
                    .then((token) => token.claims.admin === true)
                    .catch(() => false);
                if (!cancelled && !isAdmin) setOnboardingUid(user.uid);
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
    // 覚えていた本人のアイコンが、今も有効か。確認の前は、そのまま信じる。確認の後は、同じ uid の時だけ
    const hintValid = !!hint && (user ? hint.uid === user.uid : !authReady);
    // ボタンのアイコン。取得できたプロフィールが有れば、それが正。まだなら、覚えていた分
    const buttonIconUrl = displayProfile ? displayProfile.iconUrl : hintValid ? hint.iconUrl : null;
    // 確認が済んだら、覚えておく。未ログインなら、消す
    useEffect(() => {
        if (!authReady) return;
        try {
            if (!user) window.localStorage.removeItem(ACCOUNT_HINT_KEY);
            else if (displayProfile) {
                const next: AccountHint = { uid: user.uid, iconUrl: displayProfile.iconUrl, nickname: displayProfile.nickname };
                window.localStorage.setItem(ACCOUNT_HINT_KEY, JSON.stringify(next));
            }
        } catch {
            // 保存できない環境では、覚えない
        }
    }, [authReady, user, displayProfile]);

    // 未読のお知らせの数。メニューの表示時と、ページを移った時に取りにいく（常時の待ち受けはしない）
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

    // 件数は、daidai横丁のチップ（YokochoQuickIcons）が知らせたものを読む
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
    // アカウントのボタンは、全てのページに、最初から出す。バーに入る時の滑りは、付けない（2026-12-05、ユーザー指示）。
    // お気に入りとカートのチップだけは、daidai横丁へ入る時と、出る時に、横へ滑る（YokochoQuickIcons.tsx）。
    const dividerClass = merged ? "block h-6 w-px bg-outline/80" : "block h-px w-6 md:h-6 md:w-px bg-outline/80";

    const core = (
        <div ref={containerRef} className={merged ? "flex min-w-0 items-center" : "recede-hide fixed top-24 right-6 lg:top-28 lg:right-8 z-40"}>
            {/* 入った時は、開いた一覧の位置の基準を、ヘッダーのバー（relative）にする。基準を、この中に置かない */}
            <div className={merged ? "flex items-center" : "relative"}>
                    {/* お気に入り・カート・アカウントを1つのバーにする（モバイルは縦、PCは横）。お気に入りとカートは、ログイン中だけ */}
                    <nav
                        aria-label={t("account")}
                        className={
                            merged
                                ? "flex flex-row items-center"
                                : "flex flex-col-reverse md:flex-row items-center bg-surface-container-lowest/80 backdrop-blur-md rounded-full shadow-lg border border-glass-edge/60 shadow-blue-300/10 overflow-hidden"
                        }
                    >
                        {/* お気に入りとカートのチップは、daidai横丁のページの中で、ここへ入る（YokochoQuickIcons.tsx） */}
                        <div id={ACCOUNT_CHIPS_SLOT_ID} className="contents" />
                        <button
                            onClick={() => setOpen((o) => !o)}
                            aria-label={t("openSettings")}
                            aria-expanded={open}
                            className={`relative ${quickIconClass} ${merged ? "rounded-full" : ""}`}
                        >
                            {unreadLabel && (
                                <span aria-label={t("unread")} className="pointer-events-none absolute top-2 right-2 w-2.5 h-2.5 rounded-full bg-red-500 border border-glass-edge" />
                            )}
                            {!displayProfile && !hintValid && profileLoading ? (
                                <Skeleton className="w-9 h-9 rounded-full" />
                            ) : buttonIconUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={buttonIconUrl} alt="" className="w-9 h-9 rounded-full object-cover" />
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
                                        {!displayProfile && !hintValid && profileLoading ? (
                                            <Skeleton className="w-12 h-12 rounded-full shrink-0" />
                                        ) : buttonIconUrl ? (
                                            // eslint-disable-next-line @next/next/no-img-element
                                            <img
                                                src={buttonIconUrl}
                                                alt=""
                                                className="w-12 h-12 rounded-full object-cover border border-glass-edge/80 shrink-0"
                                            />
                                        ) : (
                                            <div className="w-12 h-12 rounded-full bg-outline-variant shrink-0" />
                                        )}
                                        <div className="min-w-0 text-left">
                                            {!displayProfile && !hintValid && profileLoading ? (
                                                <div className="flex flex-col gap-1.5">
                                                    <Skeleton className="h-4 w-28 rounded-full" />
                                                    <Skeleton className="h-3 w-16 rounded-full" />
                                                </div>
                                            ) : (
                                                <>
                                                    <p className="font-bold text-on-surface truncate">
                                                        {(displayProfile ? displayProfile.nickname : hintValid ? hint.nickname : null) ?? user.displayName ?? t("defaultName")}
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
                                        <p className="text-sm text-on-surface-variant">{t("totpPrompt")}</p>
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
                                                className="flex-1 px-4 py-2 rounded-full border border-primary/50 text-primary-text hover:bg-primary-container/60 transition text-sm"
                                            >
                                                {t("cancel")}
                                            </button>
                                            <button
                                                type="submit"
                                                disabled={submitting || !code.trim()}
                                                className="flex-1 bg-primary text-on-primary px-4 py-2 rounded-full hover:bg-primary/90 transition shadow disabled:opacity-50 text-sm"
                                            >
                                                {submitting ? t("verifying") : t("verify")}
                                            </button>
                                        </div>
                                    </form>
                                ) : (
                                    <div className="flex flex-col items-center gap-3">
                                        <p className="text-xs text-on-surface-subtle">{t("signIn")}</p>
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
                                            {t("passkeySignIn")}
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
                                            {registeringPasskey ? t("creating") : t("createWithSeed")}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setOpen(false);
                                                setShowPasskeyRecovery(true);
                                            }}
                                            className="text-xs text-on-surface-subtle hover:text-on-surface transition-colors"
                                        >
                                            {t("passkeyUnavailable")}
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
                                        <span className="flex-1">{t("notices")}</span>
                                        {unreadLabel && (
                                            <span className="min-w-5 h-5 px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                                                {unreadLabel}
                                            </span>
                                        )}
                                    </Link>
                                    {inYokocho ? (
                                        <>
                                        <Link href="/daidai-yokocho/owned" onClick={close} className={menuItemClass}>
                                            <PackageCheck className="w-4 h-4 shrink-0" />
                                            {t("owned")}
                                        </Link>
                                        <Link href="/daidai-yokocho/follows" onClick={close} className={menuItemClass}>
                                            <Users className="w-4 h-4 shrink-0" />
                                            {t("follows")}
                                        </Link>
                                        <Link href="/daidai-yokocho/cart" onClick={close} className={menuItemClass}>
                                            <ShoppingCart className="w-4 h-4 shrink-0" />
                                            <span className="flex-1">{t("cart")}</span>
                                            {cartCount > 0 && (
                                                <span className="min-w-5 h-5 px-1 rounded-full bg-primary text-on-primary text-[10px] flex items-center justify-center">
                                                    {cartCount}
                                                </span>
                                            )}
                                        </Link>
                                        <Link href="/daidai-yokocho/favorites" onClick={close} className={menuItemClass}>
                                            <Heart className="w-4 h-4 shrink-0" />
                                            <span className="flex-1">{t("favorites")}</span>
                                            {favoriteCount > 0 && (
                                                <span className="min-w-5 h-5 px-1 rounded-full bg-rose-500 text-white text-[10px] flex items-center justify-center">
                                                    {favoriteCount}
                                                </span>
                                            )}
                                        </Link>
                                        <Link href="/daidai-yokocho/creator" onClick={close} className={menuItemClass}>
                                            <PenTool className="w-4 h-4 shrink-0" />
                                            {t("creatorStudio")}
                                        </Link>
                                        </>
                                    ) : (
                                        <Link href="/daidai-yokocho" onClick={close} className={menuItemClass}>
                                            <Store className="w-4 h-4 shrink-0" />
                                            {t("toYokocho")}
                                        </Link>
                                    )}
                                    <button
                                        onClick={() => {
                                            close();
                                            signOut();
                                        }}
                                        className={menuItemClass}
                                    >
                                        <LogOut className="w-4 h-4 shrink-0" />
                                        {t("signOut")}
                                    </button>
                                    <button
                                        onClick={() => {
                                            close();
                                            setShowDeleteDialog(true);
                                        }}
                                        className={`${menuItemClass} text-red-600 dark:text-red-400 hover:text-red-700`}
                                    >
                                        <Trash2 className="w-4 h-4 shrink-0" />
                                        {t("deleteSeed")}
                                    </button>
                                </div>
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>
                </div>
            </div>
    );
    // バーが出ていない画面（折りたたみ端末のサイドメニューの時）では、daidai横丁のページ以外には出さない
    const bar = merged ? (
        core
    ) : inYokocho ? (
        core
    ) : null;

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

            {onboardingUid === user?.uid && user && inYokocho && (
                <AnimatePresence>
                    <OnboardingModal
                        uid={user.uid}
                        onDone={(next) => {
                            setProfile((prev) => (prev ? { ...prev, ...next, onboarded: true } : prev));
                            setOnboardingUid(null);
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
