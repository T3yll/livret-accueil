import { describe, expect, it } from "vitest";
import { fullAddress, parseClosures, parseCsv, parseHours, parsePlaceRow, placeKey, splitAddress } from "./place-import";

describe("parseHours", () => {
  it("lit plusieurs plages par jour et ignore les jours fermés", () => {
    expect(parseHours("mon 09:00-12:00,14:00-18:00; tue 09:00-12:00; sun closed")).toEqual([
      { weekday: 1, opens_at: "09:00", closes_at: "12:00" },
      { weekday: 1, opens_at: "14:00", closes_at: "18:00" },
      { weekday: 2, opens_at: "09:00", closes_at: "12:00" },
    ]);
  });

  it("accepte un intervalle de jours, les noms français et « 9h30 »", () => {
    expect(parseHours("mar-jeu 9h30-12:00")).toEqual([
      { weekday: 2, opens_at: "09:30", closes_at: "12:00" },
      { weekday: 3, opens_at: "09:30", closes_at: "12:00" },
      { weekday: 4, opens_at: "09:30", closes_at: "12:00" },
    ]);
  });

  it("accepte 24:00 en fin de plage", () => {
    expect(parseHours("sat 19:00-24:00")).toEqual([{ weekday: 6, opens_at: "19:00", closes_at: "24:00" }]);
  });

  it("refuse un jour inconnu, une heure invalide, une plage inversée ou un chevauchement", () => {
    expect(() => parseHours("xyz 09:00-12:00")).toThrow(/jour inconnu/);
    expect(() => parseHours("mon 9-12")).toThrow(/heure invalide/);
    expect(() => parseHours("mon 14:00-12:00")).toThrow(/fermeture/);
    expect(() => parseHours("mon 09:00-13:00,12:00-18:00")).toThrow(/chevauchent/);
    expect(() => parseHours("fri-mon 09:00-12:00")).toThrow(/désordre/);
    expect(() => parseHours("mon")).toThrow(/attendu/);
  });
});

describe("parseClosures", () => {
  it("lit des périodes et des jours seuls", () => {
    expect(parseClosures("2026-11-03..2027-03-31; 2026-12-25")).toEqual([
      { starts_on: "2026-11-03", ends_on: "2027-03-31", reason_fr: null, reason_en: null },
      { starts_on: "2026-12-25", ends_on: "2026-12-25", reason_fr: null, reason_en: null },
    ]);
  });

  it("refuse une date invalide ou une période inversée", () => {
    expect(() => parseClosures("2026-13-01..2027-01-01")).toThrow(/Date invalide/);
    expect(() => parseClosures("2027-03-31..2026-11-03")).toThrow(/suivre le début/);
    expect(() => parseClosures("2026-11-03..2026-12-01..2027-01-01")).toThrow(/période invalide/);
  });
});

describe("parseCsv", () => {
  it("gère guillemets, virgules, guillemets doublés, retours à la ligne et BOM", () => {
    const csv = '﻿name,address,notes\r\nA,"Le Bourg, 46500 Gramat","dit ""top""\nsur deux lignes"\r\n\r\nB,,\n';
    expect(parseCsv(csv)).toEqual([
      { line: 2, values: { name: "A", address: "Le Bourg, 46500 Gramat", notes: 'dit "top"\nsur deux lignes' } },
      { line: 5, values: { name: "B", address: "", notes: "" } },
    ]);
  });
});

describe("parsePlaceRow", () => {
  const base = {
    name: "Boulangerie du Causse",
    category: "groceries",
    category_v1: "shop",
    commune: "Gramat",
    address: "Place de la Halle, 46500 Gramat",
    opening_mode: "schedule",
    hours_verified: "false",
  };

  it("extrait le code postal et laisse les coordonnées vides pour le géocodage", () => {
    const place = parsePlaceRow(base);
    expect(place).toMatchObject({ postal_code: "46500", city: "Gramat", lat: null, lng: null, hours: null, hours_verified: false });
  });

  it("se replie sur category_v1 si la catégorie est inconnue", () => {
    const place = parsePlaceRow({ ...base, category: "bakery" });
    expect(place.category).toBe("shop");
    expect(place.warnings[0]).toMatch(/bakery/);
  });

  it("refuse une ligne sans nom, sans commune ou avec une seule coordonnée", () => {
    expect(() => parsePlaceRow({ ...base, name: "" })).toThrow(/nom/);
    expect(() => parsePlaceRow({ ...base, commune: "" })).toThrow(/commune/);
    expect(() => parsePlaceRow({ ...base, lat: "44.7" })).toThrow(/ensemble/);
    expect(() => parsePlaceRow({ ...base, hours_verified: "peut-être" })).toThrow(/hours_verified/);
  });

  it("préfixe l'erreur d'horaires par la colonne", () => {
    expect(() => parsePlaceRow({ ...base, hours: "mon 25:00-26:00" })).toThrow(/^hours :/);
  });

  it("n'utilise les horaires qu'en mode schedule", () => {
    const place = parsePlaceRow({ ...base, opening_mode: "always", hours: "mon 09:00-12:00" });
    expect(place.hours).toBeNull();
    expect(place.warnings[0]).toMatch(/ignorés/);
  });
});

describe("placeKey", () => {
  it("ignore majuscules, accents et ponctuation", () => {
    expect(placeKey("Moulin du Saut", "Gramat")).toBe(placeKey("moulin  du  saut", "GRAMAT"));
    expect(placeKey("Cité religieuse", "Rocamadour")).toBe(placeKey("Cite religieuse", "Rocamadour"));
    expect(placeKey("A", "Gramat")).not.toBe(placeKey("A", "Padirac"));
  });
});

describe("splitAddress", () => {
  it("sépare la rue du code postal et de la commune, affichés à part sur la fiche", () => {
    expect(splitAddress("Place de la Halle, 46500 Gramat")).toEqual({ address: "Place de la Halle", postal_code: "46500" });
    expect(splitAddress("Zone artisanale du Périé, route de Figeac, 46500 Gramat")).toEqual({
      address: "Zone artisanale du Périé, route de Figeac",
      postal_code: "46500",
    });
  });

  it("une adresse réduite au code postal et à la commune devient vide", () => {
    expect(splitAddress("46500 Gramat")).toEqual({ address: null, postal_code: "46500" });
  });

  it("recompose l'adresse complète pour le géocodage", () => {
    expect(fullAddress({ address: "Les Alix", postal_code: "46500", city: "Rocamadour" })).toBe("Les Alix, 46500 Rocamadour");
    expect(fullAddress({ address: null, postal_code: "46500", city: "Gramat" })).toBe("46500 Gramat");
  });
});
