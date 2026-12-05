"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLibMessages } from "@/i18n/libMessages";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useRouter } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";
import { Palette } from "lucide-react";
import { auth, onAuthStateChanged, type User } from "@/lib/firebaseAuth";
import ThemePackPreview from "@/components/daidai-yokocho/ThemePackPreview";
import { buildThemePackZip, emptyDraft, newPackId, type ThemePackDraft } from "@/lib/themePack/build";
import { clearDraft, loadDraft, saveDraft } from "@/lib/themePack/draftStore";
import { checkContrast, MIN_CONTRAST_RATIO } from "@/lib/themePack/contrast";
import { readImageInfo } from "@/lib/themePack/imageSize";
import { COLOR_KEYS, colorLabels, SHAPE_RANGES, THEME_PACK_LIMITS, type ThemePackBrightness, type ThemePackColorKey } from "@/lib/themePack/spec";
import { getMyThemePackSubmission, loadThemePackDraft, type ThemePackSubmission } from "@/lib/themePackReview";
import { validateThemePackZip } from "@/lib/themePack/validate";
import { formatBytes } from "@/lib/themePack/zip";
import { ResultList } from "../new/ThemePackSubmitForm";
import SubmitPanel from "../new/SubmitPanel";

const BASE_PATH = "/daidai-yokocho/creator/themes/create";
const HEX = /^#[0-9a-fA-F]{6}$/;

const card = "rounded-m3-lg bg-surface-container-lowest border border-outline-variant shadow-sm p-6 flex flex-col gap-4";
const input = "w-full rounded-lg border border-outline/50 px-3 py-2 text-sm text-on-surface focus:outline-none focus:border-primary";

