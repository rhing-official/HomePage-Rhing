"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import { updateDaidaiProfile } from "@/lib/daidaiProfile";
import { uploadDaidaiProfileIcon } from "@/lib/firebaseStorage";
import ModalPortal from "@/components/ModalPortal";

interface CurrentProfile {
    nickname: string | null;
    iconUrl: string | null;
    rhingSeed: string;
}

// 呼び出し元が<AnimatePresence>で囲んで表示/非表示を切り替える前提のモーダル本体
// （AccountDeleteDialog.tsxと同じ中央配置パターン）。daidai横丁専用の呼び名・
// アイコンをDaiDai本体の身だしなみとは独立して任意設定する（IDはDaiDaiと共通・
// 読み取り専用）。
export default function ProfileEditModal({
    uid,
    current,
    onClose,
    onSaved,
}: {
    uid: string;
    current: CurrentProfile;
    onClose: () => void;
    onSaved: (next: { nickname: string | null; iconUrl: string | null }) => void;
}) {
    const t = useTranslations("profileEditModal");
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [nickname, setNickname] = useState(current.nickname ?? "");
    const [iconFile, setIconFile] = useState<File | null>(null);
    const [iconCleared, setIconCleared] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const previewUrl = useMemo(() => (iconFile ? URL.createObjectURL(iconFile) : null), [iconFile]);
    useEffect(() => {
        return () => {
            if (previewUrl) URL.revokeObjectURL(previewUrl);
        };
    }, [previewUrl]);

    const displayIconUrl = previewUrl ?? (iconCleared ? null : current.iconUrl);

    const handleSave = async () => {
        setError(null);
        setSubmitting(true);
        try {
            const nicknameValue = nickname.trim() ? nickname.trim() : null;
            const iconUrl = iconFile
                ? await uploadDaidaiProfileIcon(uid, iconFile)
                : iconCleared
                    ? null
                    : current.iconUrl;
            await updateDaidaiProfile(uid, { nickname: nicknameValue, iconUrl });
            onSaved({ nickname: nicknameValue, iconUrl });
        } catch (err) {
            setError(err instanceof Error ? err.message : t("s001"));
        } finally {
            setSubmitting(false);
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
                <h2 className="text-lg font-bold text-on-surface">{t("s002")}</h2>

                <div className="flex flex-col items-center gap-2">
                    {displayIconUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={displayIconUrl} alt="" className="w-20 h-20 rounded-full object-cover border border-glass-edge/80" />
                    ) : (
                        <div className="w-20 h-20 rounded-full bg-outline-variant" />
                    )}
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                                setIconFile(file);
                                setIconCleared(false);
                            }
                        }}
                    />
                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="text-xs px-4 py-1.5 rounded-full border border-primary/50 text-primary-text hover:bg-primary-container/60 transition"
                        >
                            {t("s003")}
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setIconFile(null);
                                setIconCleared(true);
                            }}
                            disabled={!displayIconUrl}
                            className="text-xs px-4 py-1.5 rounded-full border border-primary/50 text-primary-text hover:bg-primary-container/60 transition disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                            {t("s004")}
                        </button>
                    </div>
                </div>

                <label className="flex flex-col gap-1.5 text-sm text-on-surface-variant">
                    {t("s005")}
                    <div className="relative">
                        <input
                            value={nickname}
                            onChange={(e) => setNickname(e.target.value)}
                            maxLength={20}
                            placeholder={t("s006")}
                            className="w-full rounded-lg border border-outline-variant pl-4 pr-9 py-2 bg-surface-container-lowest/70"
                        />
                        {nickname && (
                            <button
                                type="button"
                                onClick={() => setNickname("")}
                                aria-label={t("s007")}
                                className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center rounded-full text-outline hover:bg-surface-container-high hover:text-on-surface-variant transition"
                            >
                                ×
                            </button>
                        )}
                    </div>
                </label>

                <label className="flex flex-col gap-1.5 text-sm text-on-surface-variant">
                    Rhing Seed
                    <input
                        value={current.rhingSeed}
                        disabled
                        className="rounded-lg border border-outline-variant px-4 py-2 bg-surface-container text-outline"
                    />
                    <span className="text-xs text-outline">{t("s008")}</span>
                </label>

                {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

                <div className="flex gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={submitting}
                        className="flex-1 px-5 py-3 rounded-2xl border border-primary/50 text-primary-text hover:bg-primary-container/60 transition disabled:opacity-50"
                    >
                        {t("s009")}
                    </button>
                    <button
                        type="button"
                        onClick={handleSave}
                        disabled={submitting}
                        className="flex-1 px-5 py-3 rounded-2xl bg-primary text-on-primary hover:bg-primary/90 transition disabled:opacity-50"
                    >
                        {submitting ? t("s010") : t("s011")}
                    </button>
                </div>
            </motion.div>
        </motion.div>
        </ModalPortal>
    );
}
