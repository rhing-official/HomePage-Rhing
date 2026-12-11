import { describe, expect, it } from "vitest";
import { createConfirmController } from "./confirmController";

const req = { message: "3件を入手します。よろしいですか？", confirmLabel: "入手する" };

describe("createConfirmController", () => {
    it("最初は閉じている", () => {
        expect(createConfirmController().getState()).toEqual({ open: false });
    });
    it("confirmで開き、決定でtrueを返して閉じる", async () => {
        const c = createConfirmController();
        const p = c.confirm(req);
        expect(c.getState()).toEqual({ ...req, open: true });
        c.accept();
        await expect(p).resolves.toBe(true);
        expect(c.getState()).toEqual({ open: false });
    });
    it("取り消しでfalseを返して閉じる", async () => {
        const c = createConfirmController();
        const p = c.confirm(req);
        c.cancel();
        await expect(p).resolves.toBe(false);
        expect(c.getState().open).toBe(false);
    });
    it("開いている間に、もう一度confirmすると、前の確認はfalseになり、新しい確認が開く", async () => {
        const c = createConfirmController();
        const first = c.confirm(req);
        const second = c.confirm({ message: "別", confirmLabel: "外す" });
        await expect(first).resolves.toBe(false);
        expect(c.getState()).toEqual({ message: "別", confirmLabel: "外す", open: true });
        c.accept();
        await expect(second).resolves.toBe(true);
    });
    it("閉じた後の決定・取り消しは、何も起こさない", () => {
        const c = createConfirmController();
        expect(() => {
            c.accept();
            c.cancel();
        }).not.toThrow();
    });
    it("状態が変わるたびに、購読者へ知らせる。購読を解けば、知らせない", () => {
        const c = createConfirmController();
        let n = 0;
        const off = c.subscribe(() => n++);
        void c.confirm(req);
        c.cancel();
        expect(n).toBe(2);
        off();
        void c.confirm(req);
        expect(n).toBe(2);
    });
});
