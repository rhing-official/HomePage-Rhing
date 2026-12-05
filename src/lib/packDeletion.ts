import { collection, getDocs, limit, orderBy, query, Timestamp, where, type DocumentData } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { msg } from "@/i18n/libMessages";

// 出品済みぺったんの削除の申請（2026-11-17）。利用者のいる（ownerCount > 0）ぺったんは、出品者が運営へ
// 申請し、運営（管理者）が日時を指定して承認する。承認後は、その時刻に自動で完全に削除される。
// 申請は packDeletionRequests/{packId}（書き込みはCloud Functionsのみ、DaiDaiリポジトリのfirestore.rules参照）。

export type PackDeletionStatus = "pending" | "scheduled" | "completed" | "rejected" | "cancelled" | "failed";

export interface PackDeletionRequest {
    // 文書ID。ぺったんの削除はpackId、ぺったん1枚の削除は「packId__stickerId」
    requestId: string;
    kind: "pack" | "sticker";
    stickerId: string;
    stickerName: string;
    packId: string;
    packName: string;
    creatorId: string;
    reason: string;
    ownerCount: number;
    status: PackDeletionStatus;
    requestedAt: number | null;
    scheduledDeleteAt: number | null;
    decidedAt: number | null;
    decisionNote: string;
    completedAt: number | null;
    error: string;
    noticeCount: number | null;
    noticeError: string;
}

// DaiDaiリポジトリ functions/src/packDeletion.ts と同じ値
export const DELETION_TEXT_MAX = 200;
export const DELETION_MIN_NOTICE_MS = 24 * 60 * 60 * 1000;
export const DELETION_MAX_AHEAD_MS = 366 * 24 * 60 * 60 * 1000;

const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

// 問題が有れば、その種類を表す識別子（表示の文言は、呼び出し側が、言語ごとの辞書から出す）。無ければnull
export function validateDeletionReason(value: string): "empty" | "tooLong" | null {
    const text = value.trim();
    if (text === "") return "empty";
    if (text.length > DELETION_TEXT_MAX) return "tooLong";
    return null;
}

// 削除する日時の検査（今から24時間以上先）。問題が無ければnull
// 問題が有れば、その種類を表す識別子。無ければnull
export function validateDeleteAt(date: Date, now: Date): "invalid" | "tooSoon" | "tooFar" | null {
    if (Number.isNaN(date.getTime())) return "invalid";
    if (date.getTime() - now.getTime() < DELETION_MIN_NOTICE_MS) return "tooSoon";
    if (date.getTime() - now.getTime() > DELETION_MAX_AHEAD_MS) return "tooFar";
    return null;
}

// <input type="datetime-local">の値（"2026-11-24T12:30"）を、日本時間として解釈した日時にする
export function parseJstInput(value: string): Date {
    return new Date(`${value}:00+09:00`);
}

// 日時を、<input type="datetime-local">の値（日本時間、"2026-11-24T12:30"）にする
export function toJstInput(date: Date): string {
    const shifted = new Date(date.getTime() + JST_OFFSET_MS);
    return shifted.toISOString().slice(0, 16);
}

