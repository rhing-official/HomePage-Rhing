"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Star } from "lucide-react";
import { AnimatePresence } from "framer-motion";
import ImageViewer from "@/components/ImageViewer";
import { formatPackPrice, getPackCover, type StickerPack } from "@/lib/stickerPacks";
import { getPackViewCount } from "@/lib/packStats";
import type { StickerRoleOption } from "@/lib/stickerRoles";
import { updateStickerPackMeta, addStickersToStickerPack, deleteStickerPack, updateStickerRoles } from "@/lib/firebaseFunctions";
import StickerImagePicker, {
    draftEntryId,
    uploadFiles,
    type StickerDraft,
} from "@/components/daidai-yokocho/StickerImagePicker";
import {
    deletePackEditDraft,
    getPackEditDraft,
    removedImageUrls,
    resolveCoverStickerId,
    savePackEditDraft,
    type CoverChoice,
    type PackEditDraft,
} from "@/lib/packDrafts";
import { deleteStickerPackAssetByUrl } from "@/lib/firebaseStorage";
import VisibilityField, { type PackVisibility } from "@/components/daidai-yokocho/VisibilityField";
import StickerRowActions from "@/components/daidai-yokocho/StickerRowActions";
import { deletionRequestId, getMyDeletionRequests, type PackDeletionRequest } from "@/lib/packDeletion";

interface PackEditorProps {
    pack: StickerPack;
    uid: string;
    roleOptions: StickerRoleOption[];
    onChanged: () => void;
    onDeleted: () => void;
}

// 公開中のぺったんの編集。変更は「下書き保存」（公開版は変えない）か「公開する」（公開版に適用）で行う。
// 保存した編集内容（下書き）を読み込んでから、フォームを出す。
export default function PackEditor(props: PackEditorProps) {
    const { uid, pack } = props;
    const t = useTranslations("packEditor");
    const [draft, setDraft] = useState<PackEditDraft | null | undefined>(undefined);

    useEffect(() => {
        let cancelled = false;
        getPackEditDraft(uid, pack.id).then((d) => {
            if (!cancelled) setDraft(d);
        });
        return () => {
            cancelled = true;
        };
    }, [uid, pack.id]);

    if (draft === undefined) return <p className="text-outline text-sm">{t("loading")}</p>;
    return <PackEditorForm key={pack.id} {...props} initialDraft={draft} />;
}

