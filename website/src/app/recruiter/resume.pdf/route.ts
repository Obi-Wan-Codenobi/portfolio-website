import { renderResume } from "@/components/recruiter/resume-document";
import { PROFILE, getResume, resumeFileName } from "@/lib/recruiter";

export const dynamic = "force-static";

export async function GET() {
  const pdf = await renderResume(getResume());
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${resumeFileName(PROFILE.name)}"`,
    },
  });
}
