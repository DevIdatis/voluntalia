// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent, { UserEvent } from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import App from "./App";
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

    await user.clear(dialog.getByLabelText("Week Start Date"));
    await user.type(dialog.getByLabelText("Week Start Date"), "2026-12-28");
    await user.type(dialog.getByLabelText("Hours Worked"), "4.5");
    await user.type(dialog.getByLabelText("Description"), "Clasificar ropa");
    await user.click(dialog.getByRole("button", { name: "Log Hours" }));

    expect(await screen.findByText("Hours Logged")).toBeTruthy();
    expect(await screen.findByText("Clasificar ropa")).toBeTruthy();
    expect(api.sent("POST /worklog/create")).toEqual([
      { week_start: "2026-12-28", hours: 4.5, notes: "Clasificar ropa", activity: null },
    ]);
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
    expect(screen.getByText(/of 4 users/)).toBeTruthy();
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