function PackEditorForm({
    pack,
    uid,
    roleOptions,
    onChanged,
    onDeleted,
    initialDraft,
}: PackEditorProps & { initialDraft: PackEditDraft | null }) {
    const t = useTranslations("packEditor");
    const locale = useLocale();
    const defaultCoverId = getPackCover(pack)?.stickerId ?? "";
    const initialCover = (): CoverChoice => {
        const id = initialDraft?.coverStickerId;
        if (id && pack.stickers.some((st) => st.stickerId === id)) return { type: "existing", id };
        if (id && initialDraft?.addedStickers.some((st) => st.stickerId === id)) return { type: "pending", key: id };
        return { type: "existing", id: defaultCoverId };
    };

    const [name, setName] = useState(initialDraft?.name ?? pack.name);
    const [price, setPrice] = useState(String(initialDraft?.price ?? pack.price));
    const [visibility, setVisibility] = useState<PackVisibility>(pack.visibility);
    const [pendingStickers, setPendingStickers] = useState<StickerDraft[]>(
        () => (initialDraft?.addedStickers ?? []).map((st) => ({ uploaded: st, roles: st.roles })),
    );
    const [cover, setCover] = useState<CoverChoice>(initialCover);
    // 公開済みのぺったんの役割の変更（stickerId→役割id、空は「役割なし」）。「役割を保存」まで、ためておく
    const [roleEdits, setRoleEdits] = useState<Record<string, string>>({});
    const [savingRoles, setSavingRoles] = useState(false);
    const [rolesMessage, setRolesMessage] = useState<{ text: string; ok: boolean } | null>(null);
    const changedRoles = pack.stickers.filter(
        (s) => s.stickerId in roleEdits && roleEdits[s.stickerId] !== (s.roles?.[0] ?? ""),
    );
    const handleSaveRoles = async () => {
        if (savingRoles || changedRoles.length === 0) return;
        setSavingRoles(true);
        setRolesMessage(null);
        try {
            await updateStickerRoles({
                packId: pack.id,
                roles: changedRoles.map((s) => ({ stickerId: s.stickerId, roles: roleEdits[s.stickerId] ? [roleEdits[s.stickerId]] : [] })),
            });
            setRoleEdits({});
            setRolesMessage({ text: t("s001"), ok: true });
            onChanged();
        } catch (err) {
            setRolesMessage({ text: err instanceof Error ? err.message : t("s002"), ok: false });
        } finally {
            setSavingRoles(false);
        }
    };

    // 既存のぺったんの画像の拡大表示（開いている画像の番号）
    const [viewerIndex, setViewerIndex] = useState<number | null>(null);

    // 保存済みの編集内容（下書き）があるか。保存した画像（保存し直したときの掃除用）
    const [hasDraft, setHasDraft] = useState(initialDraft !== null);
    const savedAdded = useRef(initialDraft?.addedStickers ?? []);
    const [busy, setBusy] = useState<"draft" | "apply" | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);

    const [confirmingDelete, setConfirmingDelete] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState<string | null>(null);
    const canDelete = pack.ownerCount === 0;

    // 自分の削除の申請（ぺったん1枚の分も含む）。申請・差し替えのあとに、読み直す
    const [requests, setRequests] = useState<Map<string, PackDeletionRequest>>(new Map());
    const [requestsVersion, setRequestsVersion] = useState(0);
    useEffect(() => {
        let cancelled = false;
        getMyDeletionRequests(uid).then((m) => {
            if (!cancelled) setRequests(m);
        });
        return () => {
            cancelled = true;
        };
    }, [uid, requestsVersion]);
    const handleRowChanged = () => {
        setRequestsVersion((v) => v + 1);
        onChanged();
    };

    // 閲覧回数（出品者にだけ見える。取得できなければ「-」）
    const [viewCount, setViewCount] = useState<number | null | undefined>(undefined);
    useEffect(() => {
        let cancelled = false;
        getPackViewCount(pack.id).then((n) => {
            if (!cancelled) setViewCount(n);
        });
        return () => {
            cancelled = true;
        };
    }, [pack.id]);

    const pendingCoverIndex =
        cover.type === "pending" ? pendingStickers.findIndex((e) => draftEntryId(e) === cover.key) : -1;

    // 追加予定の画像を減らして、代表に選んだ画像が無くなったら、元の代表に戻す
    const handlePendingChange = (next: StickerDraft[]) => {
        if (cover.type === "pending" && !next.some((e) => draftEntryId(e) === cover.key)) {
            setCover({ type: "existing", id: defaultCoverId });
        }
        setPendingStickers(next);
        setNotice(null);
    };

    const validate = (): { trimmedName: string; priceValue: number } | null => {
        const trimmedName = name.trim();
        const priceValue = Number(price);
        if (!trimmedName) {
            setError(t("s003"));
            return null;
        }
        if (!Number.isInteger(priceValue) || priceValue < 0) {
            setError(t("s004"));
            return null;
        }
        if (priceValue > 0 && priceValue !== pack.price) {
            setError(t("s005"));
            return null;
        }
        if (visibility === "unlisted" && priceValue > 0) {
            setError(t("s006"));
            return null;
        }
        return { trimmedName, priceValue };
    };

    // 追加予定の画像をアップロードし、全て「アップロード済み」にする（再アップロードしない）
    const uploadPending = async () => {
        const inputs = await uploadFiles(uid, pendingStickers);
        const coverStickerId = resolveCoverStickerId(cover, pendingStickers, inputs);
        setPendingStickers(inputs.map((st) => ({ uploaded: st, roles: st.roles })));
        if (cover.type === "pending" && coverStickerId) setCover({ type: "pending", key: coverStickerId });
        return { inputs, coverStickerId };
    };

    // 下書き保存: 編集内容を保存する。公開中のぺったんは、このままで、変わらない
    const handleSaveDraft = async () => {
        if (busy) return;
        setError(null);
        setNotice(null);
        const v = validate();
        if (!v) return;
        setBusy("draft");
        try {
            const { inputs, coverStickerId } = await uploadPending();
            await savePackEditDraft(uid, pack.id, {
                name: v.trimmedName,
                price: v.priceValue,
                coverStickerId: coverStickerId ?? null,
                addedStickers: inputs,
            });
            // 追加予定から外した画像は、Storageからも消す
            await Promise.all(removedImageUrls(savedAdded.current, inputs).map(deleteStickerPackAssetByUrl));
            savedAdded.current = inputs;
            setHasDraft(true);
            setNotice(t("s007"));
        } catch (err) {
            setError(err instanceof Error ? err.message : t("s008"));
        } finally {
            setBusy(null);
        }
    };

    // 公開する: 編集内容を、公開中のぺったんに適用する
    const handleApply = async () => {
        if (busy) return;
        setError(null);
        setNotice(null);
        const v = validate();
        if (!v) return;
        setBusy("apply");
        try {
            const { inputs, coverStickerId } = await uploadPending();
            if (inputs.length > 0) {
                await addStickersToStickerPack({ packId: pack.id, stickers: inputs });
            }
            await updateStickerPackMeta({
                packId: pack.id,
                name: v.trimmedName,
                price: v.priceValue,
                ...(visibility !== pack.visibility ? { visibility } : {}),
                ...(coverStickerId ? { coverStickerId } : {}),
            });
            // 公開できたら、編集用の下書きは不要（追加した画像は、ぺったんが使うので消さない）
            if (hasDraft) {
                try {
                    await deletePackEditDraft(uid, pack.id, false);
                } catch {
                    // 下書きが残っても、公開は成功している
                }
            }
            setHasDraft(false);
            savedAdded.current = [];
            setPendingStickers([]);
            setCover(coverStickerId ? { type: "existing", id: coverStickerId } : { type: "existing", id: defaultCoverId });
            setNotice(t("s009"));
            onChanged();
        } catch (err) {
            setError(err instanceof Error ? err.message : t("s010"));
        } finally {
            setBusy(null);
        }
    };

    // 下書きを破棄: 保存した編集内容を消して、公開中の内容に戻す
    const handleDiscardDraft = async () => {
        if (busy) return;
        if (!window.confirm(t("s011"))) return;
        setError(null);
        setNotice(null);
        setBusy("draft");
        try {
            await deletePackEditDraft(uid, pack.id, true);
            savedAdded.current = [];
            setHasDraft(false);
            setPendingStickers([]);
            setName(pack.name);
            setPrice(String(pack.price));
            setCover({ type: "existing", id: defaultCoverId });
            setNotice(t("s012"));
        } catch (err) {
            setError(err instanceof Error ? err.message : t("s013"));
        } finally {
            setBusy(null);
        }
    };

    const handleDelete = async () => {
        setDeleteError(null);
        setDeleting(true);
        try {
            await deleteStickerPack({ packId: pack.id });
            // 編集用の下書きと、追加予定の画像も、一緒に消す
            await deletePackEditDraft(uid, pack.id, true).catch(() => {});
            onDeleted();
        } catch (err) {
            setDeleteError(err instanceof Error ? err.message : t("s014"));
            setDeleting(false);
        }
    };

    return (
        <div className="bg-surface-container-lowest/40 backdrop-blur-md border border-glass-edge/80 shadow-sm rounded-2xl p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-4">
                <Link
                    href={`/daidai-yokocho/${pack.id}`}
                    className="text-xs text-outline hover:text-blue-600 transition-colors"
                >
                    {t("s015")}
                </Link>
                <span className="text-xs text-outline">{t("stats", { views: viewCount === undefined ? "…" : (viewCount ?? "-"), sales: pack.salesCount, owners: pack.ownerCount })}</span>
            </div>

            {hasDraft && (
                <p className="text-xs text-primary-text bg-primary-container/60 rounded-lg px-4 py-2.5">
                    {t("s016")}
                </p>
            )}

            <div className="flex flex-col gap-2">
                <div className="flex flex-wrap gap-3">
                    {pack.stickers.map((sticker, i) => {
                        const isCover = cover.type === "existing" && sticker.stickerId === cover.id;
                        return (
                            <div key={sticker.stickerId || i} className="flex flex-col items-center gap-1 w-28">
                                <div className="relative w-16 h-16 rounded-lg overflow-hidden border border-outline-variant bg-surface-container-lowest/70">
                                    {sticker.imageUrl && (
                                        <button
                                            type="button"
                                            onClick={() => setViewerIndex(i)}
                                            aria-label={t("zoom", { name: sticker.name || t("s017") })}
                                            className="w-full h-full cursor-zoom-in"
                                        >
                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                            <img src={sticker.imageUrl} alt={sticker.name} className="w-full h-full object-contain" />
                                        </button>
                                    )}
                                    {/* 新規作成と同じ、★で代表を選ぶボタン（「公開する」まで、公開中のぺったんは変わらない） */}
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setCover({ type: "existing", id: sticker.stickerId });
                                            setNotice(null);
                                        }}
                                        aria-pressed={isCover}
                                        aria-label={isCover ? t("s018") : t("s019")}
                                        className="absolute bottom-0 left-0 bg-surface-container-lowest/85 w-5 h-5 flex items-center justify-center"
                                    >
                                        <Star className={`w-3.5 h-3.5 ${isCover ? "text-amber-500 dark:text-amber-400 fill-amber-500" : "text-outline"}`} />
                                    </button>
                                </div>
                                <StickerRowActions
                                    pack={pack}
                                    sticker={sticker}
                                    uid={uid}
                                    coverStickerId={defaultCoverId}
                                    request={requests.get(deletionRequestId(pack.id, sticker.stickerId))}
                                    onChanged={handleRowChanged}
                                />
                                <select
                                    value={roleEdits[sticker.stickerId] ?? sticker.roles?.[0] ?? ""}
                                    onChange={(e) => {
                                        setRoleEdits((prev) => ({ ...prev, [sticker.stickerId]: e.target.value }));
                                        setRolesMessage(null);
                                    }}
                                    aria-label={t("roleOf", { name: sticker.name || t("s017") })}
                                    className="w-full text-[11px] rounded border border-outline-variant bg-surface-container-lowest/70 px-1 py-0.5"
                                >
                                    <option value="">{t("s020")}</option>
                                    {roleOptions.map((r) => (
                                        <option key={r.roleId} value={r.roleId}>{r.name}</option>
                                    ))}
                                    {/* 一覧に無い役割（古い役割など）が付いているときも、選択肢として残す */}
                                    {sticker.roles?.[0] && !roleOptions.some((r) => r.roleId === sticker.roles[0]) && (
                                        <option value={sticker.roles[0]}>{sticker.roles[0]}</option>
                                    )}
                                </select>
                            </div>
                        );
                    })}
                </div>
                <p className="text-xs text-outline">{t("s021")}</p>
                <div className="flex flex-wrap items-center gap-3">
                    <button
                        type="button"
                        onClick={handleSaveRoles}
                        disabled={savingRoles || changedRoles.length === 0}
                        className="rounded-full border border-primary/50 text-primary-text px-5 py-1.5 text-xs font-bold hover:bg-primary-container/60 transition disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                        {savingRoles ? t("s022") : t("s023")}
                    </button>
                    {rolesMessage && (
                        <span className={`text-xs ${rolesMessage.ok ? "text-emerald-700 dark:text-emerald-200" : "text-red-600 dark:text-red-400"}`} role="status">{rolesMessage.text}</span>
                    )}
                </div>
                <p className="text-xs text-outline">{t("s024")}</p>
                <AnimatePresence>
                    {viewerIndex !== null && viewerIndex < pack.stickers.length && (
                        <ImageViewer
                            images={pack.stickers.map((s) => ({ url: s.imageUrl, name: s.name }))}
                            index={viewerIndex}
                            onIndexChange={setViewerIndex}
                            onClose={() => setViewerIndex(null)}
                        />
                    )}
                </AnimatePresence>
            </div>

            <div className="flex flex-col gap-2 pt-3 border-t border-glass-edge/60">
                <StickerImagePicker
                    entries={pendingStickers}
                    onChange={handlePendingChange}
                    roleOptions={roleOptions}
                    label={t("s025")}
                    coverIndex={pendingCoverIndex}
                    onCoverChange={(i) => {
                        setCover({ type: "pending", key: draftEntryId(pendingStickers[i]) ?? "" });
                        setNotice(null);
                    }}
                />
                <p className="text-xs text-outline">
                    {t("s026")}
                </p>
            </div>

            {/* ぺったん名と価格は、行を分けて入力する */}
            <div className="flex flex-col gap-4 pt-3 border-t border-glass-edge/60">
                <label className="flex flex-col gap-1.5 text-sm text-on-surface-variant">
                    {t("s027")}
                    <input
                        value={name}
                        onChange={(e) => {
                            setName(e.target.value);
                            setNotice(null);
                        }}
                        className="rounded-lg border border-outline-variant px-4 py-2.5 bg-surface-container-lowest/70 text-sm text-on-surface"
                    />
                </label>
                <label className="flex flex-col gap-1.5 text-sm text-on-surface-variant">
                    {t("s028")}
                    <input
                        type="number"
                        min={0}
                        step={1}
                        value={price}
                        onChange={(e) => {
                            setPrice(e.target.value);
                            setNotice(null);
                        }}
                        className="w-full sm:w-48 rounded-lg border border-outline-variant px-4 py-2.5 bg-surface-container-lowest/70 text-sm text-on-surface"
                    />
                </label>
                <p className="text-xs text-outline -mt-2">
                    {t("currentPrice", { price: formatPackPrice(pack.price, { free: t("free"), locale }) })}
                    {pack.price === 0 && t("s029")}
                </p>
                <VisibilityField
                    value={visibility}
                    onChange={(v) => {
                        setVisibility(v);
                        setNotice(null);
                    }}
                    packId={pack.visibility === "unlisted" ? pack.id : undefined}
                />
                {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
                {notice && <p className="text-xs text-emerald-700 dark:text-emerald-200" role="status">{notice}</p>}
                <div className="flex flex-col sm:flex-row gap-3">
                    <button
                        type="button"
                        onClick={handleSaveDraft}
                        disabled={busy !== null}
                        className="rounded-full border border-primary/50 text-primary-text px-8 py-3 text-sm font-bold hover:bg-primary-container/60 transition disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                        {busy === "draft" ? t("s022") : t("s030")}
                    </button>
                    <button
                        type="button"
                        onClick={handleApply}
                        disabled={busy !== null}
                        className="rounded-full bg-primary text-on-primary px-10 py-3 text-sm font-bold tracking-wider shadow-elevation-1 hover:bg-primary/90 hover:shadow-elevation-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {busy === "apply" ? t("s031") : t("s032")}
                    </button>
                </div>
                {hasDraft && (
                    <button
                        type="button"
                        onClick={handleDiscardDraft}
                        disabled={busy !== null}
                        className="self-start text-xs font-bold text-red-600 dark:text-red-400 hover:text-red-800 transition-colors disabled:text-outline"
                    >
                        {t("s033")}
                    </button>
                )}
            </div>

            <div className="flex flex-col gap-2 pt-3 border-t border-glass-edge/60">
                {confirmingDelete ? (
                    <div className="flex flex-wrap items-center gap-3">
                        <span className="text-sm text-on-surface-variant">{t("s034")}</span>
                        <button
                            onClick={() => setConfirmingDelete(false)}
                            disabled={deleting}
                            className="text-sm px-4 py-1.5 rounded-full border border-primary/50 text-primary-text hover:bg-primary-container/60 transition disabled:opacity-50"
                        >
                            {t("s035")}
                        </button>
                        <button
                            onClick={handleDelete}
                            disabled={deleting}
                            className="text-sm px-4 py-1.5 rounded-full bg-red-600 text-white hover:bg-red-700 transition disabled:opacity-50"
                        >
                            {deleting ? t("s036") : t("s037")}
                        </button>
                    </div>
                ) : (
                    <button
                        type="button"
                        onClick={() => setConfirmingDelete(true)}
                        disabled={!canDelete}
                        title={canDelete ? undefined : t("s038")}
                        className="self-start text-sm font-bold text-red-600 dark:text-red-400 hover:text-red-800 transition-colors disabled:text-outline disabled:cursor-not-allowed"
                    >
                        {t("s039")}
                    </button>
                )}
                {deleteError && <p className="text-xs text-red-600 dark:text-red-400">{deleteError}</p>}
            </div>
        </div>
    );
}
