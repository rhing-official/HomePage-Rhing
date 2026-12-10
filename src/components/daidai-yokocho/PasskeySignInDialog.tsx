"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import { usePasskeyAuth } from "@/hooks/usePasskeyAuth";
import ModalPortal from "@/components/ModalPortal";

// DaiDai本体（lib/features/auth/passkey_sign_in_dialog.dart）と同じ文言・
// フローのWeb版。ProfileEditModal.tsxと同じ中央配置のガラス調モーダル。
export default function PasskeySignInDialog({
    onClose,
    onSignedIn,
}: {
    onClose: () => void;
    onSignedIn: () => void;
}) {
    const t = useTranslations("passkeySignInDialog");
    const [rhingSeed, setRhingSeed] = useState("");
    const { submitting, error, signInWithPasskey, signInWithDiscoverablePasskey } = usePasskeyAuth();

    // ダイアログを開いた時点で、Rhing Seedを入力する前に、保存済みのパスキーの候補を出す。
    // 選ばずに閉じた場合や対応していない場合は、そのままRhing Seed入力で続けられる。
    const autoStarted = useRef(false);
    const onSignedInRef = useRef(onSignedIn);
    useEffect(() => {
        onSignedInRef.current = onSignedIn;
    }, [onSignedIn]);
    useEffect(() => {
        if (autoStarted.current) return;
        autoStarted.current = true;
        signInWithDiscoverablePasskey().then((ok) => {
            if (ok) onSignedInRef.current();
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleSubmit = async () => {
        const seed = rhingSeed.trim().toLowerCase().replace(/^@+/, "");
        if (!seed) return;
        try {
            await signInWithPasskey(seed);
            onSignedIn();
        } catch {
            // エラーメッセージはusePasskeyAuthのerrorに反映済み
        }
    };

    return (
        <ModalPortal>
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !submitting && onClose()}
            className="fixed inset-0 bg-black/20 z-[100] flex items-center justify-center p-6"
        >
            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-surface-container-lowest/90 backdrop-blur-md rounded-3xl shadow-2xl border border-glass-edge/80 max-w-sm w-full p-8 flex flex-col gap-5"
            >
                <h2 className="text-lg font-bold text-on-surface">{t("s001")}</h2>
                <p className="text-sm text-on-surface-variant">{t("s002")}</p>

                <label className="flex flex-col gap-1.5 text-sm text-on-surface-variant">
                    Rhing Seed
                    <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-outline">@</span>
                        <input
                            value={rhingSeed}
                            onChange={(e) => setRhingSeed(e.target.value)}
                            autoFocus
                            onKeyDown={(e) => {
                                if (e.key === "Enter" && !submitting) handleSubmit();
                            }}
                            className="w-full rounded-lg border border-outline-variant pl-8 pr-4 py-2 bg-surface-container-lowest/70"
                        />
                    </div>
                </label>

                {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

                <div className="flex gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={submitting}
                        className="flex-1 px-5 py-3 rounded-2xl border border-primary/50 text-primary-text hover:bg-primary-container/60 transition disabled:opacity-50"
                    >
                        {t("s003")}
                    </button>
                    <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={submitting || !rhingSeed.trim()}
                        className="flex-1 px-5 py-3 rounded-2xl bg-primary text-on-primary hover:bg-primary/90 transition disabled:opacity-50"
                    >
                        {submitting ? t("s004") : t("s005")}
                    </button>
                </div>
            </motion.div>
        </motion.div>
        </ModalPortal>
    );
}
