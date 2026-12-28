import { beforeEach, describe, expect, it, vi } from "vitest";
import { AxiosError, InternalAxiosRequestConfig } from "axios";

class MemoryStorage {
  private items = new Map<string, string>();
  getItem = (key: string) => this.items.get(key) ?? null;
  setItem = (key: string, value: string) => void this.items.set(key, String(value));
  removeItem = (key: string) => void this.items.delete(key);
  clear = () => this.items.clear();
}
vi.stubGlobal("localStorage", new MemoryStorage());
vi.stubGlobal("sessionStorage", new MemoryStorage());

const { default: api } = await import("./axios");
const { getAccessToken, getStoredUser, onSessionExpired, saveSession } = await import("@/lib/session");

const auth = {
  accessToken: "old",
  refreshToken: "refresh",
  user: { id: "1", name: "Ana" },
} as Parameters<typeof saveSession>[0];

const calls: InternalAxiosRequestConfig[] = [];
let refreshStatus: number | "offline";

// API simulada: solo acepta el token "new"
api.defaults.adapter = async (config) => {
  calls.push({ ...config });
  const reply = (status: number, data: unknown) => {
    const response = { status, data, config, statusText: "", headers: {} };
    if (status < 400) return response;
    throw new AxiosError("failed", undefined, config, null, response);
  };
  if (config.url === "/auth/refresh") {
    if (refreshStatus === "offline") throw new AxiosError("Network Error", undefined, config);
    return reply(refreshStatus, { accessToken: "new" });
  }
  if (config.url === "/auth/login") return reply(401, { error: "Invalid credentials" });
  return config.headers.Authorization === "Bearer new"
    ? reply(200, { user_name: "Ana" })
    : reply(401, { error: "Invalid or expired token" });
};

const refreshCalls = () => calls.filter((call) => call.url === "/auth/refresh").length;

describe("expired access token", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    calls.length = 0;
    refreshStatus = 200;
    saveSession(auth);
  });

  it("renews it once for simultaneous requests and repeats them", async () => {
    const responses = await Promise.all([api.get("/a"), api.get("/b"), api.post("/c", { someKey: 1 })]);
    expect(responses.map((r) => r.data)).toEqual(Array(3).fill({ userName: "Ana" }));
    expect(refreshCalls()).toBe(1);
    expect(getAccessToken()).toBe("new");
    expect(calls.filter((call) => call.url === "/c").map((call) => call.data)).toEqual([
      '{"some_key":1}',
      '{"some_key":1}',
    ]);
  });

  it("ends the session when the refresh token is rejected", async () => {
    const listener = vi.fn();
    const stop = onSessionExpired(listener);
    refreshStatus = 401;
    await expect(Promise.all([api.get("/a"), api.get("/b")])).rejects.toThrow();
    await Promise.allSettled([api.get("/a")]);
    stop();
    expect(listener).toHaveBeenCalledTimes(1);
    expect(getAccessToken()).toBeNull();
    expect(getStoredUser()).toBeNull();
  });

  it("keeps the session when there is no connection", async () => {
    refreshStatus = "offline";
    await expect(api.get("/a")).rejects.toThrow();
    expect(getAccessToken()).toBe("old");
  });

  it("does not renew after a failed login", async () => {
    await expect(api.post("/auth/login", {})).rejects.toThrow();
    expect(refreshCalls()).toBe(0);
  });

  it("keeps a session that is not remembered out of localStorage", async () => {
    saveSession(auth, false);
    await api.get("/a");
    expect(localStorage.getItem("token")).toBeNull();
    expect(sessionStorage.getItem("token")).toBe("new");
  });
});