// 日本時間の「2026/11/17 12:34」（/で区切る）。管理画面の申請時間など、時刻を正確に見せたいとき用
export function formatJstSlash(ms: number): string {
    const j = new Date(ms + JST_OFFSET_MS);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${j.getUTCFullYear()}/${pad(j.getUTCMonth() + 1)}/${pad(j.getUTCDate())} ${pad(j.getUTCHours())}:${pad(j.getUTCMinutes())}`;
}

// 日本時間の「何月何日何時（何分）」。分が0なら省く（Cloud Functionsの定型文と同じ）
// locale が日本語以外なら、その言語の書式で、日本時間であることを添える
export function formatJstDateTime(ms: number, locale = "ja"): string {
    if (locale !== "ja") {
        const minute = new Date(ms + JST_OFFSET_MS).getUTCMinutes();
        const text = new Intl.DateTimeFormat(locale, { month: "long", day: "numeric", hour: "numeric", minute: minute === 0 ? undefined : "2-digit", timeZone: "Asia/Tokyo" }).format(ms);
        return `${text} (JST)`;
    }
    const j = new Date(ms + JST_OFFSET_MS);
    const minute = j.getUTCMinutes();
    const time = minute === 0 ? msg("packDeletionLib", "m001", "{v1}時", { v1: j.getUTCHours() }) : msg("packDeletionLib", "m002", "{v1}時{minute}分", { v1: j.getUTCHours(), minute });
    return msg("packDeletionLib", "m003", "{v1}月{v2}日{time}", { v1: j.getUTCMonth() + 1, v2: j.getUTCDate(), time });
}

// 入手した人へ送られるお知らせの文面（Cloud Functionsの packDeletionNoticeText と同じ。確認用のプレビュー）
export function deletionNoticePreview(packName: string, deleteAtMs: number, urgent = false): string {
    if (urgent) return msg("packDeletionLib", "m004", "「{packName}」というぺったんをお使いの利用者の方に連絡します。緊急の対応のため、まもなく使えなくなります。", { packName });
    return msg("packDeletionLib", "m005", "「{packName}」というぺったんをお使いの利用者の方に連絡します。{v2}に使えなくなります。", { packName, v2: formatJstDateTime(deleteAtMs) });
}

// 入手した人へ送られるお知らせの文面（1枚の削除。Cloud Functionsの stickerDeletionNoticeText と同じ）
export function stickerDeletionNoticePreview(packName: string, stickerName: string, deleteAtMs: number, urgent = false): string {
    if (urgent) {
        return msg("packDeletionLib", "m006", "「{packName}」の中の「{stickerName}」をお使いの利用者の方に連絡します。緊急の対応のため、まもなく使えなくなります。", { packName, stickerName });
    }
    return msg("packDeletionLib", "m007", "「{packName}」の中の「{stickerName}」をお使いの利用者の方に連絡します。{v3}に使えなくなります。", { packName, stickerName, v3: formatJstDateTime(deleteAtMs) });
}

// 申請の種別に合わせた、お知らせの文面
export function requestNoticePreview(
    request: Pick<PackDeletionRequest, "kind" | "packName" | "stickerName">,
    deleteAtMs: number,
    urgent = false,
): string {
    return request.kind === "sticker"
        ? stickerDeletionNoticePreview(request.packName, request.stickerName, deleteAtMs, urgent)
        : deletionNoticePreview(request.packName, deleteAtMs, urgent);
}

// 申請の文書ID（Cloud Functionsの deletionRequestId と同じ）
export function deletionRequestId(packId: string, stickerId?: string): string {
    return stickerId ? `${packId}__${stickerId}` : packId;
}

// DaiDaiリポジトリ functions/src/index.ts の MIN_STICKERS_PER_PACK と同じ
export const MIN_STICKERS_PER_PACK = 4;

// ぺったんから1枚を削除してよいか（削除後の枚数の下限、代表は不可）。問題が無ければnull
export function validateStickerRemoval(stickerIds: string[], stickerId: string, coverStickerId: string | null | undefined): string | null {
    if (!stickerIds.includes(stickerId)) return msg("packDeletionLib", "m008", "このぺったんに、その画像は有りません");
    if (stickerIds.length - 1 < MIN_STICKERS_PER_PACK) {
        return msg("packDeletionLib", "m009", "ぺったんには{MIN_STICKERS_PER_PACK}枚以上の画像が必要です。ぺったんごと削除する場合は、ぺったんの削除を申請してください", { MIN_STICKERS_PER_PACK });
    }
    if (coverStickerId && coverStickerId === stickerId) {
        return msg("packDeletionLib", "m010", "代表のぺったんは削除出来ません。先に、代表を別のぺったんに変えてください");
    }
    return null;
}

export function deletionStatusLabel(status: PackDeletionStatus): string {
    switch (status) {
        case "pending":
            return msg("packDeletionLib", "m011", "申請中");
        case "scheduled":
            return msg("packDeletionLib", "m012", "削除予定");
        case "completed":
            return msg("packDeletionLib", "m013", "削除済み");
        case "rejected":
            return msg("packDeletionLib", "m014", "却下");
        case "cancelled":
            return msg("packDeletionLib", "m015", "取り消し");
        case "failed":
            return msg("packDeletionLib", "m016", "削除に失敗");
    }
}

const STATUSES: PackDeletionStatus[] = ["pending", "scheduled", "completed", "rejected", "cancelled", "failed"];

function millis(value: unknown): number | null {
    return value instanceof Timestamp ? value.toMillis() : null;
}

export function toDeletionRequest(id: string, data: DocumentData): PackDeletionRequest {
    const status = STATUSES.includes(data.status) ? (data.status as PackDeletionStatus) : "pending";
    return {
        requestId: id,
        kind: data.kind === "sticker" ? "sticker" : "pack",
        stickerId: typeof data.stickerId === "string" ? data.stickerId : "",
        stickerName: typeof data.stickerName === "string" ? data.stickerName : "",
        packId: typeof data.packId === "string" ? data.packId : id,
        packName: typeof data.packName === "string" ? data.packName : "",
        creatorId: typeof data.creatorId === "string" ? data.creatorId : "",
        reason: typeof data.reason === "string" ? data.reason : "",
        ownerCount: typeof data.ownerCount === "number" ? data.ownerCount : 0,
        status,
        requestedAt: millis(data.requestedAt),
        scheduledDeleteAt: millis(data.scheduledDeleteAt),
        decidedAt: millis(data.decidedAt),
        decisionNote: typeof data.decisionNote === "string" ? data.decisionNote : "",
        completedAt: millis(data.completedAt),
        error: typeof data.error === "string" ? data.error : "",
        noticeCount: typeof data.noticeCount === "number" ? data.noticeCount : null,
        noticeError: typeof data.noticeError === "string" ? data.noticeError : "",
    };
}

// 自分（出品者）の削除の申請。読めない（ルール未デプロイ等）ときは空にして、画面を止めない
export async function getMyDeletionRequests(creatorId: string): Promise<Map<string, PackDeletionRequest>> {
    try {
        const snapshot = await getDocs(query(collection(db, "packDeletionRequests"), where("creatorId", "==", creatorId)));
        return new Map(snapshot.docs.map((d) => [d.id, toDeletionRequest(d.id, d.data())]));
    } catch {
        return new Map();
    }
}

// 管理画面用: 全ての削除の申請（新しい申請順、最大200件）。管理者だけが読める
export async function listDeletionRequests(): Promise<PackDeletionRequest[]> {
    const snapshot = await getDocs(query(collection(db, "packDeletionRequests"), orderBy("requestedAt", "desc"), limit(200)));
    return snapshot.docs.map((d) => toDeletionRequest(d.id, d.data()));
}
