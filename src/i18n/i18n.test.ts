// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { applyLocaleSettings, getLanguage, LocaleSettings, t, tCapitalized, tData, tHours } from ".";
import { translateApiMessage } from "./apiMessages";
import { es } from "./es";
import { formatDate, formatDateTime } from "@/lib/formatDate";

const use = (changes: Partial<LocaleSettings>) =>
  applyLocaleSettings({ language: "auto", dateFormat: "auto", ...changes });

afterEach(() => use({}));

const placeholders = (text: string) => [...text.matchAll(/\{\w+\}/g)].map(([name]) => name).sort();

describe("Spanish texts", () => {
  it("keep the same placeholders as the English ones", () => {
    const different = Object.entries(es).filter(
      ([english, spanish]) => placeholders(english).join() !== placeholders(spanish).join()
    );
    expect(different).toEqual([]);
  });

  it("are used when the language is Spanish", () => {
    expect(getLanguage()).toBe("en");
    expect(t("Edit {name}", { name: "Ana" })).toBe("Edit Ana");
    use({ language: "es" });
    expect(t("Edit {name}", { name: "Ana" })).toBe("Editar Ana");
    expect(tHours(1)).toBe("1 hora");
    expect(tHours(4.5)).toBe("4,5 horas");
    expect(document.documentElement.lang).toBe("es");
  });

  it("translate known data and leave the rest untouched", () => {
    use({ language: "es" });
    expect(tData("COORDINATOR")).toBe("Coordinación");
    expect(tData("pending")).toBe("Pendiente");
    expect(tData("Primeros auxilios")).toBe("Primeros auxilios");
    expect(tCapitalized("video")).toBe("Vídeo");
  });
});

describe("API messages", () => {
  it("are translated, with their details and figures", () => {
    const limit = "week_start: The limit is 40 hours per week: 2.5 left in the week of 2026-12-28";
    expect(translateApiMessage("Invalid credentials")).toBe("Invalid credentials");
    use({ language: "es" });
    expect(translateApiMessage("Invalid credentials")).toBe("Correo o contraseña incorrectos");
    expect(translateApiMessage("new_password: password must contain a number")).toBe("La contraseña debe tener un número");
    expect(translateApiMessage(limit.replace("week_start: ", ""))).toBe(
      "El límite es de 40 horas por semana: quedan 2.5 en la semana del 2026-12-28"
    );
    expect(translateApiMessage("Something new")).toBe("Something new");
  });
});

describe("dates", () => {
  it("follow the chosen language", () => {
    use({ language: "es" });
    expect(formatDate("2026-05-04", { format: "long" })).toBe("4 de mayo de 2026");
  });

  it("follow the chosen numeric format everywhere", () => {
    use({ dateFormat: "DD/MM/YYYY" });
    expect(formatDate("2026-05-04")).toBe("04/05/2026");
    expect(formatDate("2026-05-04", { format: "long" })).toBe("04/05/2026");
    expect(formatDateTime("2026-05-04T15:30:00")).toMatch(/^04\/05\/2026, 3:30\sPM$/);
    use({ dateFormat: "MM/DD/YYYY" });
    expect(formatDate("2026-05-04")).toBe("05/04/2026");
    use({ dateFormat: "YYYY-MM-DD" });
    expect(formatDate("2026-05-04")).toBe("2026-05-04");
    expect(formatDate(null)).toBe("-");
  });
});
