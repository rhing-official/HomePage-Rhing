"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { AlertTriangle, CheckCircle2, FileArchive, Palette, XCircle } from "lucide-react";
import { auth, onAuthStateChanged, type User } from "@/lib/firebaseAuth";
import { validateThemePackZip, type ValidationResult } from "@/lib/themePack/validate";
import { COLOR_KEYS, COLOR_LABELS, THEME_PACK_LIMITS } from "@/lib/themePack/spec";
import { describeContrast, MIN_CONTRAST_RATIO } from "@/lib/themePack/contrast";
import { formatBytes } from "@/lib/themePack/zip";
import SubmitPanel from "./SubmitPanel";

const PAGE_PATH = "/daidai-yokocho/creator/themes/new";

type Checked = { fileName: string; fileSize: number; result: ValidationResult };

export default function ThemePackSubmitForm() {
    const router = useRouter();
    const [user, setUser] = useState<User | null>(null);
    const [ready, setReady] = useState(false);
    const [checking, setChecking] = useState(false);
    const [checked, setChecked] = useState<Checked | null>(null);
    const [dragging, setDragging] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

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
    }, [ready, user, router]);

    // 選んだzipを、その場で検査する。ファイルは、ブラウザの外へ送らない
    const check = useCallback(async (file: File) => {
        setChecking(true);
        setChecked(null);
        try {
            let result: ValidationResult;
            if (file.size > THEME_PACK_LIMITS.totalMaxBytes) {
                result = {
                    ok: false,
                    errors: [`zipの容量が大きすぎます。${formatBytes(THEME_PACK_LIMITS.totalMaxBytes)}以下にしてください。`],
                    warnings: [],
                    passed: [],
                };
            } else {
                result = validateThemePackZip(new Uint8Array(await file.arrayBuffer()));
            }
            setChecked({ fileName: file.name, fileSize: file.size, result });
        } catch {
            setChecked({
                fileName: file.name,
                fileSize: file.size,
                result: { ok: false, errors: ["検査中に、問題が起きました。ファイルを選び直してください。"], warnings: [], passed: [] },
            });
        } finally {
            setChecking(false);
        }
    }, []);

    if (!ready || !user) return null;

    const result = checked?.result;
    return (
        <div className="w-full pb-24">
            <div className="container mx-auto px-6 pb-16 max-w-3xl">
                <div className="mb-10">
                    <h1 className="flex flex-wrap items-center gap-x-3 gap-y-2 text-3xl font-bold tracking-widest text-on-surface">
                        <Palette className="w-7 h-7 shrink-0" aria-hidden />
                        意匠を投稿する
                    </h1>
                    <p className="mt-3 text-sm text-on-surface-subtle leading-relaxed">
                        意匠のzipを選ぶと、ブラウザの中で、決まりに合っているかを確認します。選んだファイルは、ここでは送られません。
                    </p>
                </div>

                {/* ファイルの選択 */}
                <label
                    htmlFor="theme-pack-file"
                    onDragOver={(e) => {
                        e.preventDefault();
                        setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(e) => {
                        e.preventDefault();
                        setDragging(false);
                        const f = e.dataTransfer.files?.[0];
                        if (f) void check(f);
                    }}
                    className={`flex flex-col items-start gap-3 rounded-m3-lg border-2 border-dashed p-8 cursor-pointer transition-colors ${
                        dragging ? "border-primary bg-primary-container/40" : "border-outline/50 bg-surface-container-lowest hover:border-primary/60"
                    }`}
                >
                    <span className="flex items-center gap-3 text-on-surface font-bold">
                        <FileArchive className="w-6 h-6 text-primary" aria-hidden />
                        zipを選ぶ、またはここへドロップ
                    </span>
                    <span className="text-sm text-on-surface-subtle leading-relaxed">
                        pack.jsonと画像を、zipの直下か、idと同じ名前のディレクトリの中に置いてください。画像は、png・webp・jpegで、1枚{formatBytes(THEME_PACK_LIMITS.imageMaxBytes)}以下、各辺{THEME_PACK_LIMITS.imageMaxSide}px以下です。zip全体は{formatBytes(THEME_PACK_LIMITS.totalMaxBytes)}以下にしてください。
                    </span>
                    <input
                        id="theme-pack-file"
                        ref={inputRef}
                        type="file"
                        accept=".zip,application/zip,application/x-zip-compressed"
                        className="sr-only"
                        onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) void check(f);
                            e.target.value = "";
                        }}
                    />
                </label>

                {checking && <p className="mt-6 text-sm text-on-surface-subtle">確認しています。</p>}

                {checked && result && (
                    <section className="mt-8 flex flex-col gap-6" aria-live="polite">
                        <div
                            className={`rounded-m3-lg border p-6 ${result.ok ? "border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-950/40" : "border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40"}`}
                        >
                            <p className="flex items-center gap-3 font-bold text-on-surface">
                                {result.ok ? (
                                    <CheckCircle2 className="w-6 h-6 text-green-600 dark:text-green-400 shrink-0" aria-hidden />
                                ) : (
                                    <XCircle className="w-6 h-6 text-red-600 dark:text-red-400 shrink-0" aria-hidden />
                                )}
                                {result.ok ? "確認に通りました" : "直す所があります"}
                            </p>
                            <p className="mt-2 text-sm text-on-surface-variant break-all">
                                {checked.fileName}（{formatBytes(checked.fileSize)}）
                            </p>
                        </div>

                        {result.errors.length > 0 && (
                            <ResultList title="直してください" tone="error" items={result.errors} />
                        )}
                        {result.warnings.length > 0 && (
                            <ResultList title="確認してください" tone="warning" items={result.warnings} />
                        )}
                        {result.passed.length > 0 && <ResultList title="確認できた項目" tone="ok" items={result.passed} />}

                        {result.pack && <ColorPreview result={result} />}
                    </section>
                )}

                <SubmitPanel user={user} result={result} />
            </div>
        </div>
    );
}

