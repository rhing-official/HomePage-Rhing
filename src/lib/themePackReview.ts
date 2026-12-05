"use client";

import { collection, doc, getDoc, getDocs, limit, orderBy, query, where } from "firebase/firestore";
import { getBytes, getDownloadURL, getStorage, ref } from "firebase/storage";
import { db, firebaseApp } from "@/lib/firebase";
import { checkContrast, type ContrastReport } from "@/lib/themePack/contrast";
import { parseThemePack, THEME_PACK_LIMITS, type ParsedThemePack } from "@/lib/themePack/spec";
import type { ThemePackDraft } from "@/lib/themePack/build";
import { msg } from "@/i18n/libMessages";

// 意匠の審査（管理者）。themePackSubmissionsは、管理者と投稿者本人だけが読める。

const storage = getStorage(firebaseApp);

export type ThemePackSubmissionStatus =
    | "submitted"
    | "inReview"
    | "approved"
    | "rejected"
    | "withdrawn"
    | "suspended"
    | string;

export interface ThemePackSubmission {
    id: string;
    packId: string;
    creatorId: string;
    version: number;
    status: ThemePackSubmissionStatus;
    assetPath: string;
    /** 補強前の古い投稿には無い */
    name: string | null;
    decisionNote: string | null;
    createdAt: Date | null;
}

const statusLabels = (): Record<string, string> => ({
    submitted: msg("themePackReviewLib", "m001", "審査待ち"),
    inReview: msg("themePackReviewLib", "m002", "審査中"),
    approved: msg("themePackReviewLib", "m003", "公開中"),
    rejected: msg("themePackReviewLib", "m004", "差し戻し"),
    withdrawn: msg("themePackReviewLib", "m005", "取り下げ"),
    suspended: msg("themePackReviewLib", "m006", "配信停止"),
});

export function submissionStatusLabel(status: string): string {
    return statusLabels()[status] ?? status;
}

/** 審査できる状態（承認・差し戻しの対象） */
export function isReviewable(status: string): boolean {
    return status === "submitted" || status === "inReview";
}

export async function listThemePackSubmissions(): Promise<ThemePackSubmission[]> {
    const snap = await getDocs(query(collection(db, "themePackSubmissions"), orderBy("createdAt", "desc"), limit(200)));
    return snap.docs.map((d) => {
        const data = d.data();
        const created = data.createdAt as { toDate?: () => Date } | undefined;
        return {
            id: d.id,
            packId: String(data.packId ?? ""),
            creatorId: String(data.creatorId ?? ""),
            version: Number(data.version ?? 0),
            status: String(data.status ?? ""),
            assetPath: String(data.assetPath ?? ""),
            name: typeof data.name === "string" ? data.name : null,
            decisionNote: typeof data.decisionNote === "string" ? data.decisionNote : null,
            createdAt: created && typeof created.toDate === "function" ? created.toDate() : null,
        };
    });
}

export interface ThemePackPreviewData {
    pack: ParsedThemePack;
    contrast: ContrastReport;
    /** 背景画像の表示用URL（画像だけに使う） */
    backgroundUrl: string | null;
    /** メニューチップの画像の表示用URL（無ければ省く） */
    menuChipUrl?: string | null;
    warnings: string[];
}

/** 投稿の素材（pack.jsonと背景画像）を、保存先から読んで、プレビュー用に整える */
export async function loadThemePackPreview(assetPath: string): Promise<ThemePackPreviewData> {
    const bytes = await getBytes(ref(storage, `${assetPath}/pack.json`), 64 * 1024);
    const parsed = parseThemePack(new TextDecoder("utf-8").decode(bytes));
    if (!parsed.ok) throw new Error(msg("themePackReviewLib", "m007", "pack.jsonを読めません。{v1}", { v1: parsed.error }));
    const pack = parsed.pack;

    let backgroundUrl: string | null = null;
    if (pack.backgroundImage) {
        // ファイル名は、検査で、英数字・_・-と拡張子だけに限られている（..や/は入らない）。画像が無い時は、背景なしで出す
        backgroundUrl = await getDownloadURL(ref(storage, `${assetPath}/${pack.backgroundImage}`)).catch(() => null);
    }
    let menuChipUrl: string | null = null;
    if (pack.menuChipImage) {
        menuChipUrl = await getDownloadURL(ref(storage, `${assetPath}/${pack.menuChipImage}`)).catch(() => null);
    }
    return { pack, contrast: checkContrast(pack), backgroundUrl, menuChipUrl, warnings: parsed.warnings };
}

// 公開中の意匠（themePacks。誰でも読める）。承認された版だけが入る
export interface PublicThemePack {
    id: string;
    /** approved（公開中）・withdrawn（取り下げ）・suspended（配信停止）。一覧に出るのはapprovedだけ */
    status?: string;
    name: string;
    creatorId: string;
    version: number;
    brightness: string;
    assetPath: string;
    approvedAt: Date | null;
    /** 取得した人の数（公開用の文書が持つ） */
    ownerCount?: number;
}

