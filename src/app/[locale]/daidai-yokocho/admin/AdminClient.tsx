"use client";

import { useCallback, useEffect, useState } from "react";
import { useLibMessages } from "@/i18n/libMessages";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import KindSwitch, { type CatalogKind } from "@/components/daidai-yokocho/KindSwitch";
import ThemePackReviewPanel from "@/components/daidai-yokocho/ThemePackReviewPanel";
import NotFound from "@/app/[locale]/not-found";
import { ListRowSkeleton } from "@/components/Skeleton";
import { auth, onAuthStateChanged, type User } from "@/lib/firebaseAuth";
import DateTimePickerDialog from "@/components/daidai-yokocho/DateTimePickerDialog";
import { parseDateKey, weekdayName } from "@/lib/calendarGrid";
import { getCreatorProfiles, type CreatorProfile } from "@/lib/creatorProfiles";
import {
    approveStickerPackDeletion,
    cancelScheduledPackDeletion,
    rejectStickerPackDeletion,
} from "@/lib/firebaseFunctions";
import {
    requestNoticePreview,
    deletionStatusLabel,
    formatJstDateTime,
    formatJstSlash,
    listDeletionRequests,
    parseJstInput,
    toJstInput,
    validateDeleteAt,
    type PackDeletionRequest,
} from "@/lib/packDeletion";

const DEFAULT_NOTICE_DAYS = 7;
const SLOW_LOAD_MS = 15000; // これを超えても読み込みが終わらなければ、接続の案内を出す
const cardClass = "bg-surface-container-lowest/40 backdrop-blur-md border border-glass-edge/80 shadow-elevation-1 rounded-m3-xl";

type AccessState = "loading" | "denied" | "admin";

function creatorLabel(profile: CreatorProfile | undefined, uid: string): string {
    return profile?.nickname ?? (profile?.rhingSeed ? `@${profile.rhingSeed}` : uid.slice(0, 8));
}

// 削除する日時の入力（日本時間）。既定は7日後の同じ時刻
function defaultDeleteAtInput(): string {
    return toJstInput(new Date(Date.now() + DEFAULT_NOTICE_DAYS * 24 * 60 * 60 * 1000));
}