export default function ThemePackCreateForm() {
    const t = useTranslations("themeCreateForm");
    useLibMessages("themePackValidate");
    useLibMessages("themePackSpec");
    useLibMessages("themePackZip");
    useLibMessages("themePackContrast");
    const router = useRouter();
    // `?from=投稿のid`: 投稿済みの意匠から、新しい版を作る。下書きの保存とは、別に扱う（保存済みの下書きを、上書きしない）
    const fromId = useSearchParams().get("from");
    const PAGE_PATH = fromId ? `${BASE_PATH}?from=${encodeURIComponent(fromId)}` : BASE_PATH;
    const [base, setBase] = useState<ThemePackSubmission | null>(null);
    const [baseError, setBaseError] = useState<string | null>(null);
    const [user, setUser] = useState<User | null>(null);
    const [ready, setReady] = useState(false);
    const [draft, setDraft] = useState<ThemePackDraft>(emptyDraft);
    const [loaded, setLoaded] = useState(false);
    const [saveError, setSaveError] = useState(false);
    const bgInput = useRef<HTMLInputElement>(null);
    const chipInput = useRef<HTMLInputElement>(null);

    useEffect(
        () =>
            onAuthStateChanged(auth, (u) => {
                setUser(u);
                setReady(true);
            }),
        [],
    );
    useEffect(() => {
        if (ready && !user) router.replace(`/login?redirect=${encodeURIComponent(PAGE_PATH)}`);
    }, [ready, user, router, PAGE_PATH]);

    // 下書きを、このブラウザの中から読む。新しい版を作る時は、投稿済みの素材から読む
    useEffect(() => {
        if (!ready || !user) return;
        if (fromId) {
            getMyThemePackSubmission(fromId, user.uid)
                .then(async (sub) => {
                    if (!sub) throw new Error(t("s001"));
                    setDraft(await loadThemePackDraft(sub.assetPath));
                    setBase(sub);
                })
                .catch((err) => setBaseError(err instanceof Error ? err.message : t("s002")))
                .finally(() => setLoaded(true));
            return;
        }
        loadDraft()
            .then((d) => d && setDraft({ ...emptyDraft(), ...d, id: d.id || newPackId(), author: "" }))
            .catch(() => undefined)
            .finally(() => setLoaded(true));
    }, [ready, user, fromId]);

    // 入力が止まってから、下書きを保存する（新しい版を作る時は保存しない）
    useEffect(() => {
        if (!loaded || fromId) return;
        const t = setTimeout(() => {
            saveDraft(draft).then(
                () => setSaveError(false),
                () => setSaveError(true),
            );
        }, 600);
        return () => clearTimeout(t);
    }, [draft, loaded, fromId]);

    const result = useMemo(() => validateThemePackZip(buildThemePackZip(draft)), [draft]);

    // 画像の表示用URL。差し替えや離脱の時に解放する
    const bgBytes = draft.background?.bytes;
    const chipBytes = draft.menuChip?.bytes;
    const bgUrl = useBlobUrl(bgBytes, draft.background?.ext === "jpg" ? "image/jpeg" : `image/${draft.background?.ext ?? "png"}`);
    const chipUrl = useBlobUrl(chipBytes, "image/png");

    if (!ready || !user) return null;

    const set = (patch: Partial<ThemePackDraft>) => setDraft((d) => ({ ...d, ...patch }));
    const setColor = (scope: "light" | "dark", key: ThemePackColorKey, value: string) =>
        setDraft((d) => ({ ...d, colors: { ...d.colors, [scope]: { ...d.colors[scope], [key]: value } } }));
    const setShape = (patch: Partial<ThemePackDraft["shape"]>) => setDraft((d) => ({ ...d, shape: { ...d.shape, ...patch } }));

    const pickBackground = async (file: File) => {
        const bytes = new Uint8Array(await file.arrayBuffer());
        const info = readImageInfo(bytes);
        const ext = info?.type === "jpeg" ? "jpg" : info?.type;
        if (!ext) {
            alert(t("s003"));
            return;
        }
        set({ background: { ext, bytes } });
    };
    const pickChip = async (file: File) => {
        const bytes = new Uint8Array(await file.arrayBuffer());
        if (readImageInfo(bytes)?.type !== "png") {
            alert(t("s004"));
            return;
        }
        set({ menuChip: { bytes } });
    };

    const scopes: ("light" | "dark")[] = draft.brightness === "both" ? ["light", "dark"] : [draft.brightness];
    const live = result.pack
        ? { pack: result.pack, contrast: checkContrast(result.pack), backgroundUrl: bgUrl, menuChipUrl: chipUrl, warnings: result.warnings }
        : null;
    const lowContrast = live?.contrast.checks.filter((c) => !c.pass) ?? [];

    return (
        <div className="w-full pb-24">
            <div className="container mx-auto px-6 pb-16 max-w-3xl flex flex-col gap-8">
                <div>
                    <h1 className="flex flex-wrap items-center gap-x-3 gap-y-2 text-3xl font-bold tracking-widest text-on-surface">
                        <Palette className="w-7 h-7 shrink-0" aria-hidden />
                        {t("s005")}
                    </h1>
                    <p className="mt-3 text-sm text-on-surface-subtle leading-relaxed">
                        {t("s006")}
                        <Link href="/daidai-yokocho/creator/themes/new" className="underline underline-offset-2 hover:text-on-surface">
                            {t("s007")}
                        </Link>
                        {t("s008")}
                    </p>
                    {fromId && base && (
                        <p className="mt-3 rounded-lg bg-primary-container/50 px-4 py-3 text-sm text-on-surface leading-relaxed">
                            {t("newVersion", { name: base.name ?? draft.name, version: base.version + 1 })}
                        </p>
                    )}
                    {baseError && <p className="mt-3 text-sm text-red-600 dark:text-red-400">{baseError}</p>}
                    {saveError && <p className="mt-2 text-sm text-red-600 dark:text-red-400">{t("saveError")}</p>}
                </div>

                {/* 基本 */}
                <section className={card}>
                    <h2 className="font-bold text-on-surface">{t("s009")}</h2>
                    <Field label={t("s010")} hint={t("s011")}>
                        <input className={input} value={draft.name} maxLength={40} onChange={(e) => set({ name: e.target.value })} />
                    </Field>
                    <Field label={t("s012")}>
                        <select className={input} value={draft.brightness} onChange={(e) => set({ brightness: e.target.value as ThemePackBrightness })}>
                            <option value="both">{t("s013")}</option>
                            <option value="light">{t("s014")}</option>
                            <option value="dark">{t("s015")}</option>
                        </select>
                    </Field>
                </section>

                {/* 形 */}
                <section className={card}>
                    <h2 className="font-bold text-on-surface">{t("s016")}</h2>
                    <Range
                        label={t("s017")}
                        value={draft.shape.borderWidth}
                        min={SHAPE_RANGES.borderWidth.min}
                        max={SHAPE_RANGES.borderWidth.max}
                        step={0.5}
                        onChange={(v) => setShape({ borderWidth: v })}
                    />
                    <Range label={t("s018")} value={draft.shape.radius} min={SHAPE_RANGES.radius.min} max={SHAPE_RANGES.radius.max} step={1} onChange={(v) => setShape({ radius: v })} />
                    <Range
                        label={t("s019")}
                        value={draft.shape.shadowOffset[0]}
                        min={SHAPE_RANGES.shadowOffset.min}
                        max={SHAPE_RANGES.shadowOffset.max}
                        step={1}
                        onChange={(v) => setShape({ shadowOffset: [v, draft.shape.shadowOffset[1]] })}
                    />
                    <Range
                        label={t("s020")}
                        value={draft.shape.shadowOffset[1]}
                        min={SHAPE_RANGES.shadowOffset.min}
                        max={SHAPE_RANGES.shadowOffset.max}
                        step={1}
                        onChange={(v) => setShape({ shadowOffset: [draft.shape.shadowOffset[0], v] })}
                    />
                </section>

                {/* 色 */}
                {scopes.map((scope) => (
                    <section key={scope} className={card}>
                        <h2 className="font-bold text-on-surface">{scope === "light" ? t("s021") : t("s022")}</h2>
                        <p className="text-xs text-on-surface-subtle leading-relaxed">{t("s023")}</p>
                        {COLOR_KEYS.map((k) => (
                            <ColorField key={k} label={colorLabels()[k]} value={draft.colors[scope][k] ?? ""} onChange={(v) => setColor(scope, k, v)} />
                        ))}
                    </section>
                ))}
                {lowContrast.length > 0 && (
                    <div className="rounded-m3-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-4 text-sm text-amber-800 dark:text-amber-200 leading-relaxed" role="status">
                        {t("contrastWarn", { min: MIN_CONTRAST_RATIO })}
                    </div>
                )}

                {/* 画像 */}
                <section className={card}>
                    <h2 className="font-bold text-on-surface">{t("s024")}</h2>
                    <p className="text-xs text-on-surface-subtle leading-relaxed">
                        {t("bgHint", { bytes: formatBytes(THEME_PACK_LIMITS.imageMaxBytes), side: THEME_PACK_LIMITS.imageMaxSide })}
                    </p>
                    <ImagePicker
                        inputRef={bgInput}
                        accept="image/png,image/webp,image/jpeg"
                        url={bgUrl}
                        info={bgBytes ? readImageInfo(bgBytes) : null}
                        size={bgBytes?.length}
                        onPick={pickBackground}
                        onRemove={() => set({ background: undefined })}
                    />
                </section>
                <section className={card}>
                    <h2 className="font-bold text-on-surface">{t("s025")}</h2>
                    <p className="text-xs text-on-surface-subtle leading-relaxed">
                        {t("chipHint", { bytes: formatBytes(THEME_PACK_LIMITS.menuChipMaxBytes), side: THEME_PACK_LIMITS.menuChipMaxSide })}
                    </p>
                    <ImagePicker
                        inputRef={chipInput}
                        accept="image/png"
                        url={chipUrl}
                        info={chipBytes ? readImageInfo(chipBytes) : null}
                        size={chipBytes?.length}
                        onPick={pickChip}
                        onRemove={() => set({ menuChip: undefined })}
                    />
                </section>

                {/* プレビューと確認 */}
                <section className={card} aria-live="polite">
                    <h2 className="font-bold text-on-surface">{t("s026")}</h2>
                    {live ? <ThemePackPreview data={live} /> : <p className="text-sm text-on-surface-subtle">{t("previewEmpty")}</p>}
                </section>
                {result.errors.length > 0 && <ResultList title={t("s027")} tone="error" items={result.errors} />}
                {result.warnings.length > 0 && <ResultList title={t("s028")} tone="warning" items={result.warnings} />}
                {result.ok && result.passed.length > 0 && <ResultList title={t("s029")} tone="ok" items={result.passed} />}

                <div className="flex items-center gap-4">
                    {!fromId && (
                    <button
                        type="button"
                        onClick={() => {
                            if (confirm(t("s030"))) {
                                setDraft(emptyDraft());
                                void clearDraft();
                            }
                        }}
                        className="text-sm text-on-surface-subtle underline underline-offset-2 hover:text-on-surface"
                    >
                        {t("s031")}
                    </button>
                    )}
                </div>

                <SubmitPanel user={user} result={result} onSubmitted={() => (fromId ? undefined : void clearDraft())} />
            </div>
        </div>
    );
}

