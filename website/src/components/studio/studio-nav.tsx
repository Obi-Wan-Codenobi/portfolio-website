import { signOut } from "@/app/studio/actions";

export default function StudioNav() {
  return (
    <div className="studio-nav">
      <form action={signOut}>
        <button className="studio-button">Sign out</button>
      </form>
    </div>
  );
}
