"use client";

import { Suspense, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { AnimatePresence } from "framer-motion";
import { useRouter } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";
import { KeyRound } from "lucide-react";
import { auth, onAuthStateChanged, signOut, type User } from "@/lib/firebaseAuth";
import { useGoogleSignIn } from "@/hooks/useGoogleSignIn";
import { usePasskeyAuth } from "@/hooks/usePasskeyAuth";
import AccountDeleteDialog from "@/components/AccountDeleteDialog";
import PasskeySignInDialog from "@/components/daidai-yokocho/PasskeySignInDialog";
import PasskeyRecoveryDialog from "@/components/daidai-yokocho/PasskeyRecoveryDialog";
import GoogleSignInButton from "@/components/GoogleSignInButton";

export default function LoginPage() {
    return (
        <Suspense fallback={null}>
            <LoginPageContent />
        </Suspense>
    );
}

function LoginPageContent() {
    const t = useTranslations("loginPage");
    const router = useRouter();
    const searchParams = useSearchParams();
    const redirectTo = searchParams.get("redirect");

    const [user, setUser] = useState<User | null>(null);
    const [ready, setReady] = useState(false);
    const [showDeleteDialog, setShowDeleteDialog] = useState(false);
    const [showPasskeySignIn, setShowPasskeySignIn] = useState(false);
    const [showPasskeyRecovery, setShowPasskeyRecovery] = useState(false);

    const deleted = searchParams.get("deleted");

    // 「すでにログイン済みでこのページを開いた」場合は戻さない
    // （アカウント情報やログアウトボタンを見せる必要があるため）。
    // 戻すのは「このページでの操作によって今まさにログインが完了した」場合のみ。
    const redirectIfSignedIn = () => {
        if (redirectTo && auth.currentUser) {
            router.replace(redirectTo);
        }
    };

    const { mode, redirecting, startGoogleRedirect, buttonContainerRef, error, resolver, code, handleCodeChange, handleCodePaste, submitTotpCode, submitting, cancelMfa } =
        useGoogleSignIn(redirectIfSignedIn);
    const { submitting: registeringPasskey, error: passkeyRegisterError, registerWithPasskey } = usePasskeyAuth();

    const handleAccountDeleted = async (mode: "requested" | "immediate") => {
        setShowDeleteDialog(false);
        await signOut();
        router.replace(`/login?deleted=${mode}`);
    };

    useEffect(() => onAuthStateChanged(auth, (u) => {
        setUser(u);
        setReady(true);
    }), []);

    if (!ready) return null;

    return (
        <div className="container mx-auto px-6 pb-32 max-w-md text-center">
            <h1 className="text-2xl font-bold text-on-surface mb-4">{t("s001")}</h1>

            {user ? (
                <div className="flex flex-col items-center gap-4">
                    {user.photoURL ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={user.photoURL} alt="" referrerPolicy="no-referrer" className="w-16 h-16 rounded-full" />
                    ) : (
                        <span className="w-16 h-16 rounded-full bg-outline block" />
                    )}
                    <p className="font-bold text-on-surface">{user.displayName ?? t("s002")}</p>
                    {user.email && <p className="text-sm text-on-surface-subtle">{user.email}</p>}
                    <div className="mt-2 flex flex-col items-stretch gap-2 w-full">
                        <Link
                            href="/daidai-yokocho/owned"
                            className="px-8 py-3 rounded-full bg-surface-container-lowest/70 backdrop-blur-sm border border-glass-edge/80 shadow-sm shadow-blue-300/5 text-primary-text hover:text-primary-text hover:border-primary/40 hover:bg-surface-container-lowest/90 hover:shadow-md hover:shadow-blue-300/15 transition-all duration-300 text-center"
                        >
                            {t("s003")}
                        </Link>
                        <Link
                            href="/daidai-yokocho/creator"
                            className="px-8 py-3 rounded-full bg-surface-container-lowest/70 backdrop-blur-sm border border-glass-edge/80 shadow-sm shadow-blue-300/5 text-primary-text hover:text-primary-text hover:border-primary/40 hover:bg-surface-container-lowest/90 hover:shadow-md hover:shadow-blue-300/15 transition-all duration-300 text-center"
                        >
                            {t("s004")}
                        </Link>
                    </div>
                    <button
                        onClick={() => signOut()}
                        className="mt-2 px-8 py-3 rounded-full border border-primary/50 text-primary-text hover:bg-primary-container/60 transition"
                    >
                        {t("s005")}
                    </button>
                    <button
                        type="button"
                        onClick={() => setShowDeleteDialog(true)}
                        className="text-sm text-red-600 dark:text-red-400 hover:text-red-800 transition-colors"
                    >
                        {t("s006")}
                    </button>
                    <AnimatePresence>
                        {showDeleteDialog && (
                            <AccountDeleteDialog
                                uid={user.uid}
                                onClose={() => setShowDeleteDialog(false)}
                                onDeleted={handleAccountDeleted}
                            />
                        )}
                    </AnimatePresence>
                </div>
            ) : resolver ? (
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        if (submitting || !code.trim()) return;
                        submitTotpCode();
                    }}
                    className="flex flex-col items-center gap-3"
                >
                    <p className="text-sm text-on-surface-variant">{t("s007")}</p>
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
                        className="w-40 text-center rounded-lg border border-outline/50 px-4 py-2 text-lg tracking-widest"
                    />
                    <div className="flex gap-3">
                        <button
                            type="button"
                            onClick={cancelMfa}
                            className="px-6 py-2 rounded-full border border-primary/50 text-primary-text hover:bg-primary-container/60 transition"
                        >
                            {t("s008")}
                        </button>
                        <button
                            type="submit"
                            disabled={submitting || !code.trim()}
                            className="bg-primary text-on-primary px-6 py-2 rounded-full hover:bg-primary/90 transition shadow disabled:opacity-50"
                        >
                            {submitting ? t("s009") : t("s010")}
                        </button>
                    </div>
                </form>
            ) : (
                <div className="flex flex-col items-center gap-4">
                    {deleted === "requested" && (
                        <p className="text-sm text-emerald-700 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl px-4 py-3">
                            {t("s011")}
                        </p>
                    )}
                    {deleted === "immediate" && (
                        <p className="text-sm text-on-surface-variant bg-surface-container border border-outline-variant rounded-xl px-4 py-3">
                            {t("s012")}
                        </p>
                    )}
                    <p className="text-on-surface-subtle mb-2">{t("s013")}</p>
                    <GoogleSignInButton mode={mode} redirecting={redirecting} onRedirect={startGoogleRedirect} containerRef={buttonContainerRef} />
                    <div className="w-full border-t border-outline-variant my-2" />
                    <button
                        type="button"
                        onClick={() => setShowPasskeySignIn(true)}
                        className="flex items-center justify-center gap-2 w-full max-w-xs px-4 py-2.5 rounded-full border border-outline/50 text-sm text-on-surface-variant hover:bg-surface-container transition-colors"
                    >
                        <KeyRound className="w-4 h-4" />
                        {t("s014")}
                    </button>
                    <button
                        type="button"
                        disabled={registeringPasskey}
                        onClick={async () => {
                            try {
                                await registerWithPasskey();
                                redirectIfSignedIn();
                            } catch {
                                // エラー表示はpasskeyRegisterErrorに反映済み
                            }
                        }}
                        className="text-sm text-on-surface-subtle hover:text-on-surface transition-colors disabled:opacity-50"
                    >
                        {registeringPasskey ? t("s015") : t("s016")}
                    </button>
                    <button
                        type="button"
                        onClick={() => setShowPasskeyRecovery(true)}
                        className="text-sm text-on-surface-subtle hover:text-on-surface transition-colors"
                    >
                        {t("s017")}
                    </button>
                    {passkeyRegisterError && <p className="text-sm text-red-600 dark:text-red-400">{passkeyRegisterError}</p>}
                </div>
            )}

            {error && <p className="mt-6 text-sm text-red-600 dark:text-red-400">{error}</p>}

            <AnimatePresence>
                {showPasskeySignIn && (
                    <PasskeySignInDialog
                        onClose={() => setShowPasskeySignIn(false)}
                        onSignedIn={() => {
                            setShowPasskeySignIn(false);
                            redirectIfSignedIn();
                        }}
                    />
                )}
            </AnimatePresence>

            <AnimatePresence>
                {showPasskeyRecovery && (
                    <PasskeyRecoveryDialog
                        onClose={() => setShowPasskeyRecovery(false)}
                        onRecovered={() => {
                            setShowPasskeyRecovery(false);
                            redirectIfSignedIn();
                        }}
                    />
                )}
            </AnimatePresence>
        </div>
    );
}
