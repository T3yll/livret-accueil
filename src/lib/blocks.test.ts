import { describe, expect, it } from "vitest";
import { blocksSchema, isBlockEmpty, rowsToText, textToRows, visibleBlocks } from "./blocks";
import { isSectionEmpty, sectionBlocks } from "./sections";

describe("blocksSchema", () => {
  it("garde les blocs valides et ignore les autres", () => {
    const blocks = blocksSchema.parse([{ title_fr: "Piscine", body_fr: "9 h – 22 h", icon: "waves" }, "n'importe quoi", { icon: "inconnue" }]);
    expect(blocks).toHaveLength(2);
    expect(blocks[0].icon).toBe("waves");
    expect(blocks[1].icon).toBeUndefined();
  });

  it("refuse un lien qui n'est pas en https", () => {
    const [block] = blocksSchema.parse([{ link: { url: "http://exemple.fr", label_fr: "Voir" } }]);
    expect(block.link?.url).toBeUndefined();
  });

  it("donne une liste vide si la donnée est absente", () => {
    expect(blocksSchema.parse(undefined)).toEqual([]);
  });
});

describe("isBlockEmpty", () => {
  it("un titre seul ne suffit pas", () => {
    expect(isBlockEmpty({ title_fr: "Restaurant" }, "fr")).toBe(true);
  });

  it("le texte français sert de repli en anglais", () => {
    expect(isBlockEmpty({ body_fr: "Ouvert" }, "en")).toBe(false);
  });

  it("un lien sans adresse (futur « Voir le menu ») ne compte pas", () => {
    expect(isBlockEmpty({ title_fr: "Restaurant", link: { label_fr: "Voir le menu" } }, "fr")).toBe(true);
  });

  it("un tableau avec au moins une ligne remplie compte", () => {
    expect(isBlockEmpty({ rows: [{}, { label_fr: "Chambre 1 personne", value_fr: "110 €" }] }, "fr")).toBe(false);
    expect(visibleBlocks([{ rows: [{}] }], "fr")).toEqual([]);
  });
});

describe("tableaux saisis en texte", () => {
  it("lit « Libellé | valeur | numéro » en FR et EN", () => {
    const rows = textToRows("Réception | 9\nUrgence | 06 08 83 92 38 | 0608839238", "Reception | 9\nEmergency | +33 6 08 83 92 38");
    expect(rows).toEqual([
      { label_fr: "Réception", value_fr: "9", label_en: "Reception", value_en: "9", tel: undefined },
      { label_fr: "Urgence", value_fr: "06 08 83 92 38", label_en: "Emergency", value_en: "+33 6 08 83 92 38", tel: "0608839238" },
    ]);
    expect(rowsToText(rows, "fr")).toBe("Réception | 9\nUrgence | 06 08 83 92 38 | 0608839238");
  });
});

describe("sections et blocs", () => {
  const base = { title_fr: null, title_en: null, body_fr: null, body_en: null, media: [], is_active: true };

  it("une section qui n'a que des blocs s'affiche", () => {
    const section = { ...base, type: "commitments" as const, data: { blocks: [{ title_fr: "Eau", body_fr: "Préférez la douche." }] } };
    expect(isSectionEmpty(section, "fr")).toBe(false);
    expect(sectionBlocks(section)).toHaveLength(1);
  });

  it("une section aux blocs vides reste masquée", () => {
    const section = { ...base, type: "commitments" as const, data: { blocks: [{ title_fr: "Eau" }] } };
    expect(isSectionEmpty(section, "fr")).toBe(true);
  });
});
