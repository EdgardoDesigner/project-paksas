import type { IncomingMessage } from "http";
import { api, convexClient } from "./convexServer";

export type ServerUser = {
  id: string;
  name: string;
  email: string;
  identifier: string;
  role: "siswa" | "guru" | "admin";
};

export async function getRequestUser(request: IncomingMessage): Promise<ServerUser | null> {
  const token = (request as IncomingMessage & { cookies?: Record<string, string> }).cookies?.sinbar_session;
  if (!token) return null;
  try {
    return await convexClient.query(api.auth.session, { token }) as ServerUser | null;
  } catch {
    return null;
  }
}

export function homeForRole(role: ServerUser["role"]) {
  return role === "guru" ? "/" : role === "admin" ? "/admin" : "/siswa";
}

export function loginLocation(next: string) {
  return `/login?next=${encodeURIComponent(next)}`;
}
