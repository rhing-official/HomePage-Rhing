import { msg } from "@/i18n/libMessages";
import { STICKER_MAX_INPUT_BYTES, compressStickerImage, isAnimatedImage } from "@/lib/stickerImageCompress";
// ぺったん画像の規格。重い画像を防ぐため、アップロード前に画面で検査する。
export const STICKER_MAX_SIDE_PX = 512;
export const STICKER_MAX_BYTES = 2 * 1024 * 1024;
export const SVG_TYPE = "image/svg+xml";
export const STICKER_ALLOWED_TYPES = ["image/png", "image/webp", "image/jpeg", "image/gif", SVG_TYPE];

export interface ImageSpec {
    type: string;
    size: number;
    width: number;
    height: number;
}

// 規格に合っていれば null、合わなければ理由を返す
// SVGはベクターなので、長辺の制限は対象外
export function checkImageSpec({ type, size, width, height }: ImageSpec): string | null {
    if (!STICKER_ALLOWED_TYPES.includes(type)) return msg("stickerImageSpecLib", "m001", "PNG・WebP・JPEG・GIF・SVGのみ使えます");
    if (size > STICKER_MAX_BYTES) return msg("stickerImageSpecLib", "m002", "ファイルサイズは{v1}MB以下にしてください", { v1: STICKER_MAX_BYTES / 1024 / 1024 });
    if (type !== SVG_TYPE && Math.max(width, height) > STICKER_MAX_SIDE_PX) {
        return msg("stickerImageSpecLib", "m003", "長辺{STICKER_MAX_SIDE_PX}px以下にしてください（{width}×{height}px）", { STICKER_MAX_SIDE_PX, width, height });
    }
    return null;
}

function readSize(file: File): Promise<{ width: number; height: number }> {
    return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
            URL.revokeObjectURL(url);
            resolve({ width: img.naturalWidth, height: img.naturalHeight });
        };
        img.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new Error(msg("stickerImageSpecLib", "m004", "読み込めない画像です")));
        };
        img.src = url;
    });
}

// ブラウザによってはSVGのfile.typeが空になるため、拡張子で補う
export function stickerFileType(file: File): string {
    if (!file.type && /\.svg$/i.test(file.name)) return SVG_TYPE;
    return file.type;
}

// SVGから、スクリプトなど実行され得る要素・属性を取り除く。SVGでなければnull
export function sanitizeSvg(source: string): string | null {
    const doc = new DOMParser().parseFromString(source, "image/svg+xml");
    const root = doc.documentElement;
    if (doc.querySelector("parsererror") || root.localName !== "svg") return null;
    doc.querySelectorAll("script, foreignObject, iframe, object, embed").forEach((el) => el.remove());
    for (const el of Array.from(doc.querySelectorAll("*"))) {
        for (const attr of Array.from(el.attributes)) {
            const isHref = attr.localName === "href";
            const unsafeHref = isHref && !/^\s*#/.test(attr.value) && !/^\s*data:image\/(png|jpe?g|gif|webp)/i.test(attr.value);
            if (/^on/i.test(attr.name) || unsafeHref || /javascript:/i.test(attr.value)) el.removeAttribute(attr.name);
        }
    }
    return new XMLSerializer().serializeToString(doc);
}

// 検査に通ったファイルを、アップロードできる形にして返す（SVGはサニタイズ済みの内容に差し替える）。通らなければ理由を返す。
// 規格より大きい静止画は、断らずに、縮めてから検査する。動く画像（GIF・アニメーションのWebP・APNG）は、縮めると動かなくなるので、そのまま検査する
export async function prepareStickerImage(file: File): Promise<{ file: File } | { error: string }> {
    const type = stickerFileType(file);
    // 形式は、画像を読み込む前に判定できる。容量は、縮める前の画像に、別の上限を使う
    const early = checkImageSpec({ type, size: 0, width: 0, height: 0 });
    if (early) return { error: early };
    if (type === SVG_TYPE) {
        // SVGは縮めないので、容量も、規格のまま、ここで判定する
        const sized = checkImageSpec({ type, size: file.size, width: 0, height: 0 });
        if (sized) return { error: sized };
        const clean = sanitizeSvg(await file.text());
        if (!clean) return { error: msg("stickerImageSpecLib", "m004", "読み込めない画像です") };
        return { file: new File([clean], file.name, { type: SVG_TYPE }) };
    }
    if (file.size > STICKER_MAX_INPUT_BYTES) {
        return { error: msg("stickerImageSpecLib", "m006", "ファイルサイズは{v1}MB以下にしてください", { v1: STICKER_MAX_INPUT_BYTES / 1024 / 1024 }) };
    }
    const head = new Uint8Array(await file.slice(0, 4096).arrayBuffer());
    if (isAnimatedImage(head, type)) {
        const error = await validateStickerImage(file);
        if (error && file.size > STICKER_MAX_BYTES) {
            return { error: msg("stickerImageSpecLib", "m005", "動く画像は縮められません。{v1}MB以下で、長辺{v2}px以下のものを選んでください", { v1: STICKER_MAX_BYTES / 1024 / 1024, v2: STICKER_MAX_SIDE_PX }) };
        }
        return error ? { error } : { file };
    }
    try {
        const compressed = await compressStickerImage(file, type);
        if (!compressed) {
            return { error: msg("stickerImageSpecLib", "m002", "ファイルサイズは{v1}MB以下にしてください", { v1: STICKER_MAX_BYTES / 1024 / 1024 }) };
        }
        const error = await validateStickerImage(compressed);
        return error ? { error } : { file: compressed };
    } catch (e) {
        return { error: e instanceof Error ? e.message : msg("stickerImageSpecLib", "m004", "読み込めない画像です") };
    }
}

export async function validateStickerImage(file: File): Promise<string | null> {
    const type = stickerFileType(file);
    const early = checkImageSpec({ type, size: file.size, width: 0, height: 0 });
    if (early) return early;
    if (type === SVG_TYPE) return null;
    try {
        const { width, height } = await readSize(file);
        return checkImageSpec({ type, size: file.size, width, height });
    } catch {
        return msg("stickerImageSpecLib", "m004", "読み込めない画像です");
    }
}
