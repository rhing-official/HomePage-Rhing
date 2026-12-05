"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { AnimatePresence } from "framer-motion";
import { Maximize2 } from "lucide-react";
import { getPackCover, type Sticker } from "@/lib/stickerPacks";
import ImageViewer from "@/components/ImageViewer";
import LoadingImage from "@/components/LoadingImage";

// 商品画像のギャラリー。大きな画像1枚と、切り替え用のサムネイル
export default function PackGallery({
    stickers,
    coverStickerId = null,
    packName,
}: {
    stickers: Sticker[];
    coverStickerId?: string | null;
    packName: string;
}) {
    const t = useTranslations("packGallery");
    const [index, setIndex] = useState(0);
    const [viewerOpen, setViewerOpen] = useState(false);
    // ぺったんの代表を最初に表示する（保存されている並びは変えない）
    const cover = getPackCover({ stickers, coverStickerId });
    const items = [...(cover ? [cover] : []), ...stickers.filter((s) => s !== cover)].filter((s) => s.imageUrl);
    if (items.length === 0) {
        return (
            <div className="aspect-square w-full rounded-m3-lg bg-surface-container-lowest border border-outline-variant flex items-center justify-center text-outline text-sm">
                No Image
            </div>
        );
    }
    const current = items[Math.min(index, items.length - 1)];

    return (
        <div className="flex flex-col gap-4">
            <button
                type="button"
                onClick={() => setViewerOpen(true)}
                aria-label={t("s001")}
                className="relative aspect-square w-full rounded-m3-lg bg-surface-container-lowest border border-outline-variant shadow-elevation-1 flex items-center justify-center overflow-hidden cursor-zoom-in"
            >
                {/* keyで、画像が切り替わるたびに、読み込み前のパルスからやり直す */}
                <LoadingImage key={current.imageUrl} src={current.imageUrl} alt={current.name || packName} className="w-full h-full object-contain p-6" />
                <span className="absolute bottom-3 right-3 p-2 rounded-full bg-surface-container-lowest/80 shadow-elevation-1 text-on-surface-subtle" aria-hidden>
                    <Maximize2 className="w-4 h-4" />
                </span>
            </button>
            {items.length > 1 && (
                <ul className="grid grid-cols-5 sm:grid-cols-6 gap-2" aria-label={t("s002")}>
                    {items.map((sticker, i) => (
                        <li key={sticker.stickerId || i}>
                            <button
                                type="button"
                                onClick={() => setIndex(i)}
                                aria-label={t("show", { name: sticker.name || t("nth", { n: i + 1 }) })}
                                aria-current={i === index}
                                className={`relative aspect-square w-full rounded-m3-md bg-surface-container-lowest overflow-hidden border-2 transition ${
                                    i === index ? "border-primary" : "border-outline-variant hover:border-outline"
                                }`}
                            >
                                <LoadingImage src={sticker.imageUrl} alt="" className="w-full h-full object-contain p-1" />
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            <AnimatePresence>
                {viewerOpen && (
                    <ImageViewer
                        images={items.map((i) => ({ url: i.imageUrl, name: i.name || packName }))}
                        index={Math.min(index, items.length - 1)}
                        onIndexChange={setIndex}
                        onClose={() => setViewerOpen(false)}
                    />
                )}
            </AnimatePresence>
        </div>
    );
}
