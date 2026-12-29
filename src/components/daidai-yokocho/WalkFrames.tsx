"use client";

import { useEffect, useRef, useState } from "react";
import { useMotionValueEvent, type MotionValue } from "framer-motion";

// 路地から入口まで歩く動画を、コマに分けた画像。スクロールに合わせて、1コマずつ canvas に描く。
// 縦長の画面は、中央の9:16だけを切り出した組を使う（通信量を抑え、解像度を保つ）
const SETS = {
    wide: { width: 1920, height: 1080, className: "absolute inset-0 h-full w-full" },
    tall: { width: 608, height: 1080, className: "absolute left-1/2 top-0 aspect-[608/1080] h-full -translate-x-1/2" },
} as const;

type SetName = keyof typeof SETS;

export default function WalkFrames({ frame, count }: { frame: MotionValue<number>; count: number }) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const imagesRef = useRef<HTMLImageElement[]>([]);
    const [set, setSet] = useState<SetName | null>(null);

    useEffect(() => {
        const query = window.matchMedia("(max-aspect-ratio: 608/1080)");
        const update = () => setSet(query.matches ? "tall" : "wide");
        update();
        query.addEventListener("change", update);
        return () => query.removeEventListener("change", update);
    }, []);

    // 今のコマがまだ読めていなければ、手前の読めたコマを描く。1枚も無ければ、下の最初の画像が見える
    const draw = (value: number) => {
        const context = canvasRef.current?.getContext("2d");
        if (!context) return;
        for (let i = Math.round(value); i >= 0; i--) {
            const image = imagesRef.current[i];
            if (image?.complete && image.naturalWidth > 0) {
                context.imageSmoothingQuality = "high";
                context.drawImage(image, 0, 0, context.canvas.width, context.canvas.height);
                return;
            }
        }
    };

    useEffect(() => {
        if (!set) return;
        imagesRef.current = Array.from({ length: count }, (_, i) => {
            const image = new window.Image();
            image.onload = () => draw(frame.get());
            image.src = `/yokocho-walk/dolly2/${set}/${String(i).padStart(2, "0")}.webp`;
            return image;
        });
        return () => {
            for (const image of imagesRef.current) image.onload = null;
        };
    }, [set, count, frame]);

    useMotionValueEvent(frame, "change", draw);

    if (!set) return null;
    const { width, height, className } = SETS[set];
    return <canvas key={set} ref={canvasRef} width={width} height={height} className={className} />;
}
