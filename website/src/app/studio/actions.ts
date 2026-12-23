"use server";

import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { parseDestination } from "@/lib/short-link";
import { studioConfig } from "@/server/config";
import { createLink, createProject, deleteLink, deleteProject, setLinkActive } from "@/server/links";
import { requireOwner } from "@/server/owner";
import { createRateLimit } from "@/server/rate-limit";
import { createSession, passwordMatches, SESSION_COOKIE, SESSION_SECONDS } from "@/server/session";
import { clientIp } from "@/server/visit";

export type FormState = { error?: string; done?: number };

const mayTryPassword = createRateLimit(10, 15 * 60 * 1000);

const text = (form: FormData, name: string, max = 200) => {
  const value = form.get(name);
  return typeof value === "string" ? value.trim().slice(0, max) : "";
};

const recordId = (form: FormData, name: string) => {
  const value = text(form, name);
  if (!/^\d{1,18}$/.test(value)) throw new Error(`Bad ${name}`);
  return value;
};

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const config = studioConfig();
  if (!config) return { error: "The studio is not set up on this server." };
  if (!mayTryPassword(clientIp(await headers()))) return { error: "Too many tries. Wait 15 minutes." };
  const attempt = form.get("password");
  if (typeof attempt !== "string" || !passwordMatches(attempt, config)) return { error: "Wrong password." };
  (await cookies()).set(SESSION_COOKIE, createSession(config), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: SESSION_SECONDS,
    path: "/",
  });
  redirect("/studio/links");
}

export async function signOut(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/studio/login");
}

export async function addProject(_: FormState, form: FormData): Promise<FormState> {
  await requireOwner();
  const name = text(form, "name", 80);
  if (!name) return { error: "Give the project a name." };
  redirect(`/studio/links/${await createProject(name)}`);
}

export async function removeProject(form: FormData): Promise<void> {
  await requireOwner();
  await deleteProject(recordId(form, "project"));
  redirect("/studio/links");
}

export async function addLink(_: FormState, form: FormData): Promise<FormState> {
  await requireOwner();
  const projectId = recordId(form, "project");
  const destination = parseDestination(text(form, "destination", 4096));
  if (!destination) return { error: "That isn't a web address I can send people to." };
  const result = await createLink({
    projectId,
    destination,
    label: text(form, "label", 80),
    slug: text(form, "slug"),
  });
  if (result === "taken") return { error: "That short address is already in use. Pick another." };
  revalidatePath(`/studio/links/${projectId}`);
  return { done: Date.now() };
}

export async function toggleLink(form: FormData): Promise<void> {
  await requireOwner();
  await setLinkActive(recordId(form, "link"), form.get("active") === "true");
  revalidatePath("/studio/links/[id]", "page");
}

export async function removeLink(form: FormData): Promise<void> {
  await requireOwner();
  await deleteLink(recordId(form, "link"));
  revalidatePath("/studio/links/[id]", "page");
}
