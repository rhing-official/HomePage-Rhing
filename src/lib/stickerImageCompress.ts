import { msg } from "@/i18n/libMessages";
import { STICKER_MAX_BYTES, STICKER_MAX_SIDE_PX } from "@/lib/stickerImageSpec";

// ぺったんの画像が規格より大きい時に、アップロードの前に、ブラウザの中で縮める。
// 形式は保つ（PNGの透過を保つ為）。動く画像（GIF・アニメーションのWebP・APNG）は、canvasに描くと
// 1コマの静止画になるので、縮めない。

/** 縮める前の画像に許す容量。これを超えるものは、読み込む前に断る（メモリを守る為） */
export const STICKER_MAX_INPUT_BYTES = 20 * 1024 * 1024;
/** 縮める時に、長辺をここより小さくしない */
export const STICKER_MIN_SIDE_PX = 128;

/** 長辺が max を超える時だけ、縦横比を保って縮めた大きさを返す。収まっていれば、そのまま */
export function fitSize(width: number, height: number, max: number): { width: number; height: number } {
    const side = Math.max(width, height);
    if (side <= max) return { width, height };
    const k = max / side;
    return { width: Math.max(1, Math.round(width * k)), height: Math.max(1, Math.round(height * k)) };
}

function ascii(bytes: Uint8Array, start: number, length: number): string {
    let s = "";
    for (let i = start; i < start + length && i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return s;
}

/** バイト列から、動く画像かを調べる。GIFは動くものとして扱う。WebPは`ANIM`、PNGは`acTL`の塊が目印 */
export function isAnimatedImage(bytes: Uint8Array, type: string): boolean {
    if (type === "image/gif") return true;
    if (type === "image/webp") {
        // 先頭の塊の並びに ANIM が有る。見つからなければ静止画。先頭の数百バイトに出る
        return ascii(bytes, 0, Math.min(bytes.length, 512)).includes("ANIM");
    }
    if (type === "image/png") {
        // acTL は、最初の IDAT より前に置かれる。IDAT が先に出たら、静止画
        const head = ascii(bytes, 0, Math.min(bytes.length, 4096));
        const actl = head.indexOf("acTL");
        const idat = head.indexOf("IDAT");
        return actl !== -1 && (idat === -1 || actl < idat);
    }
    return false;
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob | null> {
    return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/**
 * 静止画（PNG・WebP・JPEG）を、規格（長辺512px以下、2MB以下）に収まるように縮める。
 * 既に収まっていれば、同じファイルを返す。収まらなかったら null。
 * 読み込めない画像は、例外にする。
 */
export async function compressStickerImage(file: File, type: string): Promise<File | null> {
    let bitmap: ImageBitmap;
    try {
        bitmap = await createImageBitmap(file);
    } catch {
        throw new Error(msg("stickerImageSpecLib", "m004", "読み込めない画像です"));
    }
    try {
        const alreadyFits = Math.max(bitmap.width, bitmap.height) <= STICKER_MAX_SIDE_PX && file.size <= STICKER_MAX_BYTES;
        if (alreadyFits) return file;

        const lossy = type === "image/jpeg" || type === "image/webp";
        let target = STICKER_MAX_SIDE_PX;
        while (target >= STICKER_MIN_SIDE_PX) {
            const size = fitSize(bitmap.width, bitmap.height, target);
            const canvas = document.createElement("canvas");
            canvas.width = size.width;
            canvas.height = size.height;
            const ctx = canvas.getContext("2d");
            if (!ctx) return null;
            ctx.drawImage(bitmap, 0, 0, size.width, size.height);
            // JPEG・WebPは品質を下げて、PNGは品質が効かないので、辺を縮めて、収める
            const qualities = lossy ? [0.9, 0.8, 0.7, 0.6, 0.5] : [undefined];
            for (const q of qualities) {
                const blob = await toBlob(canvas, type, q);
                if (blob && blob.size <= STICKER_MAX_BYTES) {
                    return new File([blob], file.name, { type: blob.type || type });
                }
            }
            target = Math.floor(target * 0.85);
        }
        return null;
    } finally {
        bitmap.close();
    }
}