export function ResultList({ title, tone, items }: { title: string; tone: "error" | "warning" | "ok"; items: string[] }) {
    const Icon = tone === "error" ? XCircle : tone === "warning" ? AlertTriangle : CheckCircle2;
    const color = tone === "error" ? "text-red-600 dark:text-red-400" : tone === "warning" ? "text-amber-600 dark:text-amber-400" : "text-green-600 dark:text-green-400";
    return (
        <div className="rounded-m3-lg bg-surface-container-lowest border border-outline-variant shadow-sm p-6">
            <h2 className="font-bold text-on-surface mb-3">{title}</h2>
            <ul className="flex flex-col gap-3">
                {items.map((t, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm text-on-surface-variant leading-relaxed">
                        <Icon className={`w-4 h-4 mt-1 shrink-0 ${color}`} aria-hidden />
                        <span>{t}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

// 指定された色の見本と、文字の読みやすさ（コントラスト比）
function ColorPreview({ result }: { result: ValidationResult }) {
    const pack = result.pack!;
    const scopes: ("light" | "dark")[] = pack.brightness === "both" ? ["light", "dark"] : [pack.brightness];
    return (
        <div className="rounded-m3-lg bg-surface-container-lowest border border-outline-variant shadow-sm p-6">
            <h2 className="font-bold text-on-surface mb-1">{pack.name}</h2>
            <p className="text-xs text-on-surface-subtle mb-4">
                id: {pack.id}　対応する外観: {pack.brightness === "both" ? "明るい・暗いの両方" : pack.brightness === "light" ? "明るいだけ" : "暗いだけ"}
            </p>
            {scopes.map((scope) => {
                const colors = pack.colors[scope];
                const specified = COLOR_KEYS.filter((k) => colors[k]);
                const checks = result.contrast?.checks.filter((c) => c.scope === scope) ?? [];
                return (
                    <div key={scope} className="mb-5 last:mb-0">
                        <h3 className="text-sm font-bold text-on-surface mb-2">{scope === "light" ? "明るい外観" : "暗い外観"}</h3>
                        {specified.length === 0 ? (
                            <p className="text-sm text-on-surface-subtle">色は書かれていません。アプリの標準の色になります。</p>
                        ) : (
                            <ul className="flex flex-wrap gap-3 mb-3">
                                {specified.map((k) => (
                                    <li key={k} className="flex items-center gap-2 text-xs text-on-surface-variant">
                                        <span className="w-6 h-6 rounded-full border border-outline/50 shrink-0" style={{ backgroundColor: colors[k] }} aria-hidden />
                                        {COLOR_LABELS[k]} {colors[k]}
                                    </li>
                                ))}
                            </ul>
                        )}
                        {checks.length > 0 && (
                            <ul className="flex flex-col gap-2">
                                {checks.map((c) => (
                                    <li key={`${c.fg}-${c.bg}`} className="flex items-center gap-3 text-sm">
                                        <span
                                            className="rounded-md border border-outline/50 px-3 py-1 text-xs font-bold"
                                            style={{ color: c.fgHex, backgroundColor: c.bgHex }}
                                        >
                                            Aa あ
                                        </span>
                                        <span className={c.pass ? "text-on-surface-variant" : "text-red-600 dark:text-red-400"}>
                                            {describeContrast(c)}。{c.pass ? "" : `基準は${MIN_CONTRAST_RATIO}以上です。`}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                );
            })}
        </div>
    );
}
