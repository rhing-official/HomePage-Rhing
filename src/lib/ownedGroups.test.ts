import { describe, expect, it } from "vitest";
import { pickOwnedGroups } from "./ownedGroups";

describe("pickOwnedGroups", () => {
    it("長を務めている広場だけを残す", () => {
        const groups = [
            { id: "g1", ownerId: "me", name: "家族" },
            { id: "g2", ownerId: "other", name: "仕事" },
        ];
        expect(pickOwnedGroups(groups, "me")).toEqual([{ id: "g1", name: "家族" }]);
    });

    it("名前が無い、または空の時は、名称未設定にする", () => {
        const groups = [
            { id: "g1", ownerId: "me" },
            { id: "g2", ownerId: "me", name: "  " },
        ];
        expect(pickOwnedGroups(groups, "me")).toEqual([
            { id: "g1", name: "名称未設定" },
            { id: "g2", name: "名称未設定" },
        ]);
    });

    it("広場が無い時は、空になる", () => {
        expect(pickOwnedGroups([], "me")).toEqual([]);
    });
});
