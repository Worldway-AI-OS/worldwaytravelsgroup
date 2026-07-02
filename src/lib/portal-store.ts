// Demo portal store (localStorage). Replace with Lovable Cloud when enabled.
export type Role = "b2c" | "b2b" | "agent" | "admin" | "super_admin";
export type PortalUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
  provider: "email" | "google" | "apple" | "facebook";
  createdAt: string;
};

const USERS_KEY = "wwtg:users";
const SESSION_KEY = "wwtg:session";

function read<T>(k: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try { return JSON.parse(localStorage.getItem(k) || "") as T; } catch { return fallback; }
}
function write(k: string, v: unknown) {
  if (typeof window === "undefined") return;
  localStorage.setItem(k, JSON.stringify(v));
}

function seed(): PortalUser[] {
  const existing = read<PortalUser[] | null>(USERS_KEY, null);
  if (existing && existing.length) return existing;
  const seeded: PortalUser[] = [
    { id: "u_super", email: "super@worldwaytravelsgroup.com", name: "Super Admin", role: "super_admin", provider: "email", createdAt: new Date().toISOString() },
    { id: "u_admin", email: "admin@worldwaytravelsgroup.com", name: "Admin", role: "admin", provider: "email", createdAt: new Date().toISOString() },
    { id: "u_agent", email: "agent@worldwaytravelsgroup.com", name: "Amelia Agent", role: "agent", provider: "email", createdAt: new Date().toISOString() },
    { id: "u_b2c", email: "client@worldwaytravelsgroup.com", name: "B2C Guest", role: "b2c", provider: "email", createdAt: new Date().toISOString() },
    { id: "u_b2b", email: "corp@worldwaytravelsgroup.com", name: "Corporate B2B", role: "b2b", provider: "email", createdAt: new Date().toISOString() },
  ];
  write(USERS_KEY, seeded);
  return seeded;
}

export const portal = {
  users(): PortalUser[] { return seed(); },
  session(): PortalUser | null { return read<PortalUser | null>(SESSION_KEY, null); },
  signOut() { write(SESSION_KEY, null); },
  signIn(email: string): PortalUser | null {
    const u = seed().find((x) => x.email.toLowerCase() === email.toLowerCase());
    if (u) write(SESSION_KEY, u);
    return u ?? null;
  },
  signUp(input: { email: string; name: string; role: Role; provider?: PortalUser["provider"] }): PortalUser {
    const users = seed();
    const existing = users.find((x) => x.email.toLowerCase() === input.email.toLowerCase());
    if (existing) { write(SESSION_KEY, existing); return existing; }
    const u: PortalUser = {
      id: `u_${Math.random().toString(36).slice(2, 9)}`,
      email: input.email, name: input.name, role: input.role,
      provider: input.provider ?? "email",
      createdAt: new Date().toISOString(),
    };
    users.push(u);
    write(USERS_KEY, users);
    write(SESSION_KEY, u);
    return u;
  },
  updateRole(id: string, role: Role) {
    const users = seed().map((u) => (u.id === id ? { ...u, role } : u));
    write(USERS_KEY, users);
  },
  remove(id: string) {
    write(USERS_KEY, seed().filter((u) => u.id !== id));
  },
};