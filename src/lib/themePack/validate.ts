import { checkContrast, describeContrast, MIN_CONTRAST_RATIO, type ContrastReport } from "./contrast";
import { imageTypeForExtension, readImageInfo } from "./imageSize";
import { parseThemePack, THEME_PACK_LIMITS, type ParsedThemePack } from "./spec";
import { formatBytes, readThemePackZip } from "./zip";
import { msg } from "@/i18n/libMessages";

// 意匠のzipを、投稿の前に検査する（ブラウザの中で完結する。ファイルは外へ送らない）。
// errorsが1つでもあれば、投稿できない。warningsは、投稿はできるが、直した方がよい点。

export type ValidationResult = {
    ok: boolean;
    errors: string[];
    warnings: string[];
    /** 確認できた項目（投稿者を安心させるための一覧） */
    passed: string[];
    pack?: ParsedThemePack;
    contrast?: ContrastReport;
    /** 背景画像の情報（あれば） */
    background?: { file: string; width: number; height: number; bytes: number };
    /** メニューチップの画像の情報（あれば） */
    menuChip?: { file: string; width: number; height: number; bytes: number };
    /** 展開したファイル（送信の時に、そのまま保存先へ置く）。キーは、フォルダを除いたファイル名 */
    files?: Map<string, Uint8Array>;
};

const PACK_FILE = "pack.json";

/** 実行できる形式・スクリプトとして扱われる拡張子。画像でもpack.jsonでもないファイルのうち、理由を分かりやすく伝えるために分ける */
const EXECUTABLE_EXTENSIONS = new Set([
    "exe", "bat", "cmd", "com", "msi", "scr", "lnk", "ps1", "vbs", "sh", "bash", "zsh",
    "js", "mjs", "cjs", "ts", "py", "rb", "pl", "php", "jar", "dll", "so", "dylib", "app", "apk", "html", "htm", "svg",
]);

function extensionOf(name: string): string {
    const i = name.lastIndexOf(".");
    return i < 0 ? "" : name.slice(i + 1).toLowerCase();
}

