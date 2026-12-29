// 「店内を歩く」ページ（daidai-yokocho/walk）の、スクロールの進み具合（0から1）と、各場面の見え方の対応。
// 場面の画像は、下から順に重ねる。次の場面は、下の場面を残したまま、上へ重ねて現す（背景が透けないように）

export type Track = readonly [input: readonly number[], output: readonly number[]];

export interface Scene {
    id: "dolly" | "noren" | "interior" | "shelf";
    // 読み込み前に出す静止画（public/yokocho-walk/）
    image: string;
    opacity: Track;
    scale: Track;
    // 拡大の中心。画像の中の位置（画像は16:9の舞台に載せるので、画面の縦横比に依らない）
    origin: string;
    // 端をぼかして、下の場面へ馴染ませる（画面より小さく重ねる場面だけ）
    feather?: boolean;
}

// 路地から入口まで歩く動画の、コマ数と、進み具合に対するコマの番号
export const DOLLY_FRAME_COUNT = 61;
export const DOLLY_FRAMES: Track = [[0, 0.28], [0, DOLLY_FRAME_COUNT - 1]];

export const SCENES: readonly Scene[] = [
    // 歩き終えた後は、戸口の暖簾へ寄る。動画のコマは引き伸ばすと粗いので、途中から、寄りの暖簾の画像を戸口へ重ねる。
    // 寄りの画像は、拡大の中心が同じで、倍率が動画の1/2.17なら、暖簾の紋の大きさと位置が揃う
    { id: "dolly", image: "dolly2/start", opacity: [[0, 1], [1, 1]], scale: [[0.28, 0.43], [1, 2.17]], origin: "51% 23%" },
    { id: "noren", image: "noren", opacity: [[0.31, 0.36], [0, 1]], scale: [[0.28, 0.43, 0.52], [1 / 2.17, 1, 1.35]], origin: "51% 23%", feather: true },
    // 店内の棚は、1.4倍で、次の棚の画像とほぼ同じ大きさ・位置になる
    { id: "interior", image: "interior", opacity: [[0.49, 0.56], [0, 1]], scale: [[0.56, 0.68], [1, 1.4]], origin: "50% 22.5%" },
    { id: "shelf", image: "shelf", opacity: [[0.65, 0.72], [0, 1]], scale: [[0.65, 0.8], [1, 1.25]], origin: "50% 54%" },
];

// 棚を暗くぼかす幕と、商品の見出し
export const SHADE: Track = [[0.74, 0.8], [0, 1]];

// 商品は、左上から順に浮かべる。index番目の商品が、浮かび始めて、浮かび切る進み具合
export function productRange(index: number): [number, number] {
    const start = 0.77 + index * 0.025;
    return [start, start + 0.08];
}

export const MAX_WALK_PRODUCTS = 6;