function useBlobUrl(bytes: Uint8Array | undefined, type: string): string | null {
    const url = useMemo(() => (bytes ? URL.createObjectURL(new Blob([bytes as BlobPart], { type })) : null), [bytes, type]);
    // 差し替えや離脱の時に解放する
    useEffect(() => () => (url ? URL.revokeObjectURL(url) : undefined), [url]);
    return url;
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
    return (
        <label className="flex flex-col gap-1">
            <span className="text-sm font-bold text-on-surface">{label}</span>
            {children}
            {hint && <span className="text-xs text-on-surface-subtle">{hint}</span>}
        </label>
    );
}

function Range({ label, value, min, max, step, onChange }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void }) {
    return (
        <label className="flex items-center gap-4 text-sm text-on-surface">
            <span className="w-28 shrink-0 font-bold">{label}</span>
            <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="flex-1 accent-primary" />
            <span className="w-10 text-right tabular-nums">{value}</span>
        </label>
    );
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
    const t = useTranslations("themeCreateForm");
    return (
        <div className="flex items-center gap-3">
            <span className="w-36 shrink-0 text-sm font-bold text-on-surface">{label}</span>
            <input
                type="color"
                aria-label={t("pickColor", { label })}
                value={HEX.test(value) ? value : "#808080"}
                onChange={(e) => onChange(e.target.value.toUpperCase())}
                className="h-9 w-12 shrink-0 cursor-pointer rounded border border-outline/50 bg-surface-container-lowest p-0.5"
            />
            <input className={input} value={value} placeholder={t("s032")} onChange={(e) => onChange(e.target.value)} />
        </div>
    );
}

