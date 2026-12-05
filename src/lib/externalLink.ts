// note への遷移だけ、別タブで開く。それ以外のリンクは、同じタブで開く
export function isNoteUrl(href: string): boolean {
    try {
        const host = new URL(href).hostname.toLowerCase();
        return host === "note.com" || host.endsWith(".note.com");
    } catch {
        return false;
    }
}

export function linkTarget(href: string): { target?: "_blank"; rel?: string } {
    return isNoteUrl(href) ? { target: "_blank", rel: "noopener noreferrer" } : {};
}