export async function listPublicThemePacks(): Promise<PublicThemePack[]> {
    const snap = await getDocs(query(collection(db, "themePacks"), where("status", "==", "approved"), limit(200)));
    const list = snap.docs.map((d) => {
        const data = d.data();
        const at = data.approvedAt as { toDate?: () => Date } | undefined;
        return {
            id: d.id,
            name: String(data.name ?? ""),
            creatorId: String(data.creatorId ?? ""),
            version: Number(data.version ?? 0),
            brightness: String(data.brightness ?? "both"),
            assetPath: String(data.assetPath ?? ""),
            approvedAt: at && typeof at.toDate === "function" ? at.toDate() : null,
        };
    });
    // 新しく公開された順（並べ替えはこちらで行い、複合インデックスを増やさない）
    return list.filter((p) => p.name && p.assetPath).sort((a, b) => (b.approvedAt?.getTime() ?? 0) - (a.approvedAt?.getTime() ?? 0));
}

// 公開中の意匠1件（承認されたものだけ）。無い・停止中・承認前はnull
export async function getPublicThemePack(id: string): Promise<PublicThemePack | null> {
    const snap = await getDoc(doc(db, "themePacks", id));
    if (!snap.exists()) return null;
    const data = snap.data();
    if (data.status !== "approved") return null;
    const at = data.approvedAt as { toDate?: () => Date } | undefined;
    return {
        id: snap.id,
        name: String(data.name ?? ""),
        creatorId: String(data.creatorId ?? ""),
        version: Number(data.version ?? 0),
        brightness: String(data.brightness ?? "both"),
        assetPath: String(data.assetPath ?? ""),
        approvedAt: at && typeof at.toDate === "function" ? at.toDate() : null,
    };
}

// 意匠1件を、状態に関わらず読む（取得した人が、取り下げ・停止の後も見られるように）。無ければnull
export async function getThemePack(id: string): Promise<PublicThemePack | null> {
    const snap = await getDoc(doc(db, "themePacks", id));
    if (!snap.exists()) return null;
    const data = snap.data();
    const at = data.approvedAt as { toDate?: () => Date } | undefined;
    return {
        id: snap.id,
        status: String(data.status ?? ""),
        name: String(data.name ?? ""),
        creatorId: String(data.creatorId ?? ""),
        version: Number(data.version ?? 0),
        brightness: String(data.brightness ?? "both"),
        assetPath: String(data.assetPath ?? ""),
        approvedAt: at && typeof at.toDate === "function" ? at.toDate() : null,
        ownerCount: typeof data.ownerCount === "number" ? data.ownerCount : undefined,
    };
}

// 取得済みの意匠のid（users/{uid}/ownedThemePacks）。本人だけが読める
export async function listOwnedThemePackIds(uid: string): Promise<string[]> {
    const snap = await getDocs(collection(db, "users", uid, "ownedThemePacks"));
    return snap.docs.map((d) => d.id);
}

// 取得した時刻（ミリ秒。無ければ0）つきの、取得済みの意匠（取り下げ・停止になったものも含む）
export async function listOwnedThemePackEntries(uid: string): Promise<{ pack: PublicThemePack; addedAt: number }[]> {
    const snap = await getDocs(collection(db, "users", uid, "ownedThemePacks"));
    const docs = snap.docs.map((d) => {
        const at = d.data({ serverTimestamps: "estimate" }).grantedAt as { toMillis?: () => number } | undefined;
        return { id: d.id, addedAt: at && typeof at.toMillis === "function" ? at.toMillis() : 0 };
    });
    const packs = await Promise.all(docs.map((d) => getThemePack(d.id).catch(() => null)));
    return docs.flatMap((d, i) => (packs[i] ? [{ pack: packs[i]!, addedAt: d.addedAt }] : []));
}

// 取得済みの意匠の一覧（取り下げ・停止になったものも含む）
export async function listOwnedThemePacks(uid: string): Promise<PublicThemePack[]> {
    const ids = await listOwnedThemePackIds(uid);
    const packs = await Promise.all(ids.map((id) => getThemePack(id).catch(() => null)));
    return packs.filter((p): p is PublicThemePack => p !== null);
}

