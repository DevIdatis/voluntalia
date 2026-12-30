// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent, { UserEvent } from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import client from "./api/axios";
import App from "./App";
import { applyLocaleSettings } from "./i18n";
import { createFakeApi } from "./test/fakeApi";

// jsdom no trae estas funciones, que usan el tema y los componentes de Radix.
vi.stubGlobal("matchMedia", () => ({
  matches: false,
  addEventListener: () => {},
  removeEventListener: () => {},
}));
vi.stubGlobal("ResizeObserver", class {
  observe() {}
  unobserve() {}
  disconnect() {}
});

Element.prototype.hasPointerCapture = () => false;
Element.prototype.scrollIntoView = () => {};

let api: ReturnType<typeof createFakeApi>;
let user: UserEvent;

const open = (path: string) => {
  window.history.pushState({}, "", path);
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  );
};

const signIn = async (email: string, password = "Clave-2026") => {
  await user.type(await screen.findByLabelText("Email"), email);
  await user.type(screen.getByLabelText("Password"), password);
  await user.click(screen.getByRole("button", { name: "Sign In" }));
};

const signInAt = async (path: string, email: string) => {
  open("/login");
  await signIn(email);
  await screen.findByRole("heading", { name: /Welcome to VoluntALIA/ });
  cleanup();
  open(path);
};

beforeEach(() => {
  applyLocaleSettings({ language: "auto", dateFormat: "auto" });
  localStorage.clear();
  sessionStorage.clear();
  api = createFakeApi();
  user = userEvent.setup({ delay: null });
});

afterEach(cleanup);

describe("session", () => {
  it("asks to sign in before showing a protected page", async () => {
    open("/hours");
    expect(await screen.findByRole("button", { name: "Sign In" })).toBeTruthy();
    expect(window.location.pathname).toBe("/login");
    expect(api.requests).toEqual([]);
  });

  it("does not call the API with an empty form", async () => {
    open("/login");
    await user.click(await screen.findByRole("button", { name: "Sign In" }));
    expect(await screen.findByText("Email is required")).toBeTruthy();
    expect(screen.getByText("Password is required")).toBeTruthy();
    expect(api.requests).toEqual([]);
  });

  it("shows the reason when the credentials are wrong", async () => {
    open("/login");
    await signIn("ana@example.com", "otra");
    expect(await screen.findByText("Invalid credentials")).toBeTruthy();
    expect(window.location.pathname).toBe("/login");
    expect(localStorage.getItem("token")).toBeNull();
  });

  it("signs in and out, revoking the session on the server", async () => {
    open("/login");
    await signIn("ana@example.com");
    expect(await screen.findByRole("heading", { name: /Welcome to VoluntALIA/ })).toBeTruthy();
    expect(api.refreshTokens.size).toBe(1);

    await user.click(screen.getByRole("button", { name: "Logout" }));
    await user.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: /log ?out/i }));
    expect(await screen.findByRole("button", { name: "Sign In" })).toBeTruthy();
    expect(api.refreshTokens.size).toBe(0);
    expect(localStorage.getItem("token")).toBeNull();
  });

  it("keeps working when the access token expires", async () => {
    await signInAt("/hours", "lucia@example.com");
    await screen.findByText("Reparto de comida");
    cleanup();
    api.accessTokens.clear();

    open("/hours");
    expect(await screen.findByText("Reparto de comida")).toBeTruthy();
    expect(api.sent("POST /auth/refresh")).toHaveLength(1);
  });

  it("returns to the sign-in page when the session can no longer be renewed", async () => {
    await signInAt("/hours", "lucia@example.com");
    await screen.findByText("Reparto de comida");
    cleanup();
    api.accessTokens.clear();
    api.refreshTokens.clear();

    open("/hours");
    expect(await screen.findByRole("button", { name: "Sign In" })).toBeTruthy();
    expect(screen.getByText("Session expired")).toBeTruthy();
  });

  it("requires replacing the initial password before anything else", async () => {
    open("/login");
    await signIn("nuevo@example.com", "Inicial-2026");
    await user.type(await screen.findByLabelText("Current Password"), "Inicial-2026");
    await user.type(screen.getByLabelText("New Password"), "Propia-2026");
    await user.type(screen.getByLabelText("Confirm New Password"), "Propia-2026");
    await user.click(screen.getByRole("button", { name: "Change Password" }));

    expect(await screen.findByRole("heading", { name: /Welcome to VoluntALIA/ })).toBeTruthy();
    expect(api.sent("PUT /auth/password")).toEqual([
      { current_password: "Inicial-2026", new_password: "Propia-2026" },
    ]);
  });
});

