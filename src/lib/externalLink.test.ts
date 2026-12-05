import { describe, expect, it } from "vitest";
import { isNoteUrl, linkTarget } from "./externalLink";

describe("isNoteUrl", () => {
    it("note のホストだけ true", () => {
        expect(isNoteUrl("https://note.com/rhing_official")).toBe(true);
        expect(isNoteUrl("https://www.note.com/x")).toBe(true);
        expect(isNoteUrl("https://note.com.evil.example/")).toBe(false);
        expect(isNoteUrl("https://xnote.com/")).toBe(false);
        expect(isNoteUrl("/about")).toBe(false);
    });
    it("note だけ別タブ", () => {
        expect(linkTarget("https://note.com/a").target).toBe("_blank");
        expect(linkTarget("https://github.com/a")).toEqual({});
    });
});
