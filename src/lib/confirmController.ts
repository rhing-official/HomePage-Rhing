// ページ内の確認ポップアップの状態（window.confirm の置き換え）。画面とは切り離し、約束（Promise）の扱いだけを持つ。
// confirm() が、決定で true、取り消しで false を返す。開いている間に、もう一度 confirm() が呼ばれたら、前の確認は取り消し扱い（false）にする。

export type ConfirmRequest = {
    message: string;
    confirmLabel: string;
};

export type ConfirmState = (ConfirmRequest & { open: true }) | { open: false };

export function createConfirmController() {
    let state: ConfirmState = { open: false };
    let pending: ((ok: boolean) => void) | null = null;
    const listeners = new Set<() => void>();
    const emit = () => listeners.forEach((l) => l());

    function settle(ok: boolean) {
        const done = pending;
        pending = null;
        state = { open: false };
        emit();
        done?.(ok);
    }

    return {
        getState: (): ConfirmState => state,
        subscribe(listener: () => void): () => void {
            listeners.add(listener);
            return () => listeners.delete(listener);
        },
        confirm(request: ConfirmRequest): Promise<boolean> {
            if (pending) settle(false);
            return new Promise<boolean>((resolve) => {
                pending = resolve;
                state = { ...request, open: true };
                emit();
            });
        },
        accept: () => settle(true),
        cancel: () => settle(false),
    };
}

export type ConfirmController = ReturnType<typeof createConfirmController>;