function ImagePicker({
    inputRef,
    accept,
    url,
    info,
    size,
    onPick,
    onRemove,
}: {
    inputRef: React.RefObject<HTMLInputElement | null>;
    accept: string;
    url: string | null;
    info: { width: number; height: number } | null;
    size?: number;
    onPick: (f: File) => void;
    onRemove: () => void;
}) {
    const t = useTranslations("themeCreateForm");
    return (
        <div className="flex flex-wrap items-center gap-4">
            {url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={url} alt={t("s033")} className="h-20 w-20 rounded-lg border border-outline-variant bg-surface-container object-contain" />
            )}
            <div className="flex flex-col gap-2 items-start">
                {info && size !== undefined && (
                    <span className="text-xs text-on-surface-variant">
                        {info.width}×{info.height}、{formatBytes(size)}
                    </span>
                )}
                <div className="flex gap-3">
                    <button type="button" onClick={() => inputRef.current?.click()} className="rounded-full border border-outline/50 px-4 py-1.5 text-sm font-bold text-on-surface hover:border-primary">
                        {url ? t("s034") : t("s035")}
                    </button>
                    {url && (
                        <button type="button" onClick={onRemove} className="text-sm text-on-surface-subtle underline underline-offset-2 hover:text-on-surface">
                            {t("s036")}
                        </button>
                    )}
                </div>
            </div>
            <input
                ref={inputRef}
                type="file"
                accept={accept}
                className="sr-only"
                onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onPick(f);
                    e.target.value = "";
                }}
            />
        </div>
    );
}