describe("permissions", () => {
  it.each(["/volunteers", "/activities"])("keeps volunteers out of %s", async (path) => {
    await signInAt(path, "lucia@example.com");
    expect(await screen.findByText(/don't have permission/)).toBeTruthy();
  });

  it("shows volunteers only their own menu and hours", async () => {
    await signInAt("/hours", "lucia@example.com");
    await screen.findByText("Reparto de comida");
    expect(screen.queryByRole("link", { name: "Volunteers" })).toBeNull();
    expect(screen.queryByRole("tab", { name: /To Review/ })).toBeNull();
    expect(api.sent("GET /worklog/pending")).toEqual([]);
  });
});

describe("hours", () => {
  it("rejects an incomplete entry and logs a correct one", async () => {
    await signInAt("/hours", "lucia@example.com");
    await user.click(await screen.findByRole("button", { name: "Log Hours" }));
    const dialog = within(await screen.findByRole("dialog"));

    await user.click(dialog.getByRole("button", { name: "Log Hours" }));
    expect(dialog.getByText("Hours is required")).toBeTruthy();
    expect(dialog.getByText("Description is required")).toBeTruthy();
    expect(api.sent("POST /worklog/create")).toEqual([]);

    await user.clear(dialog.getByLabelText("Week"));
    await user.type(dialog.getByLabelText("Week"), "2026-12-23");
    await user.type(dialog.getByLabelText("Hours Worked"), "4.5");
    await user.type(dialog.getByLabelText("Description"), "Clasificar ropa");
    await user.click(dialog.getByRole("button", { name: "Log Hours" }));

    expect(await screen.findByText("Hours Logged")).toBeTruthy();
    expect(await screen.findByText("Clasificar ropa")).toBeTruthy();
    expect(api.sent("POST /worklog/create")).toEqual([
      { week_start: "2026-12-21", hours: 4.5, notes: "Clasificar ropa", activity: null },
    ]);
  });

  it("explains the weekly limit and rejects future weeks", async () => {
    await signInAt("/hours", "lucia@example.com");
    await user.click(await screen.findByRole("button", { name: "Log Hours" }));
    const dialog = within(await screen.findByRole("dialog"));
    const week = dialog.getByLabelText("Week");
    const hours = dialog.getByLabelText("Hours Worked");
    const save = () => user.click(dialog.getByRole("button", { name: "Log Hours" }));
    await user.type(dialog.getByLabelText("Description"), "Clasificar ropa");

    // Esa semana ya tiene 6 horas pendientes
    await user.clear(week);
    await user.type(week, "2026-12-09");
    await user.type(hours, "34.5");
    await save();
    expect(dialog.getByText(/exceed the 34 available/)).toBeTruthy();

    await user.clear(week);
    await user.type(week, "2099-01-05");
    await save();
    expect(dialog.getByText("Future weeks are not allowed")).toBeTruthy();
    expect(api.sent("POST /worklog/create")).toEqual([]);

    await user.clear(week);
    await user.type(week, "2026-12-09");
    await user.clear(hours);
    await user.type(hours, "34");
    await save();
    expect(await screen.findByText("Hours Logged")).toBeTruthy();
    expect(api.sent("POST /worklog/create")).toMatchObject([{ week_start: "2026-12-07", hours: 34 }]);
  });

  it.each([
    ["Approve", "approved"],
    ["Reject", "rejected"],
  ])("lets a coordinator use %s on another person's hours", async (action, status) => {
    await signInAt("/hours?view=pending", "ana@example.com");
    await user.click(
      await screen.findByRole("button", { name: `${action} 6 hours of Lucía Voluntaria` })
    );
    expect(await screen.findByText("No hours waiting for review")).toBeTruthy();
    expect(api.sent("PATCH /worklog/w1/status")).toEqual([{ status }]);
  });
});

describe("restricted documents", () => {
  const upload = async () => {
    await user.click(await screen.findByRole("button", { name: "Upload Resource" }));
    const dialog = within(await screen.findByRole("dialog"));
    const file = new File(["%PDF-1.7"], "Contrato.pdf", { type: "application/pdf" });
    await user.upload(dialog.getByLabelText("File Upload *"), file);
    await user.type(dialog.getByLabelText("Description *"), "Contrato de cesión");
    await user.click(dialog.getByLabelText("Category *"));
    await user.click(await screen.findByRole("option", { name: "Legal" }));
    return dialog;
  };
  const uploads = () =>
    api.requests.filter((r) => r.url.startsWith("/document/upload")).map((r) => r.body.restricted);

  it("does not offer volunteers any way to manage documents", async () => {
    await signInAt("/resources", "lucia@example.com");
    expect(await screen.findByText("Manual.pdf")).toBeTruthy();
    expect(screen.queryByText("Convenio.pdf")).toBeNull();
    expect(screen.queryByRole("button", { name: /Upload|Restrict|Delete/ })).toBeNull();
  });

  it("gives legal its own dashboard and menu", async () => {
    await signInAt("/", "elena@example.com");
    expect(await screen.findByText("Convenio.pdf")).toBeTruthy();
    const links = screen.getAllByRole("link").map((link) => link.getAttribute("href"));
    expect(links).toEqual(["/", "/resources", "/notifications", "/settings"]);
    expect(screen.queryByRole("button", { name: "My Hours" })).toBeNull();
    expect(api.requests.some((r) => /worklog|dashboard|activity/.test(r.url))).toBe(false);
  });

  it.each(["/volunteers", "/activities", "/hours"])("keeps legal out of %s", async (path) => {
    await signInAt(path, "elena@example.com");
    expect(await screen.findByText(/don't have permission/)).toBeTruthy();
  });

  it("only lets legal upload restricted documents", async () => {
    await signInAt("/resources", "elena@example.com");
    const dialog = await upload();
    const checkbox = dialog.getByRole("checkbox", { name: "Restricted" });
    expect(checkbox.getAttribute("aria-checked")).toBe("true");
    expect(checkbox.hasAttribute("disabled")).toBe(true);
    await user.click(dialog.getByRole("button", { name: "Upload Resource" }));

    expect(await screen.findByText("Contrato.pdf")).toBeTruthy();
    expect(uploads()).toEqual(["true"]);
    // Solo puede borrar el suyo, y no decide quién ve los documentos
    expect(screen.getAllByRole("button", { name: /^Delete / })).toHaveLength(1);
    expect(screen.queryByRole("button", { name: /Restrict|restriction/ })).toBeNull();
  });

  it.each([
    [false, "false"],
    [true, "true"],
  ])("lets a coordinator choose when uploading (restricted: %s)", async (restricted, sent) => {
    await signInAt("/resources", "ana@example.com");
    const dialog = await upload();
    if (restricted) await user.click(dialog.getByRole("checkbox", { name: "Restricted" }));
    await user.click(dialog.getByRole("button", { name: "Upload Resource" }));
    expect(await screen.findByText("Contrato.pdf")).toBeTruthy();
    expect(uploads()).toEqual([sent]);
  });

  it("asks a coordinator before making a document visible to everyone", async () => {
    await signInAt("/resources", "ana@example.com");
    const button = { name: "Remove restriction from Convenio.pdf" };
    await user.click(await screen.findByRole("button", button));
    const dialog = within(await screen.findByRole("alertdialog"));
    expect(api.sent("PATCH /document/d2")).toEqual([]);
    await user.click(dialog.getByRole("button", { name: "Make visible to everyone" }));

    expect(await screen.findByRole("button", { name: "Restrict Convenio.pdf" })).toBeTruthy();
    expect(api.sent("PATCH /document/d2")).toEqual([{ restricted: false }]);
  });
});

describe("volunteers", () => {
  const figure = async (label: string) =>
    (await screen.findByText(label)).parentElement.textContent.replace(label, "");

  it("lists every user but counts only volunteers, as the dashboard does", async () => {
    await signInAt("/", "ana@example.com");
    await waitFor(async () => expect(await figure("Active Volunteers")).toBe("2"));
    cleanup();

    open("/volunteers");
    expect(await figure("Total Volunteers")).toBe("3");
    expect(await figure("Active Volunteers")).toBe("2");
    expect(screen.getByText("Ana Coordinadora")).toBeTruthy();
    expect(screen.getByText(/of 5 users/)).toBeTruthy();
  });
});

describe("accounts", () => {
  it.each([
    [undefined, "VOLUNTEER"],
    ["Legal", "LEGAL"],
  ])("creates an account (chosen role: %s)", async (option, role) => {
    await signInAt("/volunteers", "ana@example.com");
    await user.click(await screen.findByRole("button", { name: "Add Volunteer" }));
    const dialog = within(await screen.findByRole("dialog"));
    await user.type(dialog.getByLabelText(/First Name/), "Marta");
    await user.type(dialog.getByLabelText(/Last Name/), "Gil");
    await user.type(dialog.getByLabelText(/Email/), "marta@example.com");
    await user.type(dialog.getByLabelText(/Country/), "España");
    await user.type(dialog.getByLabelText(/Phone/), "+34 600 000 000");
    await user.type(dialog.getByLabelText(/City/), "Madrid");
    if (option) {
      await user.click(dialog.getByLabelText("Role"));
      await user.click(await screen.findByRole("option", { name: option }));
      expect(dialog.getByText(/can see every restricted document/)).toBeTruthy();
    }
    await user.click(dialog.getByRole("button", { name: /^Add/ }));

    expect(await screen.findByText("Volunteer Added")).toBeTruthy();
    expect(api.sent("POST /auth/register")).toMatchObject([{ email: "marta@example.com", role }]);
  });
});

describe("activities", () => {
  it("creates an activity and lists it", async () => {
    await signInAt("/activities", "ana@example.com");
    await user.click(await screen.findByRole("button", { name: "Add Activity" }));
    const dialog = within(await screen.findByRole("dialog"));
    await user.type(dialog.getByLabelText("Activity Name *"), "Huerto urbano");
    await user.type(dialog.getByLabelText("Date *"), "2099-03-01");
    await user.click(dialog.getByRole("button", { name: /create/i }));

    expect(await screen.findByRole("cell", { name: "Huerto urbano" })).toBeTruthy();
    expect(api.sent("POST /activity/create")).toEqual([
      { title: "Huerto urbano", description: "", date: "2099-03-01" },
    ]);
  });

  it("deletes one only after confirming", async () => {
    await signInAt("/activities", "ana@example.com");
    const deleteButton = { name: "Delete Recogida de juguetes" };
    await user.click(await screen.findByRole("button", deleteButton));
    await user.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Cancel" }));
    expect(api.sent("DELETE /activity/a1")).toHaveLength(0);

    await user.click(await screen.findByRole("button", deleteButton));
    await user.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(screen.queryByText("Recogida de juguetes")).toBeNull());
    expect(api.sent("DELETE /activity/a1")).toHaveLength(1);
  });
});

describe("projects", () => {
  const list = (name: string) => screen.findByRole("list", { name });
  const closeDialog = async () =>
    user.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Close" }));

  it("creates one with a person in charge and opens it", async () => {
    await signInAt("/projects", "ana@example.com");
    await screen.findByText("Navidad solidaria");
    await user.click(screen.getByRole("button", { name: "Create Project" }));
    const dialog = within(await screen.findByRole("dialog"));
    const save = dialog.getByRole("button", { name: "Create Project" });

    await user.type(dialog.getByLabelText("Start Date"), "2026-06-01");
    await user.type(dialog.getByLabelText("End Date"), "2026-05-01");
    await user.click(save);
    expect(dialog.getByText("Project name is required")).toBeTruthy();
    expect(dialog.getByText("The end date cannot be before the start date")).toBeTruthy();
    expect(api.sent("POST /project/create")).toEqual([]);

    await user.type(dialog.getByLabelText("Project Name *"), "Navidad solidaria");
    await user.clear(dialog.getByLabelText("End Date"));
    await user.type(dialog.getByPlaceholderText("Search users by name..."), "l");
    await user.click(await dialog.findByRole("option", { name: "Lucía Voluntaria" }));
    await user.click(save);
    expect(await screen.findByText("A project with this name already exists")).toBeTruthy();

    await user.type(dialog.getByLabelText("Project Name *"), " 2");
    await user.click(save);
    await screen.findByRole("link", { name: "All projects" });
    expect(await screen.findByRole("heading", { name: "Navidad solidaria 2" })).toBeTruthy();
    expect(screen.getByText("In charge: Lucía Voluntaria")).toBeTruthy();
    expect(api.sent("POST /project/create")[1]).toEqual({
      name: "Navidad solidaria 2", description: null, status: "planned",
      start_date: "2026-06-01", end_date: null, manager_id: "u2",
    });
  });

  it("does not offer legal as the person in charge", async () => {
    await signInAt("/projects", "ana@example.com");
    await user.click(await screen.findByRole("button", { name: "Create Project" }));
    const dialog = within(await screen.findByRole("dialog"));
    await user.type(dialog.getByPlaceholderText("Search users by name..."), "elena");
    await waitFor(() => expect(api.asked("/users").at(-1)?.name).toBe("elena"));
    expect(await dialog.findByText("No people found.")).toBeTruthy();
    expect(dialog.queryByRole("option")).toBeNull();
  });

  it("lets the person in charge manage people and activities, but not delete the project", async () => {
    await signInAt("/projects", "lucia@example.com");
    expect(screen.queryByText("Huerto urbano")).toBeNull();
    await user.click(await screen.findByRole("link", { name: "Navidad solidaria" }));
    await screen.findByText("Nobody takes part in this project yet.");
    expect(screen.queryByRole("button", { name: "Delete Project" })).toBeNull();

    await user.click(screen.getByRole("button", { name: "Add Participant" }));
    await user.click(await screen.findByRole("option", { name: "Ana Coordinadora" }));
    await waitFor(() => expect(screen.queryByRole("option", { name: "Ana Coordinadora" })).toBeNull());
    await closeDialog();
    await user.click(await screen.findByRole("button", { name: "Add Activity" }));
    await user.click(await screen.findByRole("option", { name: "Recogida de juguetes" }));
    await screen.findByText("No activities found.");
    await closeDialog();

    expect(within(await list("Participants")).getByText("Ana Coordinadora")).toBeTruthy();
    expect(within(await list("Activities")).getByText("Recogida de juguetes")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Remove Ana Coordinadora" }));
    expect(await screen.findByText("Nobody takes part in this project yet.")).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Edit Project" }));
    const dialog = within(await screen.findByRole("dialog"));
    expect(dialog.queryByText("Person in charge")).toBeNull();
    await user.click(dialog.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(api.sent("PUT /project/p1")).toHaveLength(1));
    expect(api.sent("PUT /project/p1")[0]).not.toHaveProperty("manager_id");
  });

  it("only shows the project to those who take part in it", async () => {
    api.projects().find(({ id }) => id === "p2").volunteer_ids.push("u2");
    await signInAt("/projects/p2", "lucia@example.com");
    expect(await screen.findByRole("heading", { name: "Huerto urbano" })).toBeTruthy();
    expect(within(await list("Participants")).getByText("Lucía Voluntaria")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Project|Participant|Activity|Remove/ })).toBeNull();
    cleanup();

    open("/projects/otro");
    expect(await screen.findByText("This project does not exist or you do not take part in it.")).toBeTruthy();
    expect(api.requests.filter(({ url }) => url === "/project/otro")).toHaveLength(1);
  });

  it("deletes one only after confirming", async () => {
    await signInAt("/projects/p2", "ana@example.com");
    await user.click(await screen.findByRole("button", { name: "Delete Project" }));
    const dialog = within(await screen.findByRole("alertdialog"));
    expect(dialog.getByText(/Its activities and hours are kept/)).toBeTruthy();
    await user.click(dialog.getByRole("button", { name: "Delete" }));
    expect(await screen.findByRole("link", { name: "Navidad solidaria" })).toBeTruthy();
    expect(window.location.pathname).toBe("/projects");
    expect(screen.queryByText("Huerto urbano")).toBeNull();
  });

  it("keeps legal out", async () => {
    await signInAt("/projects", "elena@example.com");
    expect(await screen.findByText("You don't have permission to access this page.")).toBeTruthy();
    expect(api.asked("/project")).toEqual([]);
  });
});

describe("preferences", () => {
  const PATH = "/users/me/preferences";

  it("changes the language and the date format of the whole application", async () => {
    await signInAt("/settings", "lucia@example.com");
    await user.click(await screen.findByRole("tab", { name: "Appearance" }));
    await user.click(screen.getByRole("combobox", { name: "Language" }));
    await user.click(await screen.findByRole("option", { name: "Español" }));
    await user.click(screen.getByRole("combobox", { name: "Date Format" }));
    await user.click(await screen.findByRole("option", { name: "DD/MM/YYYY" }));
    await user.click(screen.getByRole("button", { name: "Save Preferences" }));

    expect(await screen.findByRole("heading", { name: "Ajustes" })).toBeTruthy();
    expect(await screen.findByText("Preferencias guardadas")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Guardar preferencias" })).toBeTruthy();
    expect(document.documentElement.lang).toBe("es");
    expect(api.sent(`PUT ${PATH}`)).toEqual([{ language: "es", date_format: "DD/MM/YYYY" }]);

    await user.click(screen.getByRole("link", { name: "Horas" }));
    expect(await screen.findByText("6 horas - Semana del 07/12/2026")).toBeTruthy();
    expect(screen.getByText("Pendiente")).toBeTruthy();

    await user.click(screen.getByRole("link", { name: "Inicio" }));
    expect(await screen.findByText("Pendiente")).toBeTruthy();
  });

  it("applies the settings saved in the account, also at the next sign-in", async () => {
    await signInAt("/hours", "lucia@example.com");
    await screen.findByRole("heading", { name: "Volunteer Hours" });
    cleanup();

    const token = [...api.accessTokens.keys()].pop();
    await client.put(PATH, { language: "es" }, { headers: { Authorization: `Bearer ${token}` } });
    open("/hours");
    expect(await screen.findByRole("heading", { name: "Horas de voluntariado" })).toBeTruthy();

    await user.click(screen.getAllByRole("button", { name: "Salir" })[0]);
    await user.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Salir" }));
    await user.click(await screen.findByRole("button", { name: "Iniciar sesión" }));
    expect(await screen.findByText("El correo es obligatorio")).toBeTruthy();
  });

  it("only offers the notification setting that has an effect", async () => {
    await signInAt("/settings", "lucia@example.com");
    await user.click(await screen.findByRole("tab", { name: "Notifications" }));
    expect(screen.getAllByRole("switch")).toHaveLength(1);
    const email = await screen.findByRole("switch", { name: "Email Notifications", checked: true });
    await waitFor(() => expect(email.hasAttribute("disabled")).toBe(false));
    await user.click(email);
    await user.click(screen.getByRole("button", { name: "Save Preferences" }));
    await waitFor(() => expect(api.sent(`PUT ${PATH}`)).toEqual([{ email_notifications: false }]));
  });
});

describe("long lists", () => {
  const addHours = (count: number) =>
    api.worklog.push(
      ...Array.from({ length: count }, (_, i) => ({
        id: `x${i + 1}`,
        user_id: "u2",
        week_start: "2026-11-02",
        hours: 1,
        notes: `Turno ${i + 1}.`,
        status: "approved",
        activity: null,
      }))
    );

  it("asks for each page and goes back to the first one when searching", async () => {
    addHours(24);
    await signInAt("/hours", "lucia@example.com");
    expect(await screen.findByText("Turno 9.")).toBeTruthy();
    expect(screen.queryByText("Turno 10.")).toBeNull();
    // Las cifras son de todas las páginas
    expect(screen.getByText("Total Hours").parentElement.textContent).toBe("30Total Hours");

    await user.click(screen.getByRole("link", { name: "3" }));
    expect(await screen.findByText("Turno 24.")).toBeTruthy();
    expect(screen.queryByText("Turno 9.")).toBeNull();
    expect(screen.getByRole("link", { name: "3" }).getAttribute("aria-current")).toBe("page");

    await user.type(screen.getByPlaceholderText(/Search hours/), "turno 1.");
    await waitFor(() => expect(screen.queryByRole("navigation", { name: "Pagination" })).toBeNull());
    expect(screen.getByText("Turno 1.")).toBeTruthy();
    expect(screen.queryByText("Turno 2.")).toBeNull();

    const searches = api.asked("/worklog/me").map((params) => params.search).filter(Boolean);
    expect(searches).toEqual(["turno 1."]);
    expect(api.asked("/worklog/me").at(-1)).toMatchObject({ page: 1, page_size: 10 });
  });

  it("does not stay on a page that no longer exists", async () => {
    addHours(10);
    await signInAt("/hours", "lucia@example.com");
    await user.click(await screen.findByRole("link", { name: "2" }));
    await screen.findByText("Turno 10.");

    api.worklog.pop();
    await user.click(screen.getByRole("button", { name: "Log Hours" }));
    api.worklog.pop();
    const dialog = within(await screen.findByRole("dialog"));
    await user.clear(dialog.getByLabelText("Week"));
    await user.type(dialog.getByLabelText("Week"), "2026-12-23");
    await user.type(dialog.getByLabelText("Hours Worked"), "1");
    await user.type(dialog.getByLabelText("Description"), "Nueva");
    await user.click(dialog.getByRole("button", { name: "Log Hours" }));
    expect(await screen.findByText("Nueva")).toBeTruthy();
    expect(screen.getByText("Turno 1.")).toBeTruthy();
  });

  it("filters people on the server and can clear the filters", async () => {
    await signInAt("/volunteers", "ana@example.com");
    await user.type(await screen.findByPlaceholderText(/Search volunteers/), "voluntari");
    expect(await screen.findByText(/of 3 users/)).toBeTruthy();
    await user.click(screen.getByRole("combobox"));
    await user.click(await screen.findByRole("option", { name: "Inactive" }));
    expect(await screen.findByText(/of 1 users/)).toBeTruthy();
    expect(api.asked("/users").at(-1)).toMatchObject({ search: "voluntari", status: "inactive", page: 1 });

    await user.click(screen.getByRole("button", { name: "Clear Filters" }));
    expect(await screen.findByText(/of 5 users/)).toBeTruthy();
  });

  it("counts the unread notifications of every page", async () => {
    api.notifications.push(
      ...Array.from({ length: 12 }, (_, i) => ({
        id: `n${i + 1}`,
        user_id: "u2",
        message: `Aviso ${i + 1}.`,
        is_read: i === 0,
        created_at: "2026-12-01T10:00:00.000Z",
        sender_name: "Ana Coordinadora",
      }))
    );
    await signInAt("/notifications", "lucia@example.com");
    expect(await screen.findByText(/11 unread/)).toBeTruthy();
    expect(screen.queryByText("Aviso 11.")).toBeNull();
    await user.click(screen.getByRole("link", { name: "Go to next page" }));
    expect(await screen.findByText("Aviso 11.")).toBeTruthy();
    expect(screen.queryByText("Aviso 10.")).toBeNull();
  });

  it("sends a notification to the people found by name", async () => {
    await signInAt("/notifications", "ana@example.com");
    await user.click(await screen.findByRole("button", { name: "Create Notification" }));
    const dialog = within(await screen.findByRole("dialog"));
    await user.type(dialog.getByLabelText("Message *"), "Hola");
    await user.click(dialog.getByLabelText("Recipients"));
    await user.click(await screen.findByRole("option", { name: "Specific Users" }));

    const search = dialog.getByPlaceholderText("Search users by name...");
    // El tercero que coincide está desactivado
    await user.type(search, "voluntari");
    expect(await dialog.findByRole("button", { name: /Nuevo Voluntario/ })).toBeTruthy();
    expect(dialog.queryByRole("button", { name: /Antiguo/ })).toBeNull();
    await user.click(dialog.getByRole("button", { name: /Lucía Voluntaria/ }));
    await user.type(search, "nadie");
    expect(await dialog.findByText("No users found")).toBeTruthy();
    // Sigue elegida aunque ya no salga en la búsqueda
    expect(dialog.getByText("Lucía Voluntaria")).toBeTruthy();

    await user.click(dialog.getByRole("button", { name: "Send Notification" }));
    await waitFor(() =>
      expect(api.sent("POST /notification/send")).toEqual([{ message: "Hola", receiver_id: "u2" }])
    );
  });
});
