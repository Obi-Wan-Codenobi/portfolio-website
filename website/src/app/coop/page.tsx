import type { Metadata } from "next";
import CoopCam from "@/components/coop-cam";

export const metadata: Metadata = { title: "Coop cam" };

export default function Coop() {
  return <CoopCam />;
}
