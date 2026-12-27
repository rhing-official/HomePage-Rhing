// 背景の粒子の、ライトとダークの違いは、不透明度だけ（色は同じ）。ライトは、白い背景で見えるよう、ダークより上げている。
// 切り替えの時は、粒子を作り直さず（作り直すと、配置がランダムに変わる）、今の粒子の不透明度だけを差し替える。
// 一瞬で差し替えると、背景が切り替わる前に線の色が変わって見える為、背景の帯の演出と同じ長さで、徐々に変える。

type Opacity = { dot: number; link: number; grab: number };

/** globals.css の theme-line-progress と同じ長さ */
export const THEME_FADE_MS = 1200;

export function particleOpacity(dark: boolean): Opacity {
    return dark ? { dot: 0.55, link: 0.28, grab: 0.6 } : { dot: 0.75, link: 0.6, grab: 0.85 };
}

// tsParticles のコンテナのうち、書き換える所だけの形。型の定義には、プラグインの項目（links など）が出てこない為、ここに書く
type OptionsLike = {
    particles?: { opacity?: { value?: unknown }; links?: { opacity?: number } };
    interactivity?: { modes?: { grab?: { links?: { opacity?: number } } } };
};
type ParticleLike = { opacity?: { value: number }; options: { links?: { opacity?: number } } };
export type ParticleContainerLike = {
    options?: unknown;
    actualOptions?: unknown;
    sourceOptions?: unknown;
    particles: { filter: (condition: () => boolean) => unknown[] };
};

function applyOpacity(container: ParticleContainerLike, { dot, link, grab }: Opacity): void {
    // 画面の大きさの変化などで、粒子が足されたり、作り直されたりしても、新しい濃さになるように、設定の側も書き換える
    for (const options of [container.sourceOptions, container.options, container.actualOptions] as (OptionsLike | undefined)[]) {
        if (options?.particles?.opacity) options.particles.opacity.value = dot;
        if (options?.particles?.links) options.particles.links.opacity = link;
        const grabLinks = options?.interactivity?.modes?.grab?.links;
        if (grabLinks) grabLinks.opacity = grab;
    }
    // 今ある粒子は、それぞれが値を持っている
    for (const particle of container.particles.filter(() => true) as ParticleLike[]) {
        if (particle.opacity) particle.opacity.value = dot;
        if (particle.options.links) particle.options.links.opacity = link;
    }
}

// 今の濃さと、進行中の変化。切り替えの途中で、もう一度切り替えた場合は、途中の濃さから続ける
const fades = new WeakMap<ParticleContainerLike, { current: Opacity; frame: number }>();

/** `dark` でない側の濃さから、`dark` の側の濃さへ、徐々に変える */
export function setParticleTheme(container: ParticleContainerLike, dark: boolean): void {
    const running = fades.get(container);
    if (running) cancelAnimationFrame(running.frame);
    const from = running?.current ?? particleOpacity(!dark);
    const to = particleOpacity(dark);
    const fade = { current: from, frame: 0 };
    fades.set(container, fade);
    let start: number | undefined;
    const step = (now: number) => {
        start ??= now;
        const t = Math.min(1, (now - start) / THEME_FADE_MS);
        const eased = t * t * (3 - 2 * t);
        const mix = (k: keyof Opacity) => from[k] + (to[k] - from[k]) * eased;
        fade.current = t === 1 ? to : { dot: mix("dot"), link: mix("link"), grab: mix("grab") };
        applyOpacity(container, fade.current);
        if (t < 1) fade.frame = requestAnimationFrame(step);
        else fades.delete(container);
    };
    fade.frame = requestAnimationFrame(step);
}
