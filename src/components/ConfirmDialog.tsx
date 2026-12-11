"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import ModalPortal from "@/components/ModalPortal";
import Button from "@/components/ui/Button";
import { createConfirmController, type ConfirmController, type ConfirmRequest } from "@/lib/confirmController";

// ブラウザ標準の確認画面（window.confirm）の代わりに、ページの中に出す確認のポップアップ。
// 使い方: `const { confirm, dialog } = useConfirm();` として、`if (!(await confirm({ message, confirmLabel }))) return;`。
// `dialog` は、ページの JSX の末尾に置く。見た目は DeletionRequestDialog に揃え、決定はアクセントそのままの塗り。
// Esc と、背景のクリックで、取り消す。開いたら、誤って決定しないよう、取り消しのボタンへフォーカスを置く。

function ConfirmDialog({ controller }: { controller: ConfirmController }) {
    const t = useTranslations("confirmDialog");
    const state = useSyncExternalStore(controller.subscribe, controller.getState, controller.getState);
    const cancelRef = useRef<HTMLButtonElement>(null);
    const open = state.open;

    useEffect(() => {
        if (!open) return;
        cancelRef.current?.focus();
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") controller.cancel();
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [open, controller]);

    if (!state.open) return null;
    return (
        <ModalPortal>
            <div
                className="fixed inset-0 z-[100] flex items-center justify-center bg-black/20 p-4"
                role="dialog"
                aria-modal="true"
                aria-label={t("title")}
                onClick={(e) => {
                    if (e.target === e.currentTarget) controller.cancel();
                }}
            >
                <div className="flex w-full max-w-md flex-col gap-5 rounded-m3-xl bg-surface-container-lowest p-6 shadow-elevation-3">
                    <p className="text-base leading-relaxed text-on-surface">{state.message}</p>
                    <div className="flex justify-end gap-3">
                        <button
                            ref={cancelRef}
                            type="button"
                            onClick={controller.cancel}
                            className="rounded-full px-5 py-2 text-sm font-bold text-on-surface-variant transition-colors hover:bg-surface-container-high focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                        >
                            {t("cancel")}
                        </button>
                        <Button variant="filled" onClick={controller.accept}>
                            {state.confirmLabel}
                        </Button>
                    </div>
                </div>
            </div>
        </ModalPortal>
    );
}

export function useConfirm() {
    const [controller] = useState(createConfirmController);
    return {
        confirm: (request: ConfirmRequest) => controller.confirm(request),
        dialog: <ConfirmDialog controller={controller} />,
    };
}
