import { describe, expect, it, vi } from "vitest";
import { AxiosError, AxiosHeaders } from "axios";
import { getApiErrorCode, getApiErrorMessage } from "./apiError";
import { formatDate, todayISO } from "./formatDate";
import { generatePassword, passwordSchema } from "./password";
import { formatFileSize, getInitials } from "./utils";
import { isInRange, matchesVolunteerFilters, NO_ADVANCED_FILTERS } from "./volunteerFilters";
import { ROUTE_PERMISSIONS } from "@/config/permissions";
import { canAccessRoute } from "./permissions";
import { getHoursLeft, weekEndOf, weekStartOf } from "./weeklyHours";
import { getPersonalHours, getUpcoming } from "./personalStats";
import { ActivityTask } from "@/types/activity";
import { User } from "@/types/user";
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
  const volunteer = {
    role: "VOLUNTEER",
    isActive: true,
    totalWorkHours: 250,
    volunteerActivities: [],
    createdAt: "2026-10-15T10:00:00Z",
  } as User;
  const now = new Date(2026, 11, 28);
  const matches = (status: string, filters = {}) =>
    matchesVolunteerFilters(volunteer, status, { ...NO_ADVANCED_FILTERS, ...filters }, now);

  it("assigns every amount to a single range", () => {
    const ranges = ["0-50", "50-100", "100-200", "200-"];
    [0, 50, 50.5, 100, 200, 201].forEach((hours) => {
      expect(ranges.filter((range) => isInRange(hours, range))).toHaveLength(1);
    });
  });

  it("applies each filter", () => {
    expect(matches("all")).toBe(true);
    expect(matches("active")).toBe(true);
    expect(matches("inactive")).toBe(false);
    expect(matches("all", { role: "COORDINATOR" })).toBe(false);
    expect(matches("all", { hours: "200-" })).toBe(true);
    expect(matches("all", { events: "10-20" })).toBe(false);
    expect(matches("all", { joined: "recent" })).toBe(true);
    expect(matches("all", { joined: "2025" })).toBe(false);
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

  it("subtracts the other entries of the week that are not rejected", () => {
    const entry = (id: string, weekStart: string, hours: number, status: string) =>
      ({ id, weekStart, hours, status }) as WorkLog;
    const worklog = [
      entry("a", "2026-12-07", 30, "approved"),
      entry("b", "2026-12-07", 4.5, "pending"),
      entry("c", "2026-12-07", 20, "rejected"),
      entry("d", "2026-12-14", 60, "pending"),
    ];
    expect(getHoursLeft(worklog, "2026-12-13")).toBe(5.5);
    expect(getHoursLeft(worklog, "2026-12-13", worklog[1])).toBe(10);
    expect(getHoursLeft(worklog, "2026-12-13", worklog[2])).toBe(5.5);
    expect(getHoursLeft(worklog, "2026-12-14")).toBe(0);
    expect(getHoursLeft(worklog, "2026-12-14", worklog[3])).toBe(60);
    expect(getHoursLeft(worklog, "2026-12-21", worklog[3])).toBe(40);
  });
});

describe("personal stats", () => {
  it("adds up the hours of the month without the rejected ones", () => {
    const entry = (weekStart: string, hours: number, status: string) =>
      ({ weekStart, hours, status }) as WorkLog;
    const worklog = [
      entry("2026-12-01", 2.25, "approved"),
      entry("2026-12-28", 1.5, "pending"),
      entry("2026-12-07", 12, "rejected"),
      entry("2026-11-30", 5, "pending"),
      entry("2025-12-01", 7, "approved"),
    ];
    expect(getPersonalHours(worklog, "2026-12-30")).toEqual({ thisMonth: 3.8, pending: 6.5 });
    expect(getPersonalHours([], "2026-12-30")).toEqual({ thisMonth: 0, pending: 0 });
  });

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
