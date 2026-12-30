import { describe, expect, it, vi } from "vitest";
import { AxiosError, AxiosHeaders } from "axios";
import { getApiErrorCode, getApiErrorMessage } from "./apiError";
import { formatDate, todayISO } from "./formatDate";
import { generatePassword, passwordSchema } from "./password";
import { formatFileSize, getInitials } from "./utils";
import { NO_ADVANCED_FILTERS, toUserFilters } from "./volunteerFilters";
import { ROUTE_PERMISSIONS } from "@/config/permissions";
import { canAccessRoute } from "./permissions";
import { getHoursLeft, weekEndOf, weekStartOf } from "./weeklyHours";
import { getVisiblePages } from "./pages";
import { getUpcoming } from "./personalStats";
import { ActivityTask } from "@/types/activity";
import { WorkLog } from "@/types/workLog";

// El idioma automático es el del navegador; en Node, el del equipo que ejecuta las pruebas
vi.stubGlobal("navigator", { language: "en-US" });

const apiError = (status: number, data: unknown) => {
  const config = { headers: new AxiosHeaders() };
  return new AxiosError("failed", undefined, config, null, {
    status,
    data,
    config,
    statusText: "",
    headers: {},
  });
};

describe("getApiErrorMessage", () => {
  it("shows what the API says about client errors", () => {
    expect(getApiErrorMessage(apiError(409, { error: "Taken" }), "x")).toBe("Taken");
    expect(getApiErrorMessage(apiError(400, { error: ["a", "b"] }), "x")).toBe("a. b");
  });

  it("uses the fallback for internal, network and unknown errors", () => {
    expect(getApiErrorMessage(apiError(500, { error: "Internal error" }), "x")).toBe("x");
    expect(getApiErrorMessage(new AxiosError("Network Error"), "x")).toBe("x");
    expect(getApiErrorMessage(new Error("boom"), "x")).toBe("x");
  });

  it("keeps the message of server errors that have a code", () => {
    const error = apiError(503, { error: "No email", code: "EMAIL_NOT_CONFIGURED" });
    expect(getApiErrorMessage(error, "x")).toBe("No email");
    expect(getApiErrorCode(error)).toBe("EMAIL_NOT_CONFIGURED");
  });
});

