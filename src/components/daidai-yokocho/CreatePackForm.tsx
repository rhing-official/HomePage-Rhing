"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { STICKER_PACK_CATEGORIES } from "@/lib/stickerPacks";
import type { StickerRoleOption } from "@/lib/stickerRoles";
import { createStickerPack } from "@/lib/firebaseFunctions";
import StickerImagePicker, {
    draftEntryId,
    uploadFiles,
    type StickerDraft,
} from "@/components/daidai-yokocho/StickerImagePicker";
import {
    DRAFT_MAX,
    canSaveDraft,
    deletePackDraft,
    removedImageUrls,
    savePackDraft,
    type PackDraft,
} from "@/lib/packDrafts";
import { deleteStickerPackAssetByUrl } from "@/lib/firebaseStorage";
import VisibilityField, { type PackVisibility } from "@/components/daidai-yokocho/VisibilityField";

const MIN_STICKERS_PER_PACK = 4;
const MAX_TAGS = 5;

// ぺったんの新規作成（または、下書きのぺったんの編集）フォーム。「下書き保存」と「公開する」の2つのボタンがある
export default function CreatePackForm({
    uid,
    tagSuggestions,
    roleOptions,
    draft,
    draftCount,
    onDraftsChanged,
    onCreated,
}: {
    uid: string;
    tagSuggestions: string[];
    roleOptions: StickerRoleOption[];
    // 編集する下書き（なければ新規）。別の下書きに切り替えるときは、keyを変えて作り直す
    draft: PackDraft | null;
    draftCount: number;
    onDraftsChanged: () => void;
    onCreated: () => void;
}) {
    const t = useTranslations("createPackForm");
    const tCat = useTranslations("stickerCategories");
    const [name, setName] = useState(draft?.name ?? "");
    const [category, setCategory] = useState(draft?.category ?? "");
    const [visibility, setVisibility] = useState<PackVisibility>("public");
    const [tags, setTags] = useState<string[]>(draft?.tags ?? []);
    const [stickers, setStickers] = useState<StickerDraft[]>(
        () => (draft?.stickers ?? []).map((s) => ({ uploaded: s, roles: s.roles })),
    );
    // ぺったんの代表にする画像の位置（初期は先頭、下書きなら保存した代表）。画像を減らして範囲外になったら、先頭に戻す
    const [coverIndex, setCoverIndex] = useState(() => {
        const i = draft ? draft.stickers.findIndex((s) => s.stickerId === draft.coverStickerId) : -1;
        return i >= 0 ? i : 0;
    });
    const effectiveCover = coverIndex < stickers.length ? coverIndex : 0;
    const [submitting, setSubmitting] = useState(false);
    const [savingDraft, setSavingDraft] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    // 保存済みの下書き（なければnull）と、その時点の画像（保存し直したときの掃除用）
    const [draftId, setDraftId] = useState<string | null>(draft?.id ?? null);
    const savedStickers = useRef(draft?.stickers ?? []);

    // 画像が増減しても、代表に選んだ画像が、そのまま代表であり続けるようにする（消えたら先頭）
    const handleStickersChange = (next: StickerDraft[]) => {
        const coverId = stickers[effectiveCover] ? draftEntryId(stickers[effectiveCover]) : undefined;
        const moved = coverId ? next.findIndex((e) => draftEntryId(e) === coverId) : -1;
        setCoverIndex(moved >= 0 ? moved : 0);
        setStickers(next);
        setNotice(null);
    };

    const isValid = name.trim() !== "" && stickers.length >= MIN_STICKERS_PER_PACK;
    const busy = submitting || savingDraft;

    // アップロード後は、全ての画像を「アップロード済み」にして、再度の保存・公開で再アップロードしない
    const uploadAll = async () => {
        const inputs = await uploadFiles(uid, stickers);
        setStickers(inputs.map((s) => ({ uploaded: s, roles: s.roles })));
        return inputs;
    };

    const handleSaveDraft = async () => {
        if (!canSaveDraft(name, stickers.length) || busy) return;
        if (!draftId && draftCount >= DRAFT_MAX) {
            setError(t("draftLimit", { max: DRAFT_MAX }));
            return;
        }
        setError(null);
        setNotice(null);
        setSavingDraft(true);
        try {
            const inputs = await uploadAll();
            const id = await savePackDraft(uid, draftId, {
                name: name.trim(),
                category,
                tags,
                stickers: inputs,
                coverStickerId: inputs[effectiveCover]?.stickerId ?? null,
            });
            // 下書きから外した画像は、Storageからも消す
            await Promise.all(removedImageUrls(savedStickers.current, inputs).map(deleteStickerPackAssetByUrl));
            savedStickers.current = inputs;
            setDraftId(id);
            setNotice(t("s001"));
            onDraftsChanged();
        } catch (err) {
            setError(err instanceof Error ? err.message : t("s002"));
        } finally {
            setSavingDraft(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!isValid || busy) return;
        setError(null);
        setNotice(null);
        setSubmitting(true);
        try {
            const stickerInputs = await uploadAll();
            await createStickerPack({
                name: name.trim(),
                price: 0,
                stickers: stickerInputs,
                category,
                tags,
                coverStickerId: stickerInputs[effectiveCover]?.stickerId,
                visibility,
            });
            // 下書きから公開したら、下書きは消す（画像は、ぺったんが使うので消さない）
            if (draftId) {
                try {
                    await deletePackDraft(uid, { id: draftId, stickers: stickerInputs }, false);
                } catch {
                    // 下書きが残っても、公開は成功している
                }
            }
            setName("");
            setCategory("");
            setVisibility("public");
            setTags([]);
            setStickers([]);
            setCoverIndex(0);
            setDraftId(null);
            savedStickers.current = [];
            onCreated();
        } catch (err) {
            setError(err instanceof Error ? err.message : t("s003"));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <form
            onSubmit={handleSubmit}
            className="bg-surface-container-lowest/40 backdrop-blur-md border border-glass-edge/80 shadow-md shadow-outline-variant/30 rounded-3xl p-8 flex flex-col gap-5"
        >
            {/* 下書きの編集画面では、ページの見出し「ぺったんの編集」があるので、フォームの見出しは出さない */}
            {!draft && <h2 className="text-xl font-bold text-on-surface">{t("newTitle")}</h2>}

            <label className="flex flex-col gap-1.5 text-sm text-on-surface-variant">
                {t("s004")}
                <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="rounded-lg border border-outline-variant px-4 py-2 bg-surface-container-lowest/70"
                />
            </label>

            <p className="text-sm text-on-surface-subtle bg-surface-container border border-outline-variant rounded-lg px-4 py-2.5">
                {t("s005")}
            </p>

            <label className="flex flex-col gap-1.5 text-sm text-on-surface-variant">
                {t("s006")}
                <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="rounded-lg border border-outline-variant px-4 py-2 bg-surface-container-lowest/70"
                >
                    <option value="">{t("s007")}</option>
                    {STICKER_PACK_CATEGORIES.map((c) => (
                        <option key={c} value={c}>{tCat(c)}</option>
                    ))}
                </select>
            </label>

            <VisibilityField value={visibility} onChange={setVisibility} />

            <div className="flex flex-col gap-1.5 text-sm text-on-surface-variant">
                {t("tagsLabel", { max: MAX_TAGS })}
                <TagInput tags={tags} onChange={setTags} suggestions={tagSuggestions} />
            </div>

            <div className="flex flex-col gap-1.5 text-sm text-on-surface-variant">
                {t("imagesLabel", { min: MIN_STICKERS_PER_PACK })}
                <p className="text-xs text-outline">
                    {t("s008")}
                </p>
                <StickerImagePicker
                    entries={stickers}
                    onChange={handleStickersChange}
                    roleOptions={roleOptions}
                    label={t("s009")}
                    coverIndex={effectiveCover}
                    onCoverChange={setCoverIndex}
                />
                {stickers.length > 0 && (
                    <p className="text-xs text-outline">{t("s010")}</p>
                )}
            </div>

            {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
            {notice && <p className="text-sm text-emerald-700 dark:text-emerald-200" role="status">{notice}</p>}

            <div className="flex flex-col sm:flex-row gap-3">
                <button
                    type="button"
                    onClick={handleSaveDraft}
                    disabled={!canSaveDraft(name, stickers.length) || busy}
                    className="px-8 py-3 rounded-full border border-primary/50 text-primary-text font-bold hover:bg-primary-container/60 transition disabled:opacity-40 disabled:cursor-not-allowed"
                >
                    {savingDraft ? t("s011") : t("s012")}
                </button>
                <button
                    type="submit"
                    disabled={!isValid || busy}
                    className={`px-8 py-3 rounded-full shadow-lg font-bold transition ${isValid && !busy
                        ? "bg-primary text-on-primary hover:bg-primary/90 cursor-pointer"
                        : "bg-outline-variant text-outline cursor-not-allowed shadow-none"
                        }`}
                >
                    {submitting ? t("s013") : t("s014")}
                </button>
            </div>
            {!isValid && (
                <p className="text-xs text-outline">{t("publishNote", { min: MIN_STICKERS_PER_PACK })}</p>
            )}
        </form>
    );
}

// noteのハッシュタグ入力のように、文字を打つと候補が絞り込まれるタグ入力欄。
// #付きのチップで表示し、最大MAX_TAGS個まで登録できる。
function TagInput({
    tags,
    onChange,
    suggestions,
}: {
    tags: string[];
    onChange: (tags: string[]) => void;
    suggestions: string[];
}) {
    const t = useTranslations("createPackForm");
    const [input, setInput] = useState("");
    const [showSuggestions, setShowSuggestions] = useState(false);

    const filtered = input.trim()
        ? suggestions.filter((s) => s.includes(input.trim()) && !tags.includes(s)).slice(0, 8)
        : [];

    const addTag = (raw: string) => {
        const tag = raw.trim().replace(/^#/, "");
        if (!tag || tags.length >= MAX_TAGS || tags.includes(tag)) return;
        onChange([...tags, tag]);
        setInput("");
        setShowSuggestions(false);
    };

    return (
        <div className="relative">
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-outline-variant px-3 py-2 bg-surface-container-lowest/70">
                {tags.map((tag) => (
                    <span key={tag} className="flex items-center gap-1 bg-primary-container text-on-primary-container text-sm px-3 py-1 rounded-full">
                        #{tag}
                        <button
                            type="button"
                            onClick={() => onChange(tags.filter((t) => t !== tag))}
                            className="text-outline hover:text-on-surface-variant"
                            aria-label={t("removeTag", { tag })}
                        >
                            ×
                        </button>
                    </span>
                ))}
                {tags.length < MAX_TAGS && (
                    <input
                        value={input}
                        onChange={(e) => {
                            setInput(e.target.value);
                            setShowSuggestions(true);
                        }}
                        onFocus={() => setShowSuggestions(true)}
                        onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === ",") {
                                e.preventDefault();
                                addTag(input);
                            } else if (e.key === "Backspace" && !input && tags.length > 0) {
                                onChange(tags.slice(0, -1));
                            }
                        }}
                        onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
                        placeholder={tags.length === 0 ? t("s015") : ""}
                        className="flex-1 min-w-[8em] outline-none text-sm bg-transparent"
                    />
                )}
            </div>
            {showSuggestions && filtered.length > 0 && (
                <div className="absolute z-10 mt-1 w-full rounded-lg border border-outline-variant bg-surface-container-lowest shadow-md overflow-hidden">
                    {filtered.map((s) => (
                        <button
                            key={s}
                            type="button"
                            onClick={() => addTag(s)}
                            className="block w-full text-left px-4 py-2 text-sm text-on-surface-variant hover:bg-surface-container"
                        >
                            #{s}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
