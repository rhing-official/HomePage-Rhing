"use client";

import { useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
    deleteStickerFromPack,
    replaceStickerImage,
    requestStickerPackDeletion,
} from "@/lib/firebaseFunctions";
import { uploadStickerPackAsset } from "@/lib/firebaseStorage";
import { prepareStickerImage, STICKER_ALLOWED_TYPES } from "@/lib/stickerImageSpec";
import { formatJstDateTime, validateStickerRemoval, type PackDeletionRequest } from "@/lib/packDeletion";
import type { StickerPack } from "@/lib/stickerPacks";
import DeletionRequestDialog from "@/components/daidai-yokocho/DeletionRequestDialog";

// 公開中のぺったんの、ぺったん1枚ごとの操作（差し替え・削除）。
// 差し替えは、運営の許可が不要（stickerIdは変わらない）。削除は、利用者がいなければ直接、
// いれば運営への申請（承認後、指定の日時に削除）。
export default function StickerRowActions({
    pack,
    sticker,
    uid,
    coverStickerId,
    request,
    onChanged,
}: {
    pack: StickerPack;
    sticker: StickerPack["stickers"][number];
    uid: string;
    coverStickerId: string | undefined;
    request: PackDeletionRequest | undefined;
    onChanged: () => void;
}) {
    const t = useTranslations("stickerRowActions");
    const locale = useLocale();
    const fileInput = useRef<HTMLInputElement>(null);
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
    const [requesting, setRequesting] = useState(false);

    const hasUsers = pack.ownerCount > 0;
    const inProgress = request?.status === "pending" || request?.status === "scheduled" || request?.status === "failed";
    const scheduledPack = pack.deleteScheduledAt !== null;

    const handleReplace = async (original: File) => {
        setMessage(null);
        const prepared = await prepareStickerImage(original);
        if ("error" in prepared) {
            setMessage({ text: prepared.error, ok: false });
            return;
        }
        const file = prepared.file;
        setBusy(true);
        try {
            const imageUrl = await uploadStickerPackAsset(uid, file);
            await replaceStickerImage({ packId: pack.id, stickerId: sticker.stickerId, imageUrl });
            setMessage({ text: t("s001"), ok: true });
            onChanged();
        } catch (err) {
            setMessage({ text: err instanceof Error ? err.message : t("s002"), ok: false });
        } finally {
            setBusy(false);
        }
    };

    const handleDelete = async () => {
        setMessage(null);
        const problem = validateStickerRemoval(
            pack.stickers.map((s) => s.stickerId),
            sticker.stickerId,
            coverStickerId,
        );
        if (problem) {
            setMessage({ text: problem, ok: false });
            return;
        }
        if (hasUsers) {
            setRequesting(true);
            return;
        }
        if (!window.confirm(t("deleteConfirm", { name: sticker.name }))) return;
        setBusy(true);
        try {
            await deleteStickerFromPack({ packId: pack.id, stickerId: sticker.stickerId });
            onChanged();
        } catch (err) {
            setMessage({ text: err instanceof Error ? err.message : t("s003"), ok: false });
        } finally {
            setBusy(false);
        }
    };

    const statusNote =
        request?.status === "pending"
            ? t("s004")
            : request?.status === "scheduled" && request.scheduledDeleteAt
              ? t("scheduledDelete", { when: formatJstDateTime(request.scheduledDeleteAt, locale) })
              : request?.status === "failed"
                ? t("s005")
                : request?.status === "rejected"
                  ? t("rejected", { note: request.decisionNote ? t("rejectedNote", { note: request.decisionNote }) : "" })
                  : null;

    const link = "text-[11px] font-bold transition-colors disabled:text-outline disabled:cursor-not-allowed";

    return (
        <div className="flex flex-col items-center gap-0.5 w-full">
            <div className="flex gap-2">
                <button
                    type="button"
                    onClick={() => fileInput.current?.click()}
                    disabled={busy || scheduledPack}
                    className={`${link} text-primary-text hover:text-primary-text/70`}
                >
                    {t("s006")}
                </button>
                <button
                    type="button"
                    onClick={handleDelete}
                    disabled={busy || inProgress || scheduledPack}
                    className={`${link} text-red-600 dark:text-red-400 hover:text-red-800`}
                >
                    {hasUsers ? t("s007") : t("s008")}
                </button>
            </div>
            <input
                ref={fileInput}
                type="file"
                accept={STICKER_ALLOWED_TYPES.join(",")}
                className="hidden"
                onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (file) void handleReplace(file);
                }}
            />
            {busy && <span className="text-[10px] text-outline">{t("processing")}</span>}
            {statusNote && <span className="text-[10px] text-on-surface-subtle text-center leading-tight">{statusNote}</span>}
            {message && (
                <span className={`text-[10px] text-center leading-tight ${message.ok ? "text-emerald-700 dark:text-emerald-200" : "text-red-600 dark:text-red-400"}`} role="status">
                    {message.text}
                </span>
            )}
            {requesting && (
                <DeletionRequestDialog
                    packName={pack.name}
                    stickerName={sticker.name}
                    ownerCount={pack.ownerCount}
                    onClose={() => setRequesting(false)}
                    onSubmit={async (reason) => {
                        await requestStickerPackDeletion({ packId: pack.id, stickerId: sticker.stickerId, reason });
                        setRequesting(false);
                        setMessage({ text: t("s009"), ok: true });
                        onChanged();
                    }}
                />
            )}
        </div>
    );
}