describe("dates", () => {
  it("reads date-only values as local dates", () => {
    expect(formatDate("2026-05-04", { locale: "en-US", format: "medium" })).toBe("May 4, 2026");
    expect(formatDate(null)).toBe("-");
    expect(formatDate("nope")).toBe("-");
  });

  it("gives today in local time", () => {
    expect(todayISO(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
    expect(todayISO(new Date(2026, 0, 5, 0, 1))).toBe("2026-01-05");
  });
});

describe("generatePassword", () => {
  it("meets the API policy and does not repeat", () => {
    const passwords = Array.from({ length: 200 }, generatePassword);
    expect(new Set(passwords).size).toBe(passwords.length);
    passwords.forEach((password) => {
      expect(password).toHaveLength(14);
      [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9\s]/].forEach((rule) => expect(password).toMatch(rule));
    });
  });
});

describe("volunteer filters", () => {
  const now = new Date(2026, 11, 28);
  // Sin los que no se envían
  const sent = (status: string, filters = {}) =>
    JSON.parse(JSON.stringify(toUserFilters(status, { ...NO_ADVANCED_FILTERS, ...filters }, now)));

  it("sends nothing when everything is shown", () => {
    expect(sent("all")).toEqual({});
  });

  it("sends each filter as the API expects it", () => {
    expect(sent("inactive", { role: "LEGAL" })).toEqual({ status: "inactive", role: "LEGAL" });
    // El mínimo queda fuera, salvo el 0
    expect(sent("all", { hours: "0-50" })).toEqual({ hoursUpTo: 50 });
    expect(sent("all", { hours: "50-100" })).toEqual({ hoursOver: 50, hoursUpTo: 100 });
    expect(sent("all", { events: "20-" })).toEqual({ eventsOver: 20 });
  });

  it("uses the days of the person, not those of the server", () => {
    expect(sent("all", { joined: "recent" })).toEqual({ joinedFrom: new Date(2026, 8, 28).toISOString() });
    expect(sent("all", { joined: "2025" })).toEqual({
      joinedFrom: new Date(2025, 0, 1).toISOString(),
      joinedBefore: new Date(2026, 0, 1).toISOString(),
    });
  });
});

describe("visible pages", () => {
  it("shows the ends and those around the current one", () => {
    expect(getVisiblePages(1, 1)).toEqual([1]);
    expect(getVisiblePages(2, 3)).toEqual([1, 2, 3]);
    expect(getVisiblePages(1, 9)).toEqual([1, 2, null, 9]);
    expect(getVisiblePages(5, 9)).toEqual([1, null, 4, 5, 6, null, 9]);
    expect(getVisiblePages(9, 9)).toEqual([1, null, 8, 9]);
  });
});

describe("utils", () => {
  it("formats sizes and initials", () => {
    expect(formatFileSize(null)).toBe("0 Bytes");
    expect(formatFileSize(1536)).toBe("1.5 KB");
    expect(getInitials("Ana  María López")).toBe("AL");
    expect(getInitials("")).toBe("");
  });
});

describe("passwordSchema", () => {
  it("accepts generated passwords and rejects weak ones", () => {
    expect(passwordSchema.safeParse(generatePassword()).success).toBe(true);
    ["Ab1!", "nouppercase1!", "NOLOWERCASE1!", "NoNumber!", "NoSpecial1"].forEach((value) =>
      expect(passwordSchema.safeParse(value).success).toBe(false)
    );
  });
});

describe("weekly hours", () => {
  it("groups the days from Monday to Sunday", () => {
    expect(["2026-12-28", "2026-12-30", "2027-01-03"].map(weekStartOf)).toEqual(Array(3).fill("2026-12-28"));
    expect(weekEndOf("2026-12-28")).toBe("2027-01-03");
    // Semanas con cambio de hora
    expect(weekStartOf("2026-03-29")).toBe("2026-03-23");
    expect(weekEndOf("2026-10-19")).toBe("2026-10-25");
  });

  it("subtracts the hours of the week, but not those of the entry being edited", () => {
    const editing = (weekStart: string, hours: number, status: string) =>
      ({ weekStart, hours, status }) as WorkLog;
    expect(getHoursLeft(34.5, "2026-12-13")).toBe(5.5);
    expect(getHoursLeft(34.5, "2026-12-13", editing("2026-12-07", 4.5, "pending"))).toBe(10);
    expect(getHoursLeft(34.5, "2026-12-13", editing("2026-12-07", 20, "rejected"))).toBe(5.5);
    // Una semana antigua que ya supera el tope
    expect(getHoursLeft(60, "2026-12-14")).toBe(0);
    expect(getHoursLeft(60, "2026-12-14", editing("2026-12-14", 60, "pending"))).toBe(60);
    expect(getHoursLeft(0, "2026-12-21", editing("2026-12-14", 60, "pending"))).toBe(40);
  });
});

describe("personal stats", () => {
  it("lists the activities from today on, the nearest first", () => {
    const dates = ["2027-02-01", "2026-12-29", null, "2026-12-30"];
    const activities = dates.map((date) => ({ date }) as ActivityTask);
    expect(getUpcoming(activities, "2026-12-30").map((a) => a.date)).toEqual(["2026-12-30", "2027-02-01"]);
  });
});

describe("route permissions", () => {
  it("opens to volunteers everything but the management pages", () => {
    const closed = Object.entries(ROUTE_PERMISSIONS)
      .filter(([, roles]) => !canAccessRoute({ role: "VOLUNTEER" }, roles))
      .map(([route]) => route);
    expect(closed).toEqual(["VOLUNTEERS", "ACTIVITIES"]);
  });
});
