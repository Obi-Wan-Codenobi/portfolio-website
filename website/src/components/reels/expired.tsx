import { Logo } from "./icons";
import "./reels.css";

export default function Expired() {
  return (
    <div className="reels">
      <main className="reels-expired">
        <Logo />
        <h1>This link has expired</h1>
        <p>Ask whoever shared it for a new one.</p>
      </main>
    </div>
  );
}
