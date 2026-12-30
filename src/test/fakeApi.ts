import { AxiosError, InternalAxiosRequestConfig } from "axios";
import api from "@/api/axios";

/**
 * API en memoria con las rutas que usan las pruebas de flujos. Responde como la real:
 * en snake_case, con sus códigos y sin dar a un voluntario lo que es de coordinadores.
 */
interface FakeUser {
  id: string;
  name: string;
  email: string;
  role: string;
  password: string;
  must_change_password: boolean;
  is_active: boolean;
}

interface FakeEntry {
  id: string;
  user_id: string;
  week_start: string;
  hours: number;
  notes: string;
  status: string;
  activity: null;
}

interface Request {
  method: string;
  url: string;
  body: Record<string, unknown> | undefined;
}

type Reply = [status: number, data: unknown];

const NOT_FOUND: Reply = [404, { error: "Not found" }];

export const createFakeApi = () => {
  const users: FakeUser[] = [
    { id: "u1", name: "Ana Coordinadora", email: "ana@example.com", role: "COORDINATOR", password: "Clave-2026", must_change_password: false, is_active: true },
    { id: "u2", name: "Lucía Voluntaria", email: "lucia@example.com", role: "VOLUNTEER", password: "Clave-2026", must_change_password: false, is_active: true },
    { id: "u3", name: "Nuevo Voluntario", email: "nuevo@example.com", role: "VOLUNTEER", password: "Inicial-2026", must_change_password: true, is_active: true },
    { id: "u4", name: "Antiguo Voluntario", email: "antiguo@example.com", role: "VOLUNTEER", password: "Clave-2026", must_change_password: false, is_active: false },
  ];
  const worklog: FakeEntry[] = [
    { id: "w1", user_id: "u2", week_start: "2026-12-07", hours: 6, notes: "Reparto de comida", status: "pending", activity: null },
  ];
  let activities = [
    { id: "a1", title: "Recogida de juguetes", description: "Campaña de Navidad", date: "2099-01-05", created_name: "Ana Coordinadora", total_volunteers: 0, volunteers: [] },
  ];
  const requests: Request[] = [];
  /** Tokens aceptados y de quién son. Vaciarlo equivale a que caduquen. */
  const accessTokens = new Map<string, FakeUser>();
  const refreshTokens = new Map<string, FakeUser>();
  let sequence = 0;

  const openSession = (user: FakeUser) => {
    sequence += 1;
    const tokens = { accessToken: `access-${sequence}`, refreshToken: `refresh-${sequence}` };
    accessTokens.set(tokens.accessToken, user);
    refreshTokens.set(tokens.refreshToken, user);
    return tokens;
  };

  const publicUser = ({ password: _password, ...user }: FakeUser) => ({
    ...user,
    created_at: "2025-01-15T10:00:00.000Z",
    skills: [],
    volunteerActivities: [],
  });

  const publicEntry = ({ user_id: _userId, ...entry }: FakeEntry) => entry;

  const handle = ({ method, url, body }: Request, token: string): Reply => {
    const route = `${method} ${url}`;

    if (route === "POST /auth/login") {
      const found = users.find((u) => u.email === body.email && u.password === body.password);
      return found
        ? [200, { ...openSession(found), user: publicUser(found) }]
        : [401, { error: "Invalid credentials" }];
    }
    if (route === "POST /auth/refresh") {
      const owner = refreshTokens.get(String(body.refresh_token));
      if (!owner) return [401, { error: "Invalid or expired refresh token" }];
      refreshTokens.delete(String(body.refresh_token));
      return [200, openSession(owner)];
    }
    if (route === "POST /auth/logout") {
      refreshTokens.delete(String(body.refresh_token));
      return [200, { ok: true }];
    }

    const user = accessTokens.get(token);
    if (!user) return [401, { error: "Invalid or expired token" }];

    if (route === "PUT /auth/password") {
      if (body.current_password !== user.password) {
        return [400, { error: "Current password is incorrect", code: "INVALID_CURRENT_PASSWORD" }];
      }
      user.password = String(body.new_password);
      user.must_change_password = false;
      return [200, openSession(user)];
    }
    if (user.must_change_password) {
      return [403, { error: "You must change your password", code: "PASSWORD_CHANGE_REQUIRED" }];
    }

    if (route === "GET /auth/me") return [200, { user: publicUser(user) }];
    if (route === "GET /activity") return [200, { activities }];
    if (route === "GET /worklog/me") {
      return [200, { worklog: worklog.filter((entry) => entry.user_id === user.id).map(publicEntry) }];
    }
    if (route === "POST /worklog/create") {
      const entry = {
        id: `w${worklog.length + 1}`,
        user_id: user.id,
        week_start: String(body.week_start),
        hours: Number(body.hours),
        notes: String(body.notes),
        status: "pending",
        activity: null,
      };
      worklog.unshift(entry);
      return [201, { worklog: publicEntry(entry) }];
    }

    if (user.role !== "COORDINATOR") return [403, { error: "Forbidden" }];

    if (route === "GET /dashboard/stats") {
      const active = users.filter((u) => u.role === "VOLUNTEER" && u.is_active);
      return [200, { totalVolunteers: active.length, activeActivities: activities.length, hoursThisMonth: 6 }];
    }
    if (route === "GET /users") return [200, { users: users.map(publicUser) }];
    if (route === "GET /worklog/pending") {
      const pending = worklog.filter((entry) => entry.status === "pending");
      return [200, {
        worklog: pending.map((entry) => ({
          ...publicEntry(entry),
          user: { id: entry.user_id, name: users.find((u) => u.id === entry.user_id).name },
        })),
      }];
    }
    const review = /^PATCH \/worklog\/(\w+)\/status$/.exec(route);
    if (review) {
      const entry = worklog.find((item) => item.id === review[1]);
      if (!entry) return NOT_FOUND;
      entry.status = String(body.status);
      return [200, { ok: true }];
    }
    if (route === "POST /activity/create") {
      const activity = {
        id: `a${activities.length + 1}`,
        title: String(body.title),
        description: String(body.description),
        date: String(body.date),
        created_name: user.name,
        total_volunteers: 0,
        volunteers: [],
      };
      activities = [activity, ...activities];
      return [201, { activity }];
    }
    const removal = /^DELETE \/activity\/(\w+)$/.exec(route);
    if (removal) {
      activities = activities.filter((item) => item.id !== removal[1]);
      return [200, { ok: true }];
    }
    return NOT_FOUND;
  };

  api.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
    const request = {
      method: config.method.toUpperCase(),
      url: config.url,
      body: config.data ? JSON.parse(config.data) : undefined,
    };
    requests.push(request);
    const token = String(config.headers.Authorization ?? "").replace("Bearer ", "");
    const [status, data] = handle(request, token);
    const response = { status, data, config, statusText: "", headers: {} };
    if (status < 400) return response;
    throw new AxiosError("failed", undefined, config, null, response);
  };

  return {
    requests,
    accessTokens,
    refreshTokens,
    /** Cuerpos enviados a una ruta, p. ej. sent("POST /worklog/create"). */
    sent: (route: string) =>
      requests.filter((r) => `${r.method} ${r.url}` === route).map((r) => r.body),
  };
};
