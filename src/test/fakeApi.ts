import { AxiosError, InternalAxiosRequestConfig } from "axios";
import api from "@/api/axios";
import { weekStartOf } from "@/lib/weeklyHours";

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

interface FakeDocument {
  id: string;
  user_id: string;
  filename: string;
  description: string;
  restricted: boolean;
}

interface FakeNotification {
  id: string;
  user_id: string;
  message: string;
  is_read: boolean;
  created_at: string;
  sender_name: string;
}

interface FakeProject {
  id: string;
  name: string;
  description: string | null;
  status: string;
  start_date: string | null;
  end_date: string | null;
  manager_id: string | null;
  volunteer_ids: string[];
  activity_ids: string[];
}

interface Request {
  method: string;
  url: string;
  body: Record<string, unknown> | undefined;
  /** Filtros y página de un listado. */
  params: Record<string, unknown>;
}

type Reply = [status: number, data: unknown];

const NOT_FOUND: Reply = [404, { error: "Not found" }];

/** Como la API: 20 por página si no se pide otra cosa, y la última si la pedida no existe. */
const paginate = <T>(list: T[], params: Request["params"]) => {
  const page_size = Number(params.page_size ?? 20);
  const total_pages = Math.max(1, Math.ceil(list.length / page_size));
  const page = Math.min(Number(params.page ?? 1), total_pages);
  return {
    items: list.slice((page - 1) * page_size, page * page_size),
    pagination: { page, page_size, total: list.length, total_pages },
  };
};

const includes = (search: unknown, ...texts: string[]) =>
  !search || texts.some((text) => text.toLowerCase().includes(String(search).toLowerCase()));

const sumHours = (entries: FakeEntry[]) => entries.reduce((sum, entry) => sum + entry.hours, 0);

