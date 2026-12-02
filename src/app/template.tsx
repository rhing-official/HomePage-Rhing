// 画面遷移のたびに再マウントされるので、新しいページが滲んで現れる（.page-blur-in、globals.cssに定義している）。
// 背景の水玉は、2026-12-02に外した（コードと設計は、文書/アーカイブ/背景の水玉_コードと設計.md）。
export default function Template({ children }: { children: React.ReactNode }) {
    return <div className="page-blur-in">{children}</div>;
}