function RequestRow({
    request,
    creator,
    onChanged,
}: {
    request: PackDeletionRequest;
    creator: string;
    onChanged: () => Promise<void>;
}) {
    const t = useTranslations("adminClient");
    useLibMessages("packDeletionLib");
    const locale = useLocale();
    const [deleteAt, setDeleteAt] = useState(defaultDeleteAtInput);
    const [pickingDate, setPickingDate] = useState(false);
    // 緊急: 周知の期間（24時間）を設けず、すぐに削除する（権利侵害など、待てない場合）
    const [urgent, setUrgent] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const run = async (task: () => Promise<void>) => {
        setBusy(true);
        setError(null);
        try {
            await task();
            await onChanged();
        } catch (err) {
            setError(err instanceof Error ? err.message : t("s001"));
        } finally {
            setBusy(false);
        }
    };

    const isSticker = request.kind === "sticker";
    const stickerArg = isSticker ? { stickerId: request.stickerId } : {};
    const targetLabel = isSticker ? t("targetSticker", { pack: request.packName, sticker: request.stickerName }) : t("targetPack", { pack: request.packName });
    const approve = () => {
        if (urgent) {
            const preview = requestNoticePreview(request, Date.now(), true);
            if (
                !window.confirm(
                    t("approveUrgentConfirm", { target: targetLabel, owners: request.ownerCount, preview }),
                )
            ) {
                return;
            }
            void run(async () => {
                await approveStickerPackDeletion({ packId: request.packId, ...stickerArg, urgent: true });
            });
            return;
        }
        const at = parseJstInput(deleteAt);
        const problem = validateDeleteAt(at, new Date());
        if (problem) {
            setError(problem);
            return;
        }
        const preview = requestNoticePreview(request, at.getTime());
        if (
            !window.confirm(
                t("approveConfirm", { target: targetLabel, when: formatJstDateTime(at.getTime(), locale), owners: request.ownerCount, preview }),
            )
        ) {
            return;
        }
        void run(async () => {
            await approveStickerPackDeletion({ packId: request.packId, ...stickerArg, deleteAt: at.toISOString() });
        });
    };

    const reject = () => {
        const note = window.prompt(t("s002"), "");
        if (note === null) return;
        void run(async () => {
            await rejectStickerPackDeletion({ packId: request.packId, ...stickerArg, note });
        });
    };

    const cancel = () => {
        if (!window.confirm(t("cancelConfirm", { target: targetLabel, note: isSticker ? t("s003") : t("s004") }))) return;
        void run(async () => {
            await cancelScheduledPackDeletion({ packId: request.packId, ...stickerArg });
        });
    };

    const deleteAtParts = parseDateKey(deleteAt.slice(0, 10));
    const dateInput = (
        <div className="flex flex-col gap-1 text-xs text-on-surface-subtle">
            {t("s005")}
            <button
                type="button"
                onClick={() => setPickingDate(true)}
                disabled={urgent}
                className="self-start disabled:opacity-40 disabled:cursor-not-allowed rounded-lg border border-outline-variant bg-surface-container-lowest/70 px-3 py-2 text-sm text-on-surface text-left hover:bg-surface-container-lowest transition-colors"
            >
                {t("deleteAtLine", { month: deleteAtParts.month, day: deleteAtParts.day, weekday: weekdayName(deleteAtParts.year, deleteAtParts.month, deleteAtParts.day, locale), time: deleteAt.slice(11, 16) })}
            </button>
            <label className="flex items-start gap-2 mt-1 text-xs text-on-surface-variant cursor-pointer max-w-xs">
                <input type="checkbox" checked={urgent} onChange={(e) => setUrgent(e.target.checked)} className="mt-0.5" />
                <span>
                    {t.rich("urgentLabel", { b: (chunks) => <span className="font-bold text-red-600 dark:text-red-400">{chunks}</span> })}
                </span>
            </label>
            {pickingDate && (
                <DateTimePickerDialog
                    value={deleteAt}
                    onClose={() => setPickingDate(false)}
                    onSubmit={(v) => {
                        setDeleteAt(v);
                        setError(null);
                        setPickingDate(false);
                    }}
                />
            )}
        </div>
    );
    const button = "px-4 py-2 rounded-full text-sm font-bold transition-colors disabled:opacity-50";

    return (
        <li className={`${cardClass} p-5 flex flex-col gap-3`}>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                {/* ぺったん名は大きく、押しやすく（販売ページを開いて、画像を確認できる） */}
                <Link
                    href={`/daidai-yokocho/${request.packId}`}
                    className="text-xl font-bold text-on-surface hover:text-primary-text underline underline-offset-4 decoration-outline/50 hover:decoration-primary transition-colors py-1"
                >
                    {request.packName || request.packId}
                    {isSticker && <span className="font-normal text-on-surface-variant">{t("ofSticker", { name: request.stickerName || request.stickerId })}</span>}
                </Link>
                <span className="text-xs rounded-full bg-surface-container-high px-2 py-0.5 font-bold text-on-surface-variant">
                    {isSticker ? t("s006") : t("s007")}
                </span>
                <span className="text-xs rounded-full bg-primary-container px-2 py-0.5 font-bold text-on-primary-container">
                    {deletionStatusLabel(request.status)}
                </span>
                <span className="text-xs text-on-surface-subtle">
                    {t("sellerOwners", { creator, n: request.ownerCount })}
                    {request.requestedAt ? t("requestedAt", { when: formatJstSlash(request.requestedAt) }) : ""}
                </span>
            </div>
            <p className="text-sm text-on-surface-variant whitespace-pre-wrap break-words">{t("reason", { reason: request.reason || t("s008") })}</p>

            {request.status === "scheduled" && request.scheduledDeleteAt && (
                <p className="text-sm font-bold text-red-600 dark:text-red-400">
                    {t("scheduledAt", { when: formatJstDateTime(request.scheduledDeleteAt, locale) })}
                    {request.noticeCount !== null ? t("noticeCount", { n: request.noticeCount }) : ""}
                </p>
            )}
            {request.noticeError && <p className="text-xs text-red-600 dark:text-red-400">{t("noticeFailed", { error: request.noticeError })}</p>}
            {request.status === "failed" && <p className="text-xs text-red-600 dark:text-red-400">{t("deleteFailed", { error: request.error })}</p>}
            {request.status === "rejected" && request.decisionNote && <p className="text-xs text-on-surface-subtle">{t("rejectNote", { note: request.decisionNote })}</p>}
            {request.status === "completed" && request.completedAt && (
                <p className="text-xs text-on-surface-subtle">{t("completedAt", { when: formatJstDateTime(request.completedAt, locale) })}</p>
            )}

            {(request.status === "pending" || request.status === "failed") && (
                <div className="flex flex-wrap items-end gap-3">
                    {dateInput}
                    <button type="button" disabled={busy} onClick={approve} className={`${button} bg-primary text-on-primary hover:bg-primary/90`}>
                        {request.status === "failed" ? t("s009") : t("s010")}
                    </button>
                    {request.status === "pending" && (
                        <button type="button" disabled={busy} onClick={reject} className={`${button} border border-outline/50 text-on-surface-variant hover:bg-surface-container-high`}>
                            {t("s011")}
                        </button>
                    )}
                </div>
            )}
            {request.status === "scheduled" && (
                <div className="flex flex-wrap gap-3">
                    <button type="button" disabled={busy} onClick={cancel} className={`${button} border border-red-300 dark:border-red-800 text-red-600 dark:text-red-400 hover:bg-red-50`}>
                        {t("s012")}
                    </button>
                </div>
            )}
            {error && <p className="text-sm text-red-600 dark:text-red-400" role="alert">{error}</p>}
        </li>
    );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
    return (
        <section className="flex flex-col gap-3">
            <h2 className="text-lg font-bold text-on-surface tracking-wider">{title}</h2>
            {hint && <p className="text-xs text-on-surface-subtle -mt-1">{hint}</p>}
            {children}
        </section>
    );
}