// 自分の投稿の一覧（審査待ち・差し戻し・公開中・取り下げなど）。creatorIdで絞るクエリは、本人だけに許されている
export async function listMyThemePackSubmissions(uid: string): Promise<ThemePackSubmission[]> {
    const snap = await getDocs(query(collection(db, "themePackSubmissions"), where("creatorId", "==", uid), limit(100)));
    const list = snap.docs.map((d) => {
        const data = d.data();
        const created = data.createdAt as { toDate?: () => Date } | undefined;
        return {
            id: d.id,
            packId: String(data.packId ?? ""),
            creatorId: String(data.creatorId ?? ""),
            version: Number(data.version ?? 0),
            status: String(data.status ?? ""),
            assetPath: String(data.assetPath ?? ""),
            name: typeof data.name === "string" ? data.name : null,
            decisionNote: typeof data.decisionNote === "string" ? data.decisionNote : null,
            createdAt: created && typeof created.toDate === "function" ? created.toDate() : null,
        };
    });
    // 新しい順（並べ替えはこちらで行い、複合インデックスを増やさない）
    return list.sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
}

export async function isThemePackOwned(uid: string, packId: string): Promise<boolean> {
    const snap = await getDoc(doc(db, "users", uid, "ownedThemePacks", packId));
    return snap.exists();
}

// あるクリエイターの、公開中の意匠（クリエイターのページ用）。新しく公開された順
export async function listPublicThemePacksByCreator(creatorId: string): Promise<PublicThemePack[]> {
    const snap = await getDocs(query(collection(db, "themePacks"), where("creatorId", "==", creatorId), where("status", "==", "approved"), limit(100)));
    const list = snap.docs.map((d) => {
        const data = d.data();
        const at = data.approvedAt as { toDate?: () => Date } | undefined;
        return {
            id: d.id,
            name: String(data.name ?? ""),
            creatorId: String(data.creatorId ?? ""),
            version: Number(data.version ?? 0),
            brightness: String(data.brightness ?? "both"),
            assetPath: String(data.assetPath ?? ""),
            approvedAt: at && typeof at.toDate === "function" ? at.toDate() : null,
        };
    });
    return list.filter((p) => p.name && p.assetPath).sort((a, b) => (b.approvedAt?.getTime() ?? 0) - (a.approvedAt?.getTime() ?? 0));
}

/** 自分の投稿を1件、読む。他人の投稿や、無い投稿は、null（投稿の文書は、管理者と投稿者本人だけが読める） */
export async function getMyThemePackSubmission(submissionId: string, uid: string): Promise<ThemePackSubmission | null> {
    const snap = await getDoc(doc(db, "themePackSubmissions", submissionId));
    if (!snap.exists()) return null;
    const data = snap.data();
    if (data.creatorId !== uid) return null;
    const created = data.createdAt as { toDate?: () => Date } | undefined;
    return {
        id: snap.id,
        packId: String(data.packId ?? ""),
        creatorId: String(data.creatorId ?? ""),
        version: Number(data.version ?? 0),
        status: String(data.status ?? ""),
        assetPath: String(data.assetPath ?? ""),
        name: typeof data.name === "string" ? data.name : null,
        decisionNote: typeof data.decisionNote === "string" ? data.decisionNote : null,
        createdAt: created && typeof created.toDate === "function" ? created.toDate() : null,
    };
}

/**
 * 投稿済みの素材（pack.jsonと画像）を、作成画面の下書きに読み直す。idは引き継ぐ（同じidの再投稿が、新しい版になる）。
 * 作者の表示は、作成画面では書かないので、空にする。
 */
export async function loadThemePackDraft(assetPath: string): Promise<ThemePackDraft> {
    const bytes = await getBytes(ref(storage, `${assetPath}/pack.json`), THEME_PACK_LIMITS.packJsonMaxBytes);
    const parsed = parseThemePack(new TextDecoder("utf-8").decode(bytes));
    if (!parsed.ok) throw new Error(msg("themePackReviewLib", "m007", "pack.jsonを読めません。{v1}", { v1: parsed.error }));
    const pack = parsed.pack;
    const draft: ThemePackDraft = {
        id: pack.id,
        name: pack.name,
        author: "",
        brightness: pack.brightness,
        shape: pack.shape,
        colors: { light: { ...pack.colors.light }, dark: { ...pack.colors.dark } },
    };
    if (pack.backgroundImage) {
        const ext = pack.backgroundImage.slice(pack.backgroundImage.lastIndexOf(".") + 1).toLowerCase();
        const kind = ext === "png" ? "png" : ext === "webp" ? "webp" : ext === "jpg" || ext === "jpeg" ? "jpg" : null;
        if (kind) {
            const img = await getBytes(ref(storage, `${assetPath}/${pack.backgroundImage}`), THEME_PACK_LIMITS.imageMaxBytes);
            draft.background = { ext: kind, bytes: new Uint8Array(img) };
        }
    }
    if (pack.menuChipImage) {
        const img = await getBytes(ref(storage, `${assetPath}/${pack.menuChipImage}`), THEME_PACK_LIMITS.menuChipMaxBytes);
        draft.menuChip = { bytes: new Uint8Array(img) };
    }
    return draft;
}
