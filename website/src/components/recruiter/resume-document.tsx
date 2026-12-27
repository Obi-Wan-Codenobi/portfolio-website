import { Document, Link, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import type { Resume } from "@/lib/recruiter";

const INK = "#111827";
const MUTED = "#4b5563";
const RULE = "#e5e7eb";

const styles = StyleSheet.create({
  page: { paddingVertical: 34, paddingHorizontal: 46, fontFamily: "Helvetica", fontSize: 9, lineHeight: 1.35, color: INK },
  name: { fontFamily: "Helvetica-Bold", fontSize: 20, lineHeight: 1.2 },
  headline: { marginTop: 2, fontSize: 10.5 },
  muted: { color: MUTED },
  contacts: { flexDirection: "row", flexWrap: "wrap", marginTop: 6 },
  contact: { marginRight: 14, color: MUTED },
  link: { color: INK, textDecoration: "none" },
  section: { marginTop: 10 },
  heading: {
    fontFamily: "Helvetica-Bold",
    fontSize: 8.5,
    letterSpacing: 1,
    textTransform: "uppercase",
    paddingBottom: 3,
    marginBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: RULE,
  },
  entry: { marginBottom: 5 },
  entryHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" },
  title: { fontFamily: "Helvetica-Bold", fontSize: 10 },
  bullet: { flexDirection: "row", marginTop: 2 },
  bulletMark: { width: 10 },
  bulletText: { flex: 1 },
  skillRow: { flexDirection: "row", marginBottom: 3 },
  skillCategory: { width: 140, fontFamily: "Helvetica-Bold" },
  skillList: { flex: 1 },
});

export function ResumeDocument({ resume }: { resume: Resume }) {
  const { profile } = resume;
  return (
    <Document title={`${profile.name} resume`} author={profile.name} subject={profile.headline}>
      <Page size="LETTER" style={styles.page}>
        <Text style={styles.name}>{profile.name}</Text>
        <Text style={styles.headline}>{profile.headline}</Text>
        <View style={styles.contacts}>
          <Text style={styles.contact}>{profile.location}</Text>
          {resume.contacts.map((contact) => (
            <Link key={contact.label} src={contact.href} style={[styles.contact, styles.link]}>
              {contact.text}
            </Link>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.heading}>Summary</Text>
          <Text>{profile.summary}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.heading}>Experience</Text>
          {resume.jobs.map((job) => (
            <View key={job.slug} style={styles.entry} wrap={false}>
              <View style={styles.entryHead}>
                <Text style={styles.title}>{job.title}</Text>
                <Text style={styles.muted}>
                  {job.when} · {job.where}
                </Text>
              </View>
              {job.points.map((point) => (
                <View key={point} style={styles.bullet}>
                  <Text style={styles.bulletMark}>•</Text>
                  <Text style={styles.bulletText}>{point}</Text>
                </View>
              ))}
            </View>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.heading}>Selected projects</Text>
          {resume.projects.map((project) => (
            <View key={project.slug} style={styles.entry} wrap={false}>
              <View style={styles.entryHead}>
                <Link src={project.url} style={[styles.title, styles.link]}>
                  {project.name}
                </Link>
                <Text style={styles.muted}>{project.stack}</Text>
              </View>
              <Text>{project.description}</Text>
            </View>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.heading}>Skills</Text>
          {resume.skills.map((group) => (
            <View key={group.category} style={styles.skillRow} wrap={false}>
              <Text style={styles.skillCategory}>{group.category}</Text>
              <Text style={styles.skillList}>{group.skills.join(", ")}</Text>
            </View>
          ))}
        </View>

        <View style={styles.section} wrap={false}>
          <Text style={styles.heading}>Education</Text>
          {resume.education.map((entry) => (
            <View key={entry.school} style={styles.entryHead}>
              <Text style={styles.title}>{entry.school}</Text>
              <Text style={styles.muted}>{entry.detail}</Text>
            </View>
          ))}
        </View>
      </Page>
    </Document>
  );
}

export const renderResume = (resume: Resume) => renderToBuffer(<ResumeDocument resume={resume} />);