export const createFakeApi = () => {
  const users: FakeUser[] = [
    { id: "u1", name: "Ana Coordinadora", email: "ana@example.com", role: "COORDINATOR", password: "Clave-2026", must_change_password: false, is_active: true },
    { id: "u2", name: "Lucía Voluntaria", email: "lucia@example.com", role: "VOLUNTEER", password: "Clave-2026", must_change_password: false, is_active: true },
    { id: "u3", name: "Nuevo Voluntario", email: "nuevo@example.com", role: "VOLUNTEER", password: "Inicial-2026", must_change_password: true, is_active: true },
    { id: "u5", name: "Elena Legal", email: "elena@example.com", role: "LEGAL", password: "Clave-2026", must_change_password: false, is_active: true },
    { id: "u4", name: "Antiguo Voluntario", email: "antiguo@example.com", role: "VOLUNTEER", password: "Clave-2026", must_change_password: false, is_active: false },
  ];
  const worklog: FakeEntry[] = [
    { id: "w1", user_id: "u2", week_start: "2026-12-07", hours: 6, notes: "Reparto de comida", status: "pending", activity: null },
  ];
  let activities = [
    { id: "a1", title: "Recogida de juguetes", description: "Campaña de Navidad", date: "2099-01-05", created_name: "Ana Coordinadora", total_volunteers: 0, volunteers: [] },
  ];
  let documents: FakeDocument[] = [
    { id: "d1", user_id: "u1", filename: "Manual.pdf", description: "Para todos", restricted: false },
    { id: "d2", user_id: "u1", filename: "Convenio.pdf", description: "Con el ayuntamiento", restricted: true },
  ];
  const notifications: FakeNotification[] = [];
  let projects: FakeProject[] = [
    { id: "p1", name: "Navidad solidaria", description: "Juguetes y alimentos", status: "active", start_date: "2026-12-01", end_date: null, manager_id: "u2", volunteer_ids: [], activity_ids: [] },
    { id: "p2", name: "Huerto urbano", description: null, status: "planned", start_date: null, end_date: null, manager_id: null, volunteer_ids: [], activity_ids: [] },
  ];
  const requests: Request[] = [];
  /** Tokens aceptados y de quién son. Vaciarlo equivale a que caduquen. */
  const accessTokens = new Map<string, FakeUser>();
  const refreshTokens = new Map<string, FakeUser>();
  const preferences: Record<string, Record<string, unknown>> = {};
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

  const hoursSummary = (userId: string) => {
    const own = worklog.filter((entry) => entry.user_id === userId);
    const withStatus = (status: string) => sumHours(own.filter((entry) => entry.status === status));
    return {
      entries: own.length,
      total_hours: withStatus("approved") + withStatus("pending"),
      approved_hours: withStatus("approved"),
      pending_hours: withStatus("pending"),
      hours_this_month: 0,
    };
  };

  const visibleDocuments = (user: FakeUser, search: unknown) =>
    documents.filter(
      (item) =>
        (!item.restricted || user.role !== "VOLUNTEER") && includes(search, item.filename, item.description)
    );

  const publicDocument = (document: FakeDocument) => ({
    ...document,
    mimetype: "application/pdf",
    type: "document",
    format: "pdf",
    size: "1024",
    downloads: 0,
    tags: "[]",
    category_id: "c1",
    resource_type_id: "t1",
    created_at: "2026-12-01T10:00:00.000Z",
  });

  const person = (id: string) => {
    const found = users.find((u) => u.id === id);
    return found ? { id: found.id, name: found.name } : null;
  };

  const handleProject = ({ method, url, body, params }: Request, user: FakeUser): Reply => {
    const isCoordinator = user.role === "COORDINATOR";
    if (user.role === "LEGAL") return [403, { error: "Forbidden" }];
    const canManage = (project: FakeProject) => isCoordinator || project.manager_id === user.id;
    const canSee = (project: FakeProject) => canManage(project) || project.volunteer_ids.includes(user.id);
    const publicProject = ({ manager_id, volunteer_ids, activity_ids, ...project }: FakeProject) => ({
      ...project,
      manager: manager_id && person(manager_id),
      total_volunteers: volunteer_ids.length,
      total_activities: activity_ids.length,
      can_manage: isCoordinator || manager_id === user.id,
      approved_hours: 3.5,
      pending_hours: 1,
    });

    if (url === "/project") {
      const found = projects.filter(
        (item) =>
          canSee(item) && includes(params.search, item.name) && (!params.status || item.status === params.status)
      );
      const { items, pagination } = paginate(found, params);
      return [200, { projects: items.map(publicProject), pagination }];
    }
    if (url === "/project/create") {
      if (!isCoordinator) return [403, { error: "Forbidden" }];
      if (projects.some((item) => item.name === body.name)) {
        return [409, { error: "A project with this name already exists" }];
      }
      const created = { ...body, id: `p${projects.length + 1}`, volunteer_ids: [], activity_ids: [] } as unknown as FakeProject;
      projects = [created, ...projects];
      return [201, { project: publicProject(created) }];
    }

    const [, , id, kind, target] = url.split("/");
    const project = projects.find((item) => item.id === id);
    if (!project || !canSee(project)) return [404, { error: "Project not found" }];
    if (method === "GET" && !kind) return [200, { project: publicProject(project) }];
    if ((method !== "GET" || target) && !canManage(project)) return [403, { error: "Forbidden" }];

    if (!kind) {
      if (method === "PUT") Object.assign(project, body);
      else if (isCoordinator) projects = projects.filter((item) => item !== project);
      else return [403, { error: "Forbidden" }];
      return method === "PUT" ? [200, { project: publicProject(project) }] : [200, { ok: true }];
    }

    const key = kind === "volunteers" ? "volunteer_ids" : "activity_ids";
    if (method === "POST") project[key] = [...project[key], String(body.volunteer_id ?? body.activity_id)];
    if (method === "DELETE") project[key] = project[key].filter((item) => item !== target);
    if (method !== "GET") return [200, { ok: true }];

    const all =
      kind === "volunteers"
        ? users.filter((u) => u.is_active && u.role !== "LEGAL").map((u) => person(u.id))
        : activities.map((item) => ({ ...item, name: item.title }));
    const found = all.filter(
      (item) => project[key].includes(item.id) === (target !== "available") && includes(params.search, item.name)
    );
    const { items, pagination } = paginate(found, params);
    return [200, { [kind]: items, pagination }];
  };

  const handle = ({ method, url, body, params }: Request, token: string): Reply => {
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
    if (url === "/users/me/preferences") {
      const defaults = { email_notifications: true, language: "auto", date_format: "auto" };
      preferences[user.id] = { ...defaults, ...preferences[user.id], ...body };
      return [200, { preferences: preferences[user.id] }];
    }
    if (route === "GET /activity") {
      const from = String(params.upcoming_from ?? "");
      const found = activities.filter(
        (item) => includes(params.search, item.title, item.description) && item.date >= from
      );
      const { items, pagination } = paginate(found, params);
      return [200, { activities: items, pagination }];
    }
    if (route === "GET /activity/summary") {
      return [200, { summary: { total: activities.length, upcoming: activities.length } }];
    }
    if (url.startsWith("/project")) return handleProject({ method, url, body, params }, user);
    if (route === "GET /notification") {
      const { items, pagination } = paginate(notifications.filter((item) => item.user_id === user.id), params);
      const unread = notifications.filter((item) => item.user_id === user.id && !item.is_read).length;
      return [200, { data: items, pagination, unread }];
    }
    if (route === "GET /document/categories") return [200, { categories: [{ id: "c1", name: "Legal" }] }];
    if (route === "GET /document/types") return [200, { types: [{ id: "t1", name: "document" }] }];
    if (route === "GET /document") {
      const found = visibleDocuments(user, params.search).filter(
        (item) => params.restricted === undefined || item.restricted === params.restricted
      );
      const { items, pagination } = paginate(found, params);
      return [200, { documents: items.map(publicDocument), pagination }];
    }
    if (route === "GET /document/summary") {
      const found = visibleDocuments(user, params.search);
      const restricted = found.filter((item) => item.restricted).length;
      const by_type = [{ resource_type_id: "t1", total: found.length }];
      return [200, { summary: { total: found.length, restricted, downloads: 0, by_type } }];
    }
    if (method === "POST" && url.startsWith("/document/upload") && user.role !== "VOLUNTEER") {
      if (user.role === "LEGAL" && body.restricted === "false") {
        return [403, { error: "You can only upload restricted documents" }];
      }
      const document = {
        id: `d${documents.length + 1}`,
        user_id: user.id,
        filename: `${body.title}.pdf`,
        description: String(body.description),
        restricted: body.restricted ? body.restricted === "true" : user.role === "LEGAL",
      };
      documents = [document, ...documents];
      return [201, { document: publicDocument(document) }];
    }
    if (route === "GET /worklog/me") {
      const found = worklog.filter(
        (entry) =>
          entry.user_id === user.id &&
          includes(params.search, entry.notes) &&
          (!params.status || entry.status === params.status)
      );
      const { items, pagination } = paginate(found, params);
      return [200, { worklog: items.map(publicEntry), pagination }];
    }
    if (route === "GET /worklog/me/summary") {
      return [200, { summary: hoursSummary(user.id) }];
    }
    if (route === "GET /worklog/me/week") {
      const week_start = weekStartOf(String(params.date));
      const counted = worklog.filter(
        (entry) => entry.user_id === user.id && entry.status !== "rejected" && entry.week_start === week_start
      );
      return [200, { week: { week_start, hours: sumHours(counted) } }];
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
    if (route === "POST /auth/register") {
      const created = {
        id: `u${users.length + 1}`,
        name: String(body.name),
        email: String(body.email),
        role: String(body.role ?? "VOLUNTEER"),
        password: String(body.password),
        must_change_password: true,
        is_active: true,
      };
      users.push(created);
      return [201, { user: publicUser(created) }];
    }
    if (route === "GET /skill") return [200, { skills: [] }];
    if (route === "GET /users") {
      const found = users.filter(
        (u) =>
          includes(params.search, u.name, u.email) &&
          includes(params.name, u.name) &&
          (!params.role || u.role === params.role) &&
          (!params.status || u.is_active === (params.status === "active"))
      );
      const { items, pagination } = paginate(found, params);
      return [200, { users: items.map(publicUser), pagination }];
    }
    if (route === "GET /users/summary") {
      const volunteers = users.filter((u) => u.role === "VOLUNTEER");
      const active = volunteers.filter((u) => u.is_active).length;
      return [200, { summary: { total: volunteers.length, active, new_this_month: 0, join_years: [2025] } }];
    }
    if (route === "POST /notification/send") return [201, { ok: true }];
    if (route === "GET /worklog/pending") {
      const pending = paginate(worklog.filter((entry) => entry.status === "pending"), params);
      return [200, {
        pagination: pending.pagination,
        worklog: pending.items.map((entry) => ({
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
    const restriction = /^PATCH \/document\/(\w+)$/.exec(route);
    if (restriction) {
      const document = documents.find((item) => item.id === restriction[1]);
      if (!document) return NOT_FOUND;
      document.restricted = body.restricted === true;
      return [200, { document: publicDocument(document) }];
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
      body:
        config.data instanceof FormData
          ? Object.fromEntries(config.data.entries())
          : config.data && JSON.parse(config.data),
      params: config.params ?? {},
    };
    requests.push(request);
    const token = String(config.headers.Authorization ?? "").replace("Bearer ", "");
    const [status, data] = handle(request, token);
    const response = { status, data, config, statusText: "", headers: {} };
    if (status < 400) return response;
    throw new AxiosError("failed", undefined, config, null, response);
  };

  return {
    /** Datos guardados, para preparar una prueba. */
    worklog,
    notifications,
    projects: () => projects,
    requests,
    accessTokens,
    refreshTokens,
    /** Parámetros con los que se ha pedido un listado. */
    asked: (url: string) =>
      requests.filter((r) => r.method === "GET" && r.url === url).map((r) => r.params),
    /** Cuerpos enviados a una ruta, p. ej. sent("POST /worklog/create"). */
    sent: (route: string) =>
      requests.filter((r) => `${r.method} ${r.url}` === route).map((r) => r.body),
  };
};
