"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Check } from "lucide-react";
import { auth, onAuthStateChanged, type User } from "@/lib/firebaseAuth";
import { acquireThemePack, uninstallThemePack } from "@/lib/firebaseFunctions";
import { isThemePackOwned } from "@/lib/themePackReview";

type Owned = "loading" | "owned" | "notOwned";

function errorText(err: unknown, fallback: string): string {
    return err instanceof Error && err.message ? err.message : fallback;
}

// 意匠の取得ボタン（無料のみ）。取得済みなら「取得済み」と外す操作、取り下げ・停止の後でも外せる
export default function DesignAcquireButton({ packId, status, redirectPath }: { packId: string; status: string; redirectPath: string }) {
    const t = useTranslations("designAcquire");
    const [user, setUser] = useState<User | null>(null);
    const [authReady, setAuthReady] = useState(false);
    const [owned, setOwned] = useState<Owned>("loading");
    const [busy, setBusy] = useState(false);
    const [confirming, setConfirming] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(
        () =>
            onAuthStateChanged(auth, (u) => {
                setUser(u);
                setAuthReady(true);
            }),
        [],
    );

    useEffect(() => {
        if (!authReady || !user) return;
        let cancelled = false;
        isThemePackOwned(user.uid, packId)
            .then((o) => !cancelled && setOwned(o ? "owned" : "notOwned"))
            .catch(() => !cancelled && setOwned("notOwned"));
        return () => {
            cancelled = true;
        };
    }, [authReady, user, packId]);

    const run = async (task: () => Promise<void>, fallback: string) => {
        setBusy(true);
        setError(null);
        try {
            await task();
        } catch (err) {
            setError(errorText(err, fallback));
        } finally {
            setBusy(false);
        }
    };

    const acquire = () =>
        run(async () => {
            await acquireThemePack({ packId });
            setOwned("owned");
        }, t("s001"));

    const uninstall = () =>
        run(async () => {
            await uninstallThemePack({ packId });
            setOwned("notOwned");
            setConfirming(false);
        }, t("s002"));

    const base = "w-full rounded-full px-8 py-3 font-bold tracking-wide transition";
    if (!authReady) return <div className={`${base} h-12 bg-surface-container-high`} aria-hidden />;

    if (!user) {
        return status === "approved" ? (
            <Link href={`/login?redirect=${encodeURIComponent(redirectPath)}`} className={`${base} block text-center bg-primary text-on-primary hover:bg-primary/90`}>
                {t("s003")}
            </Link>
        ) : (
            <button type="button" disabled className={`${base} bg-primary text-on-primary opacity-40 cursor-not-allowed`}>
                {t("s004")}
            </button>
        );
    }

    if (owned === "loading") return <div className={`${base} h-12 bg-surface-container-high`} aria-hidden />;

    if (owned === "owned") {
        return (
            <div className="flex flex-col gap-3">
                <button type="button" disabled className={`${base} flex items-center justify-center gap-2 border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-200 cursor-default`}>
                    <Check className="w-5 h-5" aria-hidden />
                    {t("s005")}
                </button>
                {confirming ? (
                    <div className="flex flex-wrap items-center gap-3 text-sm">
                        <span className="text-on-surface-variant">{t("s006")}</span>
                        <button type="button" disabled={busy} onClick={uninstall} className="font-bold text-red-600 dark:text-red-400 hover:text-red-800 disabled:opacity-40">
                            {t("s007")}
                        </button>
                        <button type="button" disabled={busy} onClick={() => setConfirming(false)} className="text-on-surface-subtle hover:text-on-surface">
                            {t("s008")}
                        </button>
                    </div>
                ) : (
                    <button type="button" onClick={() => setConfirming(true)} className="self-start text-xs text-on-surface-subtle hover:text-red-600 underline underline-offset-4">
                        {t("s009")}
                    </button>
                )}
                {error && <p className="text-xs text-red-600 dark:text-red-400" role="alert">{error}</p>}
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-2">
            <button
                type="button"
                disabled={busy || status !== "approved"}
                onClick={acquire}
                className={`${base} bg-primary text-on-primary hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed`}
            >
                {status !== "approved" ? t("s004") : busy ? t("s010") : t("s011")}
            </button>
            {error && <p className="text-xs text-red-600 dark:text-red-400" role="alert">{error}</p>}
        </div>
    );
}
