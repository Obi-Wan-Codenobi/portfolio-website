import { redirect } from "next/navigation";
import SignInForm from "@/components/studio/sign-in-form";
import { studioConfig } from "@/server/config";
import { isOwner } from "@/server/owner";

export default async function Login() {
  if (await isOwner()) redirect("/studio/links");
  return (
    <>
      <h1>Studio</h1>
      {studioConfig() ? <SignInForm /> : <p className="lede">The studio is not set up on this server.</p>}
    </>
  );
}
