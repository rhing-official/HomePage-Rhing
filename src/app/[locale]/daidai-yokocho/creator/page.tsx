"use client";

import { Pencil, PenTool } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { useRouter } from "@/i18n/navigation";
import { auth, onAuthStateChanged, type User } from "@/lib/firebaseAuth";
import {
    getOwnStickerPacks,
    getAllTags,
    formatPackPrice,
    getPackCover,
    type StickerPack,
} from "@/lib/stickerPacks";
import { getStickerRoles, type StickerRoleOption } from "@/lib/stickerRoles";
import { deleteStickerPack, requestStickerPackDeletion } from "@/lib/firebaseFunctions";
import DeletionRequestDialog from "@/components/daidai-yokocho/DeletionRequestDialog";
import { formatJstDateTime, getMyDeletionRequests, type PackDeletionRequest } from "@/lib/packDeletion";
import CreatePackForm from "@/components/daidai-yokocho/CreatePackForm";
import KindSwitch, { type CatalogKind } from "@/components/daidai-yokocho/KindSwitch";
import MyDesigns from "@/components/daidai-yokocho/MyDesigns";
import { deletePackDraft, deletePackEditDraft, listPackDrafts, listPackEditDraftIds, type PackDraft } from "@/lib/packDrafts";
import { getPackViewCount } from "@/lib/packStats";
import { ThumbRowSkeleton } from "@/components/Skeleton";

type TFn = ReturnType<typeof useTranslations>;

const CREATOR_PATH = "/daidai-yokocho/creator";

type StatusFilter = "all" | "pack" | "draft";
const STATUS_FILTER_OPTIONS = (t: TFn): { value: StatusFilter; label: string }[] => [
    { value: "all", label: t("s001") },
    { value: "pack", label: t("s002") },
    { value: "draft", label: t("s003") },
];
type ListItem =
    | { kind: "pack"; pack: StickerPack; at: number }
    | { kind: "draft"; draft: PackDraft; at: number };

