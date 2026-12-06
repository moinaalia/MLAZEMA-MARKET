import { describe, expect, it } from "vitest";
import { comorosCalendarDate, comorosDateDaysAgo } from "../src/lib/visit-date";

describe("dates locales des visites", () => {
  it("utilise le jour des Comores plutôt que le jour UTC", () => {
    expect(comorosCalendarDate(new Date("2026-12-05T22:30:00.000Z")).toISOString()).toBe("2026-12-06T00:00:00.000Z");
  });

  it("calcule le début local des fenêtres statistiques", () => {
    expect(comorosDateDaysAgo(new Date("2026-12-05T12:00:00.000Z"), 6).toISOString()).toBe("2026-11-29T00:00:00.000Z");
    expect(comorosDateDaysAgo(new Date("2026-12-05T12:00:00.000Z"), 29).toISOString()).toBe("2026-11-06T00:00:00.000Z");
  });
});