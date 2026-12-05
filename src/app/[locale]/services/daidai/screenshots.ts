// DaiDaiページのスクリーンショット。alt は、辞書（screenshotAlt）のキー。ページの並び順のまま、拡大表示の1つの組になる（ScreenshotViewer）。
export const screenshots = {
    home: { src: "/screenshots/daidai/home-desktop.webp", alt: "home" },
    suggest: { src: "/screenshots/daidai/suggest-desktop.webp", alt: "suggest" },
    call: { src: "/screenshots/daidai/call-desktop.webp", alt: "call" },
    style: { src: "/screenshots/daidai/style-desktop.webp", alt: "style" },
    mobileTalks: { src: "/screenshots/daidai/mobile-talks.webp", alt: "mobileTalks" },
    mobileChat: { src: "/screenshots/daidai/mobile-chat.webp", alt: "mobileChat" },
    mobileKura: { src: "/screenshots/daidai/mobile-kura.webp", alt: "mobileKura" },
    mobileEnmusubi: { src: "/screenshots/daidai/mobile-enmusubi.webp", alt: "mobileEnmusubi" },
    login: { src: "/screenshots/daidai/login.webp", alt: "login" },
} as const;

// name は、辞書（screenshotAlt）のキー。ScreenshotViewerProvider が、表示の言語の文言にする
export const screenshotList = Object.values(screenshots).map((s) => ({ url: s.src, name: s.alt }));