export default function CreatorDashboardPage() {
    const t = useTranslations("creatorHome");
    const locale = useLocale();
    const router = useRouter();
    const [user, setUser] = useState<User | null>(null);
    const [ready, setReady] = useState(false);
    const [packs, setPacks] = useState<StickerPack[]>([]);
    const [loadingPacks, setLoadingPacks] = useState(false);
    const [tagSuggestions, setTagSuggestions] = useState<string[]>([]);
    const [roleOptions, setRoleOptions] = useState<StickerRoleOption[]>([]);
    // 下書き（作成の途中保存）。「編集」で、ぺったんの編集画面へ移る
    const [drafts, setDrafts] = useState<PackDraft[]>([]);
    const [formKey, setFormKey] = useState(0);
    // ぺったんと意匠の切り替え。意匠の側は、初めて開いた時に読み込み、以後は隠すだけにする
    const [kind, setKind] = useState<CatalogKind>("petan");
    const [designOpened, setDesignOpened] = useState(false);
    const formRef = useRef<HTMLDivElement>(null);
    // 作成済みのぺったんの絞り込み（公開中・下書き）と、公開中のぺったんの閲覧回数（出品者にだけ見える）
    const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
    // 編集内容の下書きがある、公開中のぺったんのID（一覧のバッジ用）
    const [editDraftIds, setEditDraftIds] = useState<Set<string>>(new Set());
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [viewCounts, setViewCounts] = useState<Map<string, number | null>>(new Map());
    // 利用者のいるぺったんの削除の申請（ぺったんのIDごと）と、申請の入力を開いているぺったん
    const [deletionRequests, setDeletionRequests] = useState<Map<string, PackDeletionRequest>>(new Map());
    const [requestTarget, setRequestTarget] = useState<StickerPack | null>(null);

    useEffect(() => onAuthStateChanged(auth, (u) => {
        setUser(u);
        setReady(true);
    }), []);

    // 未ログインならログインページに送り、処理後はこのページへ自動で戻す。
    useEffect(() => {
        if (ready && !user) {
            router.replace(`/login?redirect=${encodeURIComponent(CREATOR_PATH)}`);
        }
    }, [ready, user, router]);

    const reloadPacks = useCallback(async (uid: string) => {
        setLoadingPacks(true);
        try {
            const [loaded, requests] = await Promise.all([getOwnStickerPacks(uid), getMyDeletionRequests(uid)]);
            setPacks(loaded);
            setDeletionRequests(requests);
        } finally {
            setLoadingPacks(false);
        }
    }, []);

    // 公開中のぺったんの閲覧回数を取得する（取得できなければ、表示は「-」）
    useEffect(() => {
        let cancelled = false;
        Promise.all(packs.map(async (p) => [p.id, await getPackViewCount(p.id)] as const)).then((entries) => {
            if (!cancelled) setViewCounts(new Map(entries));
        });
        return () => {
            cancelled = true;
        };
    }, [packs]);

    const reloadDrafts = useCallback(async (uid: string) => {
        setDrafts(await listPackDrafts(uid));
    }, []);

    useEffect(() => {
        if (!user) return;
        reloadPacks(user.uid);
        reloadDrafts(user.uid);
        listPackEditDraftIds(user.uid).then(setEditDraftIds);
    }, [user, reloadPacks, reloadDrafts]);

    useEffect(() => {
        getAllTags().then(setTagSuggestions);
    }, []);

    useEffect(() => {
        getStickerRoles().then(setRoleOptions);
    }, []);

    if (!ready || !user) return null;

    const handleDeletePack = async (pack: StickerPack) => {
        // 利用者のいるぺったんは、直接は削除できない。削除を運営へ申請する
        if (pack.ownerCount > 0) {
            setRequestTarget(pack);
            return;
        }
        if (!window.confirm(t("deleteConfirm", { name: pack.name }))) return;
        setDeletingId(pack.id);
        try {
            await deleteStickerPack({ packId: pack.id });
            // 編集内容の下書きと、追加予定の画像も、一緒に消す
            await deletePackEditDraft(user.uid, pack.id, true).catch(() => {});
            await reloadPacks(user.uid);
        } catch (err) {
            window.alert(err instanceof Error ? err.message : t("s004"));
        } finally {
            setDeletingId(null);
        }
    };

    // 削除の申請の状態に応じた、削除ボタンの表示。利用者がいなければ「削除」、いれば「削除を申請」
    const deleteButtonState = (pack: StickerPack): { label: string; disabled: boolean; note?: string } => {
        const request = deletionRequests.get(pack.id);
        if (pack.deleteScheduledAt || request?.status === "scheduled") {
            const at = pack.deleteScheduledAt ?? request?.scheduledDeleteAt ?? null;
            return { label: t("s005"), disabled: true, note: at ? t("scheduledDelete", { when: formatJstDateTime(at, locale) }) : t("s006") };
        }
        if (request?.status === "pending") return { label: t("s007"), disabled: true, note: t("s008") };
        if (request?.status === "failed") return { label: t("s009"), disabled: true, note: t("s010") };
        if (pack.ownerCount > 0) {
            if (request?.status === "rejected") {
                return { label: t("s011"), disabled: false, note: t("rejectedNote", { note: request.decisionNote ? t("rejectedSuffix", { note: request.decisionNote }) : "" }) };
            }
            return { label: t("s012"), disabled: false };
        }
        return { label: t("s013"), disabled: false };
    };

    // 公開中のぺったんと下書きを、更新が新しい順に、1つの一覧にする
    const items: ListItem[] = [
        ...packs.map((pack): ListItem => ({ kind: "pack", pack, at: pack.updatedAt ?? pack.createdAt ?? 0 })),
        ...drafts.map((draft): ListItem => ({ kind: "draft", draft, at: draft.updatedAt ?? 0 })),
    ].sort((x, y) => y.at - x.at);
    const visibleItems = items.filter((it) => statusFilter === "all" || it.kind === statusFilter);

    return (
        <div className="w-full pb-24">
            <div className="container mx-auto px-6 pb-16 max-w-4xl">
                <h1 className="flex items-center gap-3 text-3xl font-bold tracking-widest text-on-surface mb-12">
                    <PenTool className="w-7 h-7 shrink-0" aria-hidden />
                    {t("s014")}
                </h1>

                <KindSwitch
                    value={kind}
                    onChange={(next) => {
                        if (next === "design") setDesignOpened(true);
                        setKind(next);
                    }}
                    className="-mt-4 mb-10 sm:mx-0"
                />

                {designOpened && (
                    <div hidden={kind !== "design"}>
                        <MyDesigns uid={user.uid} />
                    </div>
                )}

                <div hidden={kind !== "petan"}>
                <div ref={formRef}>
                    <CreatePackForm
                        key={`new-${formKey}`}
                        uid={user.uid}
                        tagSuggestions={tagSuggestions}
                        roleOptions={roleOptions}
                        draft={null}
                        draftCount={drafts.length}
                        onDraftsChanged={() => reloadDrafts(user.uid)}
                        onCreated={() => {
                            // 公開したら、空のフォームに戻す
                            setFormKey((k) => k + 1);
                            reloadPacks(user.uid);
                            reloadDrafts(user.uid);
                        }}
                    />
                </div>

                {/* 作成済みのぺったん（公開中と下書きを、絞り込める） */}
                <div className="mt-16">
                    <h2 className="text-xl font-bold text-on-surface mb-4">{t("s015")}</h2>

                    <div className="flex flex-wrap gap-2 mb-6" role="group" aria-label={t("s016")}>
                        {STATUS_FILTER_OPTIONS(t).map((o) => {
                            const count = o.value === "all" ? items.length : items.filter((it) => it.kind === o.value).length;
                            const active = statusFilter === o.value;
                            return (
                                <button
                                    key={o.value}
                                    type="button"
                                    onClick={() => setStatusFilter(o.value)}
                                    aria-pressed={active}
                                    className={`px-4 py-1.5 rounded-full text-sm border transition ${
                                        active
                                            ? "bg-primary text-on-primary border-primary"
                                            : "bg-surface-container-lowest/70 text-primary-text border-primary/30 hover:bg-primary-container/60"
                                    }`}
                                >
                                    {o.label}（{count}）
                                </button>
                            );
                        })}
                    </div>

                    {loadingPacks ? (
                        <ThumbRowSkeleton />
                    ) : visibleItems.length === 0 ? (
                        <p className="text-outline text-sm">
                            {items.length === 0 ? t("s017") : t("s018")}
                        </p>
                    ) : (
                        <div className="flex flex-col gap-4">
                            {visibleItems.map((item) =>
                                item.kind === "pack" ? (
                                    // 公開中: 行のどこを押しても販売ページへ移る（「編集」ボタンだけは、編集画面へ）
                                    <div
                                        key={`pack-${item.pack.id}`}
                                        className="group relative flex items-center gap-4 bg-surface-container-lowest/40 backdrop-blur-md border border-glass-edge/80 shadow-sm rounded-2xl p-4 hover:bg-surface-container-lowest/70 hover:shadow-md transition-all"
                                    >
                                        <div className="w-16 h-16 shrink-0 bg-surface-container-lowest rounded-xl overflow-hidden flex items-center justify-center">
                                            {getPackCover(item.pack)?.imageUrl && (
                                                // eslint-disable-next-line @next/next/no-img-element
                                                <img src={getPackCover(item.pack)!.imageUrl} alt="" className="w-full h-full object-contain p-1" />
                                            )}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-2 min-w-0">
                                                <span className="shrink-0 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-on-primary">
                                                    {item.pack.visibility === "unlisted" ? t("s019") : t("s002")}
                                                </span>
                                                <Link
                                                    href={`/daidai-yokocho/${item.pack.id}`}
                                                    className="block min-w-0 font-bold text-on-surface truncate after:absolute after:inset-0 after:content-[''] group-hover:text-primary-text transition-colors"
                                                >
                                                    {item.pack.name}
                                                </Link>
                                            </div>
                                            {editDraftIds.has(item.pack.id) && (
                                                <span className="relative z-10 mt-1 inline-block rounded-full bg-primary-container px-2 py-0.5 text-[10px] font-bold text-on-primary-container">
                                                    {t("s020")}
                                                </span>
                                            )}
                                            {deleteButtonState(item.pack).note && (
                                                <p className="relative z-10 mt-1 text-xs font-bold text-red-600 dark:text-red-400">{deleteButtonState(item.pack).note}</p>
                                            )}
                                            <p className="text-xs text-on-surface-subtle mt-1">
                                                {t("packStats", { price: formatPackPrice(item.pack.price, { free: t("free"), locale }), views: viewCounts.get(item.pack.id) ?? "-", owners: item.pack.ownerCount })}
                                            </p>
                                        </div>
                                        <Link
                                            href={`/daidai-yokocho/creator/edit/${item.pack.id}`}
                                            className="relative z-10 shrink-0 inline-flex items-center gap-1.5 rounded-full border border-primary/50 px-4 py-2 text-sm font-bold text-primary-text hover:bg-primary-container/60 transition-colors"
                                        >
                                            <Pencil className="w-4 h-4" aria-hidden />
                                            {t("s021")}
                                        </Link>
                                        {/* 利用者のいるぺったんは、直接は削除できない（運営へ申請する）。状態によって、グレーアウトする */}
                                        {(() => {
                                            const state = deleteButtonState(item.pack);
                                            return (
                                                <button
                                                    type="button"
                                                    disabled={state.disabled || deletingId === item.pack.id}
                                                    title={state.note}
                                                    onClick={() => handleDeletePack(item.pack)}
                                                    className="relative z-10 shrink-0 text-sm font-bold text-red-600 dark:text-red-400 hover:text-red-800 transition-colors disabled:text-outline disabled:cursor-not-allowed disabled:hover:text-outline"
                                                >
                                                    {deletingId === item.pack.id ? t("s022") : state.label}
                                                </button>
                                            );
                                        })()}
                                    </div>
                                ) : (
                    
                                    <div
                                        key={`draft-${item.draft.id}`}
                                        className="flex items-center gap-4 bg-surface-container-lowest/40 backdrop-blur-md border border-dashed border-primary/40 shadow-sm rounded-2xl p-4"
                                    >
                                        <div className="w-16 h-16 shrink-0 bg-surface-container-lowest rounded-xl overflow-hidden flex items-center justify-center">
                                            {(item.draft.stickers.find((st) => st.stickerId === item.draft.coverStickerId) ?? item.draft.stickers[0])?.imageUrl && (
                                                // eslint-disable-next-line @next/next/no-img-element
                                                <img
                                                    src={(item.draft.stickers.find((st) => st.stickerId === item.draft.coverStickerId) ?? item.draft.stickers[0]).imageUrl}
                                                    alt=""
                                                    className="w-full h-full object-contain p-1"
                                                />
                                            )}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="font-bold text-on-surface truncate">
                                                <span className="mr-2 inline-block rounded-full border border-dashed border-primary/60 bg-primary-container px-2 py-0.5 text-[10px] font-bold text-on-primary-container align-middle">
                                                    {t("s003")}
                                                </span>
                                                {item.draft.name || t("s023")}
                                            </p>
                                            {/* 未公開のぺったんは、価格だけを出す（作成時は、無料のみ） */}
                                            <p className="text-xs text-on-surface-subtle mt-1">{formatPackPrice(0, { free: t("free"), locale })}</p>
                                        </div>
                                        <Link
                                            href={`/daidai-yokocho/creator/drafts/${item.draft.id}`}
                                            className="shrink-0 inline-flex items-center gap-1.5 rounded-full border border-primary/50 px-4 py-2 text-sm font-bold text-primary-text hover:bg-primary-container/60 transition-colors"
                                        >
                                            <Pencil className="w-4 h-4" aria-hidden />
                                            {t("s021")}
                                        </Link>
                                        <button
                                            type="button"
                                            onClick={async () => {
                                                if (!window.confirm(t("s024"))) return;
                                                await deletePackDraft(user.uid, item.draft, true);
                                                reloadDrafts(user.uid);
                                            }}
                                            className="shrink-0 text-sm font-bold text-red-600 dark:text-red-400 hover:text-red-800 transition-colors"
                                        >
                                            {t("s013")}
                                        </button>
                                    </div>
                                ),
                            )}
                        </div>
                    )}
                </div>
                </div>
            </div>
            {requestTarget && (
                <DeletionRequestDialog
                    packName={requestTarget.name}
                    ownerCount={requestTarget.ownerCount}
                    onClose={() => setRequestTarget(null)}
                    onSubmit={async (reason) => {
                        await requestStickerPackDeletion({ packId: requestTarget.id, reason });
                        setRequestTarget(null);
                        await reloadPacks(user.uid);
                    }}
                />
            )}
        </div>
    );
}