export function validateThemePackZip(data: Uint8Array): ValidationResult {
    const result: ValidationResult = { ok: false, errors: [], warnings: [], passed: [] };
    const L = THEME_PACK_LIMITS;

    const unzip = readThemePackZip(data);
    result.errors.push(...unzip.errors);
    if (unzip.errors.length > 0 && unzip.files.size === 0) return finish(result);
    if (unzip.ignored.length > 0) result.warnings.push(msg("themePackValidate", "m001", "macOSが付けた不要なファイル（__MACOSXや.DS_Store）は、無視しました。"));

    result.files = unzip.files;

    // pack.json
    const packBytes = unzip.files.get(PACK_FILE);
    if (!packBytes) {
        result.errors.push(msg("themePackValidate", "m002", "pack.jsonがありません。zipの直下、またはidと同じ名前のディレクトリの直下に置いてください。"));
        return finish(result);
    }
    if (packBytes.length > L.packJsonMaxBytes) {
        result.errors.push(msg("themePackValidate", "m003", "pack.jsonが大きすぎます。{v1}以下にしてください。", { v1: formatBytes(L.packJsonMaxBytes) }));
        return finish(result);
    }
    let source: string;
    try {
        source = new TextDecoder("utf-8", { fatal: true }).decode(packBytes);
    } catch {
        result.errors.push(msg("themePackValidate", "m004", "pack.jsonが、UTF-8の文字列として読めません。"));
        return finish(result);
    }
    const parsed = parseThemePack(source);
    if (!parsed.ok) {
        result.errors.push(parsed.error);
        return finish(result);
    }
    const { pack } = parsed;
    result.pack = pack;
    result.warnings.push(...parsed.warnings);
    result.passed.push(msg("themePackValidate", "m005", "pack.jsonを読めました"));
    if (parsed.warnings.length === 0) result.passed.push(msg("themePackValidate", "m006", "数値と色の形式に問題はありません"));

    // ディレクトリ名とidの一致
    if (unzip.rootFolder !== null) {
        if (unzip.rootFolder !== pack.id) {
            result.errors.push(msg("themePackValidate", "m007", "ディレクトリの名前「{v1}」と、pack.jsonのid「{v2}」が一致しません。", { v1: unzip.rootFolder, v2: pack.id }));
        } else {
            result.passed.push(msg("themePackValidate", "m008", "ディレクトリの名前とidが一致しています"));
        }
    }

    // ファイルの種類
    const imageNames: string[] = [];
    for (const [name, bytes] of unzip.files) {
        if (name === PACK_FILE) continue;
        if (name.startsWith(".")) {
            result.errors.push(msg("themePackValidate", "m009", "「{name}」は隠しファイルです。使えません。", { name }));
            continue;
        }
        const ext = extensionOf(name);
        if (EXECUTABLE_EXTENSIONS.has(ext)) {
            result.errors.push(msg("themePackValidate", "m010", "「{name}」は、実行できる形式かスクリプトです。意匠には、コードを含められません。", { name }));
            continue;
        }
        const expected = imageTypeForExtension(ext);
        if (!expected) {
            result.errors.push(msg("themePackValidate", "m011", "「{name}」は、使えないファイルです。pack.jsonと、png・webp・jpegの画像だけにしてください。", { name }));
            continue;
        }
        imageNames.push(name);
        if (bytes.length > L.imageMaxBytes) {
            result.errors.push(msg("themePackValidate", "m012", "「{name}」の容量が大きすぎます。1枚あたり{v2}以下にしてください。", { name, v2: formatBytes(L.imageMaxBytes) }));
        }
        const info = readImageInfo(bytes);
        if (!info) {
            result.errors.push(msg("themePackValidate", "m013", "「{name}」は、画像として読めません。壊れているか、拡張子と中身の形式が違います。", { name }));
            continue;
        }
        if (info.type !== expected) {
            result.errors.push(msg("themePackValidate", "m014", "「{name}」の拡張子と、画像の中身の形式が一致しません。", { name }));
        }
        if (info.width > L.imageMaxSide || info.height > L.imageMaxSide) {
            result.errors.push(msg("themePackValidate", "m015", "「{name}」の大きさが{v2}×{v3}です。各辺{v4}px以下にしてください。", { name, v2: info.width, v3: info.height, v4: L.imageMaxSide }));
        }
        if (pack.backgroundImage === name) {
            result.background = { file: name, width: info.width, height: info.height, bytes: bytes.length };
        }
        if (pack.menuChipImage === name) {
            result.menuChip = { file: name, width: info.width, height: info.height, bytes: bytes.length };
            if (info.type !== "png") result.errors.push(msg("themePackValidate", "m016", "メニューチップの画像「{name}」は、pngにしてください。", { name }));
            if (info.width > L.menuChipMaxSide || info.height > L.menuChipMaxSide) {
                result.errors.push(msg("themePackValidate", "m017", "メニューチップの画像の大きさが{v1}×{v2}です。各辺{v3}px以下にしてください。", { v1: info.width, v2: info.height, v3: L.menuChipMaxSide }));
            }
            if (bytes.length > L.menuChipMaxBytes) {
                result.errors.push(msg("themePackValidate", "m018", "メニューチップの画像の容量が大きすぎます。{v1}以下にしてください。", { v1: formatBytes(L.menuChipMaxBytes) }));
            }
        }
    }

    // 背景画像の指定
    if (pack.backgroundImage) {
        if (!unzip.files.has(pack.backgroundImage)) {
            result.errors.push(msg("themePackValidate", "m019", "背景画像「{v1}」が、zipの中にありません。", { v1: pack.backgroundImage }));
        } else if (!imageNames.includes(pack.backgroundImage)) {
            result.errors.push(msg("themePackValidate", "m020", "背景画像「{v1}」は、png・webp・jpegの画像ではありません。", { v1: pack.backgroundImage }));
        } else if (result.background) {
            result.passed.push(msg("themePackValidate", "m021", "背景画像の形式・大きさ・容量に問題はありません（{v1}×{v2}、{v3}）", { v1: result.background.width, v2: result.background.height, v3: formatBytes(result.background.bytes) }));
        }
    }
    // メニューチップの指定
    if (pack.menuChipImage) {
        if (pack.menuChipImage === pack.backgroundImage) {
            result.errors.push(msg("themePackValidate", "m022", "背景画像とメニューチップの画像に、同じファイルは指定できません。"));
        } else if (!unzip.files.has(pack.menuChipImage)) {
            result.errors.push(msg("themePackValidate", "m023", "メニューチップの画像「{v1}」が、zipの中にありません。", { v1: pack.menuChipImage }));
        } else if (!imageNames.includes(pack.menuChipImage)) {
            result.errors.push(msg("themePackValidate", "m024", "メニューチップの画像「{v1}」は、画像ではありません。", { v1: pack.menuChipImage }));
        } else if (result.menuChip && result.errors.length === 0) {
            result.passed.push(msg("themePackValidate", "m025", "メニューチップの画像の形式・大きさ・容量に問題はありません（{v1}×{v2}、{v3}）", { v1: result.menuChip.width, v2: result.menuChip.height, v3: formatBytes(result.menuChip.bytes) }));
        }
    }
    const unused = imageNames.filter((n) => n !== pack.backgroundImage && n !== pack.menuChipImage);
    if (unused.length > 0) {
        result.warnings.push(msg("themePackValidate", "m026", "pack.jsonで使われていない画像があります。{v1}は、今のアプリでは表示されません。", { v1: unused.map((n) => `「${n}」`).join("") }));
    }

    // コントラスト
    const contrast = checkContrast(pack);
    result.contrast = contrast;
    for (const c of contrast.checks) {
        if (c.pass) continue;
        result.errors.push(msg("themePackValidate", "m027", "{v1}。読みやすさの基準は{MIN_CONTRAST_RATIO}以上です。文字の色と背景の色を、離してください。", { v1: describeContrast(c), MIN_CONTRAST_RATIO }));
    }
    const passedChecks = contrast.checks.filter((c) => c.pass);
    if (passedChecks.length > 0 && passedChecks.length === contrast.checks.length) {
        result.passed.push(msg("themePackValidate", "m028", "文字の読みやすさ（コントラスト比{MIN_CONTRAST_RATIO}以上）を、{v2}組で確認しました", { MIN_CONTRAST_RATIO, v2: passedChecks.length }));
    }
    if (contrast.skipped.length > 0) {
        result.warnings.push(msg("themePackValidate", "m029", "片方の色が書かれていない組は、コントラストを確認できていません。書かれていない色は、アプリが標準の色から決めます。"));
    }

    return finish(result);
}

function finish(result: ValidationResult): ValidationResult {
    result.ok = result.errors.length === 0;
    return result;
}
