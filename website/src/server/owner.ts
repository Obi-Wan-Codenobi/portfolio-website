import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { studioConfig } from "./config";
import { SESSION_COOKIE, sessionIsValid } from "./session";

export async function isOwner(): Promise<boolean> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const config = studioConfig();
  return config !== null && sessionIsValid(token, config);
}

export async function requireOwner(): Promise<void> {
  if (!(await isOwner())) redirect("/studio/login");
}
