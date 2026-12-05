"use client";

import { useLayoutEffect } from "react";
import { useLocale } from "next-intl";
import { restoreDocumentState } from "@/lib/documentState";
import { applyLocaleSwitchState, resolveLocaleSwitch, takeSavedScrollY } from "@/i18n/switchLocale";

// 言語が変わった（または `<html>` が作り直された）時に、描画の前に、ダークなどの状態を付け直し、
// 待っている切り替えの滲み（switchLocale）を、新しい画面が描かれた後に進める。
export default function LocaleChangeWatcher() {
    const locale = useLocale();
    useLayoutEffect(() => {
        restoreDocumentState();
        applyLocaleSwitchState(); // 切り替え中なら、消された滲みの状態を、描画の前に付け直す
        const y = takeSavedScrollY();
        if (y !== null) window.scrollTo({ top: y, left: 0, behavior: "instant" });
        resolveLocaleSwitch();
    }, [locale]);
    return null;
}
