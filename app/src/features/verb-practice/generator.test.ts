import { describe, expect, it } from "vitest";
import { getVerbCatalog, getVerbForm } from "./generator";

const getVerbById = (id: string) => getVerbCatalog().find((v) => v.id === id);

describe("verb-practice generator", () => {
  it("exposes the required N5 starter catalog", () => {
    const romaji = getVerbCatalog().map((verb) => verb.romaji);

    expect(romaji).toEqual(
      expect.arrayContaining([
        "taberu",
        "nomu",
        "miru",
        "iku",
        "kuru",
        "suru",
        "kau",
        "kaku",
        "yomu",
        "kiku",
        "hanasu",
        "matsu",
        "kaeru",
        "neru",
        "okiru",
        "benkyou suru",
      ]),
    );
  });

  it("returns exact conjugation forms for formal and informal prompts", () => {
    const nomu = getVerbById("verb-nomu");
    expect(nomu).toBeDefined();
    expect(getVerbForm(nomu!, "negative", "informal")).toBe("飲まない");
    expect(getVerbForm(nomu!, "negative", "formal")).toBe("飲みません");
  });

  it("returns N5 functional verb patterns", () => {
    const taberu = getVerbById("verb-taberu");
    const nomu = getVerbById("verb-nomu");
    expect(taberu).toBeDefined();
    expect(nomu).toBeDefined();

    expect(getVerbForm(taberu!, "te-kudasai")).toBe("食べてください");
    expect(getVerbForm(taberu!, "te-mo-ii")).toBe("食べてもいいです");
    expect(getVerbForm(taberu!, "te-wa-ikemasen")).toBe("食べてはいけません");
    expect(getVerbForm(taberu!, "tai")).toBe("食べたいです");
    expect(getVerbForm(taberu!, "mashou")).toBe("食べましょう");
    expect(getVerbForm(taberu!, "masen-ka")).toBe("食べませんか");
    expect(getVerbForm(taberu!, "nagara")).toBe("食べながら");
    expect(getVerbForm(nomu!, "te-mo-ii")).toBe("飲んでもいいです");
  });

});
