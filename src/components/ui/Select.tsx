"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { nextActiveIndex, type NavKey } from "./selectNav";

export type SelectOption = { value: string; label: string };

/**
 * 自作のプルダウン。ブラウザ標準の `<select>` は、開いた一覧の見た目を OS が描き、変えられない為。
 * 閉じた状態は、他の入力欄と同じ枠にし、開いた一覧は、言語メニュー（LanguageMenu）と同じ、ガラス風のカードにする。
 * フォームへの値は、`name` を持つ隠し入力で送る。`required` の検証は、その入力が受け持ち、ブラウザの吹き出しが、このボタンの位置に出る。
 */
export default function Select({
    id,
    name,
    value,
    onChange,
    options,
    placeholder,
    required = false,
}: {
    id: string;
    name: string;
    value: string;
    onChange: (value: string) => void;
    options: SelectOption[];
    placeholder: string;
    required?: boolean;
}) {
    const listId = useId();
    const rootRef = useRef<HTMLDivElement>(null);
    const listRef = useRef<HTMLUListElement>(null);
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(-1);
    const [openUp, setOpenUp] = useState(false);
    const selectedIndex = options.findIndex((o) => o.value === value);
    const selected = selectedIndex >= 0 ? options[selectedIndex] : null;

    const show = () => {
        // 下に一覧が収まらず、上に余裕が有る時は、上へ開く
        const rect = rootRef.current?.getBoundingClientRect();
        if (rect) {
            const need = options.length * 44 + 16;
            setOpenUp(window.innerHeight - rect.bottom < need && rect.top > need);
        }
        setActive(selectedIndex >= 0 ? selectedIndex : 0);
        setOpen(true);
    };
    const close = () => setOpen(false);
    const choose = (index: number) => {
        const option = options[index];
        if (option) onChange(option.value);
        close();
    };

    useEffect(() => {
        if (!open) return;
        const onPointerDown = (e: PointerEvent) => {
            if (!rootRef.current?.contains(e.target as Node)) close();
        };
        document.addEventListener("pointerdown", onPointerDown);
        return () => document.removeEventListener("pointerdown", onPointerDown);
    }, [open]);

    // キーで動かした項目が、一覧の外へ出ないように、見える位置へ寄せる
    useEffect(() => {
        if (!open || active < 0) return;
        listRef.current?.children[active]?.scrollIntoView({ block: "nearest" });
    }, [open, active]);

    const onKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
        if (e.key === "Escape") {
            if (open) {
                e.preventDefault();
                close();
            }
            return;
        }
        if (e.key === "Tab") {
            close();
            return;
        }
        if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Home" || e.key === "End") {
            e.preventDefault();
            if (!open) return show();
            setActive((a) => nextActiveIndex(a, e.key as NavKey, options.length));
            return;
        }
        if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (!open) return show();
            choose(active);
        }
    };

    return (
        <div ref={rootRef} className="relative" data-no-drawer-swipe>
            {/* 送信用の値と、必須の検証。見えないが、ボタンの位置に重ねて、検証の吹き出しをボタンの下に出す */}
            <input
                tabIndex={-1}
                aria-hidden
                name={name}
                value={value}
                required={required}
                onChange={() => {}}
                className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
            />
            <button
                type="button"
                id={id}
                role="combobox"
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-controls={listId}
                aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
                onClick={() => (open ? close() : show())}
                onKeyDown={onKeyDown}
                className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg border border-glass-edge/80 bg-surface-container-lowest/50 px-4 py-3 text-left transition-all focus:bg-surface-container-lowest/80 focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
                <span className={selected ? "text-on-surface" : "text-outline"}>{selected ? selected.label : placeholder}</span>
                <ChevronDown aria-hidden className={`h-4 w-4 shrink-0 text-on-surface-variant transition-transform ${open ? "rotate-180" : ""}`} />
            </button>
            {open && (
                <ul
                    ref={listRef}
                    id={listId}
                    role="listbox"
                    className={`absolute left-0 right-0 z-30 max-h-72 overflow-y-auto rounded-2xl border border-outline-variant/60 bg-surface/95 p-1 shadow-elevation-3 backdrop-blur-md ${
                        openUp ? "bottom-full mb-2" : "top-full mt-2"
                    }`}
                >
                    {options.map((option, i) => {
                        const isSelected = option.value === value;
                        return (
                            <li
                                key={option.value}
                                id={`${listId}-${i}`}
                                role="option"
                                aria-selected={isSelected}
                                onPointerEnter={() => setActive(i)}
                                onClick={() => choose(i)}
                                className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl px-4 py-2.5 text-sm transition-colors ${
                                    i === active ? "bg-primary-container/60" : ""
                                } ${isSelected ? "font-black text-primary-text" : "font-bold text-on-surface-variant"}`}
                            >
                                <span>{option.label}</span>
                                {isSelected && <Check aria-hidden className="h-4 w-4 shrink-0" />}
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
}
