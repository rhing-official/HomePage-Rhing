"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { fetchOwnedGroups, requestAccountDeletion } from "@/lib/account";
import type { OwnedGroup } from "@/lib/ownedGroups";
import { deleteAccountImmediately } from "@/lib/firebaseFunctions";
import ModalPortal from "@/components/ModalPortal";

type DeletionMode = "requested" | "immediate";

// 呼び出し元（/loginページ）が<AnimatePresence>で囲んで表示/非表示を切り替える
// 前提のダイアログ本体（Header.tsxのモバイルドロワーと同じ構成）。
export default function AccountDeleteDialog({
    uid,
    onClose,
    onDeleted,
}: {
    uid: string;
    onClose: () => void;
    onDeleted: (mode: DeletionMode) => void;
}) {
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    // 長を務めている広場。null は、確認中。取得に失敗した時は、空にして、サーバーの確認に任せる
    const [ownedGroups, setOwnedGroups] = useState<OwnedGroup[] | null>(null);
    const [ownedCheckFailed, setOwnedCheckFailed] = useState(false);

    useEffect(() => {
        let cancelled = false;
        fetchOwnedGroups(uid)
            .then((groups) => {
                if (!cancelled) setOwnedGroups(groups);
            })
            .catch((err) => {
                console.error("長を務める広場を確認できませんでした:", err);
                if (cancelled) return;
                setOwnedCheckFailed(true);
                setOwnedGroups([]);
            });
        return () => {
            cancelled = true;
        };
    }, [uid]);

    const checking = ownedGroups === null;
    const blocked = (ownedGroups?.length ?? 0) > 0;

    const handleRequestDeletion = async () => {
        setError(null);
        setSubmitting(true);
        try {
            if (blocked) return;
            await requestAccountDeletion(uid);
            onDeleted("requested");
        } catch (err) {
            setError(err instanceof Error ? err.message : "処理に失敗しました");
        } finally {
            setSubmitting(false);
        }
    };

    const handleDeleteImmediately = async () => {
        setError(null);
        setSubmitting(true);
        try {
            await deleteAccountImmediately();
            onDeleted("immediate");
        } catch (err) {
            setError(err instanceof Error ? err.message : "処理に失敗しました");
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
            className="fixed inset-0 bg-black/20 z-[70] flex items-center justify-center p-6"
        >
            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-surface-container-lowest/90 backdrop-blur-md rounded-3xl shadow-2xl border border-glass-edge/80 max-w-sm w-full p-8 flex flex-col gap-4"
            >
                <h2 className="text-lg font-bold text-on-surface">アカウントを削除しますか？</h2>
                <p className="text-sm text-on-surface-subtle -mt-2">DaiDaiのアカウントも削除されます</p>
                <a
                    href="/legal/delete-account"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-on-surface-subtle underline hover:text-on-surface -mt-2"
                >
                    削除の方法と、削除されるデータについて
                </a>

                <button
                    type="button"
                    onClick={handleRequestDeletion}
                    disabled={submitting || checking || blocked}
                    className="w-full text-left px-5 py-3 rounded-2xl border border-outline-variant hover:bg-surface-container transition disabled:opacity-50"
                >
                    <span className="block font-bold text-on-surface">30日後に削除</span>
                    <span className="block text-xs text-on-surface-subtle mt-1">30日以内に再ログインすれば取り消せます</span>
                </button>

                <button
                    type="button"
                    onClick={handleDeleteImmediately}
                    disabled={submitting || checking || blocked}
                    className="w-full text-left px-5 py-3 rounded-2xl border border-red-200 dark:border-red-800 hover:bg-red-50 transition disabled:opacity-50"
                >
                    <span className="block font-bold text-red-600 dark:text-red-400">今すぐ削除</span>
                    <span className="block text-xs text-red-400 mt-1">この操作は取り消せません</span>
                </button>

                <button
                    type="button"
                    onClick={onClose}
                    disabled={submitting}
                    className="w-full px-5 py-3 rounded-2xl border border-primary/50 text-primary hover:bg-primary-container/60 transition disabled:opacity-50"
                >
                    やめる
                </button>

                {checking && <p className="text-xs text-outline text-center">確認中...</p>}
                {blocked && (
                    <div className="text-sm text-red-600 dark:text-red-400 flex flex-col gap-2">
                        <p>長を務めている広場が有ります。</p>
                        <p>DaiDaiで、長を譲渡してから削除してください。</p>
                        <ul className="list-disc pl-5">
                            {ownedGroups?.map((g) => (
                                <li key={g.id}>{g.name}</li>
                            ))}
                        </ul>
                    </div>
                )}
                {ownedCheckFailed && (
                    <p className="text-xs text-outline">長を務める広場を確認できませんでした。削除の実行時に、改めて確認します。</p>
                )}
                {submitting && <p className="text-xs text-outline text-center">処理中...</p>}
                {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
            </motion.div>
        </motion.div>
        </ModalPortal>
    );
}
