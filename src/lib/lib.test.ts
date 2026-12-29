import { describe, expect, it } from "vitest";
import { AxiosError, AxiosHeaders } from "axios";
import { getApiErrorCode, getApiErrorMessage } from "./apiError";
import { formatDate, todayISO } from "./formatDate";
import { generatePassword, passwordSchema } from "./password";
import { formatFileSize, getInitials } from "./utils";
import { isInRange, matchesVolunteerFilters, NO_ADVANCED_FILTERS } from "./volunteerFilters";
import { ROUTE_PERMISSIONS } from "@/config/permissions";
import { canAccessRoute } from "./permissions";
import { User } from "@/types/user";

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

describe("route permissions", () => {
  it("opens to volunteers everything but the management pages", () => {
    const closed = Object.entries(ROUTE_PERMISSIONS)
      .filter(([, roles]) => !canAccessRoute({ role: "VOLUNTEER" }, roles))
      .map(([route]) => route);
    expect(closed).toEqual(["VOLUNTEERS", "ACTIVITIES"]);
  });
});
