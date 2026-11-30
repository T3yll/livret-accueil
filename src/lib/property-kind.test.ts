import { describe, expect, it } from "vitest";
import fr from "../../messages/fr.json";
import en from "../../messages/en.json";
import { kindKey } from "./property-kind";

describe("kindKey", () => {
  it("ne change rien pour un gîte", () => {
    expect(kindKey("house", "rental")).toBe("house");
    expect(kindKey("host", null)).toBe("host");
  });

  it("prend la variante hôtel quand elle existe, sinon le texte commun", () => {
    expect(kindKey("house", "hotel")).toBe("houseHotel");
    expect(kindKey("arrival", "hotel")).toBe("arrival");
  });

  it("chaque variante hôtel existe en français et en anglais", () => {
    const pairs: [string, string][] = [
      ["Sections", "house"],
      ["Arrival", "keys"],
      ["Wifi", "noWifi"],
      ["Contacts", "host"],
      ["Places", "yourStay"],
      ["Places", "showStay"],
      ["QrCard", "welcome"],
      ["QrCard", "contact"],
    ];
    for (const messages of [fr, en] as Record<string, Record<string, unknown>>[]) {
      for (const [ns, key] of pairs) expect(messages[ns][kindKey(key, "hotel")], `${ns}.${key}`).toBeTypeOf("string");
    }
  });
});
