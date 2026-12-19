import { describe, expect, it } from "vitest";
import { contactPathFor, contactTypeFromQuery, isContactType } from "./contactType";

describe("contactType", () => {
    it("パスの値は user と business だけを受ける", () => {
        expect(isContactType("user")).toBe(true);
        expect(isContactType("business")).toBe(true);
        expect(isContactType("personal")).toBe(false);
        expect(isContactType("foo")).toBe(false);
    });

    it("旧パスの personal は user に直す", () => {
        expect(contactTypeFromQuery("user")).toBe("user");
        expect(contactTypeFromQuery("personal")).toBe("user");
        expect(contactTypeFromQuery("business")).toBe("business");
        expect(contactTypeFromQuery("x")).toBeNull();
        expect(contactTypeFromQuery(null)).toBeNull();
    });

    it("タブの切り替えで、ロケール接頭辞を保ったまま種類のパスへ差し替える", () => {
        expect(contactPathFor("/contact", "business")).toBe("/contact/business");
        expect(contactPathFor("/contact/user", "business")).toBe("/contact/business");
        expect(contactPathFor("/en/contact/business", "user")).toBe("/en/contact/user");
        expect(contactPathFor("/fr/contact/", "user")).toBe("/fr/contact/user");
    });
});
