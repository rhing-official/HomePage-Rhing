// トップのカルーセル（ui/Carousel.tsx）が、送るか、静止するかの判定。幅は px で、slideWidth はカードの間隔を含む。
// 送るのは、2枚以上あり、並びが画面の横を埋める時だけ。
// copies は、並びを何組描くか。embla のループは、どの1枚を除いても画面を覆える枚数が要るので、足りない分は、同じ並びを足す
export function carouselLayout(viewport: number, slideWidth: number, count: number): { moving: boolean; copies: number } {
    const total = slideWidth * count;
    // 端数の誤差で、ちょうど埋まる並びを、静止と見なさないよう、0.5px の余裕を持たせる
    if (count < 2 || viewport <= 0 || slideWidth <= 0 || total < viewport - 0.5) return { moving: false, copies: 1 };
    return { moving: true, copies: Math.max(1, Math.ceil((viewport + slideWidth) / total)) };
}