export default function AdminClient() {
    const t = useTranslations("adminClient");
    // ぺったん（ぺったんの削除の申請）と意匠（意匠の審査）の切り替え。URLは同じ
    const [kind, setKind] = useState<CatalogKind>("petan");
    // 意匠の側は、初めて開いた時に読み込み、以後は表示を隠すだけにする（切り替えるたびに読み込み直さない）
    const [designOpened, setDesignOpened] = useState(false);
    const switchKind = (next: CatalogKind) => {
        if (next === "design") setDesignOpened(true);
        setKind(next);
    };
    const [user, setUser] = useState<User | null>(null);
    const [access, setAccess] = useState<AccessState>("loading");
    const [requests, setRequests] = useState<PackDeletionRequest[]>([]);
    const [creators, setCreators] = useState<Map<string, CreatorProfile>>(new Map());
    const [loadError, setLoadError] = useState<string | null>(null);
    // 何回目の読み込みまで終わったか（refreshKeyと同じなら、読み込み済み）。接続できていないのと、
    // 本当に0件なのを区別するため、終わるまでは「読み込み中」を出す
    const [loadedKey, setLoadedKey] = useState<number | null>(null);
    // 読み込みが長く終わらないとき（VPN・拡張機能・ネットワークでFirestoreに届かない等）の案内
    const [slow, setSlow] = useState(false);

    // 管理者かどうかは、ログイン中のアカウントの管理者クレーム（admin: true、DaiDaiの管理画面と同じ）で見る。
    // ここの判定は表示を切り替えるだけで、実際の権限は、Cloud Functionsとfirestore.rulesが判定する
    useEffect(
        () =>
            onAuthStateChanged(auth, (u) => {
                setUser(u);
                if (!u) {
                    setAccess("denied");
                    return;
                }
                u.getIdTokenResult()
                    .then((token) => setAccess(token.claims.admin === true ? "admin" : "denied"))
                    .catch(() => setAccess("denied"));
            }),
        [],
    );

    // 申請を読み込み直すときは、refreshKeyを変える（処理のあとに、一覧を最新にする）
    const [refreshKey, setRefreshKey] = useState(0);
    const reload = useCallback(async () => {
        setRefreshKey((k) => k + 1);
    }, []);

    useEffect(() => {
        if (access !== "admin") return;
        let cancelled = false;
        const slowTimer = window.setTimeout(() => setSlow(true), SLOW_LOAD_MS);
        listDeletionRequests()
            .then(async (list) => {
                const profiles = await getCreatorProfiles(list.map((r) => r.creatorId));
                if (cancelled) return;
                setRequests(list);
                setCreators(profiles);
                setLoadError(null);
                setSlow(false);
                setLoadedKey(refreshKey);
            })
            .catch((err) => {
                if (!cancelled) setLoadError(err instanceof Error ? err.message : t("s013"));
            })
            .finally(() => window.clearTimeout(slowTimer));
        return () => {
            cancelled = true;
            window.clearTimeout(slowTimer);
        };
    }, [access, refreshKey]);

    if (access === "loading") return null;

    // 管理者でなければ（未ログイン・クレーム無し・判定の失敗も）、存在しないURLと同じ404美術館を出す。
    // 管理画面があること自体を、URLを知っただけの人に教えないため（DaiDaiの/adminと同じ）
    if (access !== "admin" || !user) return <NotFound />;

    const pending = requests.filter((r) => r.status === "pending");
    const scheduled = requests
        .filter((r) => r.status === "scheduled" || r.status === "failed")
        .sort((a, b) => (a.scheduledDeleteAt ?? 0) - (b.scheduledDeleteAt ?? 0));
    const history = requests.filter((r) => r.status === "completed" || r.status === "rejected" || r.status === "cancelled").slice(0, 50);

    const loaded = loadedKey === refreshKey;
    const count = (n: number) => (loaded ? `（${n}）` : "");
    const renderRows = (list: PackDeletionRequest[], empty: string) =>
        !loaded && list.length === 0 ? (
            <ListRowSkeleton count={2} />
        ) : list.length === 0 ? (
            <p className="text-sm text-on-surface-subtle">{empty}</p>
        ) : (
            <ul className="flex flex-col gap-4">
                {list.map((r) => (
                    <RequestRow key={`${r.requestId}-${r.status}`} request={r} creator={creatorLabel(creators.get(r.creatorId), r.creatorId)} onChanged={reload} />
                ))}
            </ul>
        );

    return (
        <div className="container mx-auto px-6 max-w-3xl pb-24 flex flex-col gap-10">
            <div>
                <h1 className="text-2xl font-bold text-on-surface tracking-wider">{t("s014")}</h1>
                {/* 2つの説明を、同じ場所に重ねる。高さが長い方に揃うので、切り替えてもスイッチの位置が動かない */}
                <div className="mt-1 grid text-sm text-on-surface-subtle">
                    <p className={`col-start-1 row-start-1 ${kind === "petan" ? "" : "invisible"}`} aria-hidden={kind !== "petan"}>
                        {t("s015")}
                    </p>
                    <p className={`col-start-1 row-start-1 ${kind === "design" ? "" : "invisible"}`} aria-hidden={kind !== "design"}>
                        {t("s016")}
                    </p>
                </div>
            </div>
            <KindSwitch value={kind} onChange={switchKind} className="-mt-4" />
            <p className="text-xs text-outline -mt-6">
                {t("loggedIn", { email: user.email ?? t("s017"), uid: user.uid.slice(0, 8) })}
            </p>
            {designOpened && (
                <div hidden={kind !== "design"}>
                    <ThemePackReviewPanel />
                </div>
            )}
            <div hidden={kind !== "petan"} className="flex flex-col gap-10">
                <>
                {loadError && <p className="text-sm text-red-600 dark:text-red-400" role="alert">{loadError}</p>}
                {slow && !loaded && !loadError && (
                    <p className="text-sm text-amber-700 dark:text-amber-200" role="status">
                        {t("s018")}
                    </p>
                )}
                <Section title={t("secPending", { count: count(pending.length) })} hint={t("s019")}>
                    {renderRows(pending, t("s020"))}
                </Section>
                <Section title={t("secScheduled", { count: count(scheduled.length) })}>{renderRows(scheduled, t("s021"))}</Section>
                <Section title={t("s022")}>{renderRows(history, t("s023"))}</Section>
                </>
            </div>
        </div>
    );
}
