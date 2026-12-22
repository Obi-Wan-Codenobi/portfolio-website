import { FileTree } from "@/lib/file-tree";
import { CHANNELS } from "@/lib/channels";
import type { Post } from "@/lib/posts";
import { JOBS, PROJECTS } from "@/lib/resume";
import { PHOSPHORS, type Phosphor } from "@/lib/settings";

export type Line = { text: string; command?: string };

export type Effect =
  | { type: "clear" }
  | { type: "open"; path: string }
  | { type: "phosphor"; phosphor: Phosphor }
  | { type: "degauss" };

export type Result = { lines: Line[]; effect?: Effect };

const HELP = [
  "ls [-a]          list what's here (-a shows hidden files)",
  "cd <dir>         change directory",
  "cat <file>       read a file",
  "pwd              show where you are",
  "open <channel>   tune the TV, for example: open blog",
  "color <name>     green, amber or white",
  "degauss          fix the picture",
  "clear            clear the screen",
];

export function buildTree(posts: Post[]): FileTree {
  const tree = new FileTree();
  tree.addNode(
    "about.txt",
    false,
    null,
    [
      "I'm from Texas.",
      "Started college as pre-med, left with computers.",
      "2 dogs, 3 chickens.",
      "The long version: open about",
    ].join("\n"),
  );

  const experience = tree.addNode("experience", true);
  for (const job of JOBS) {
    tree.addNode(
      `${job.slug}.txt`,
      false,
      experience,
      [job.title, `${job.when}, ${job.where}`, ...job.points.map((point) => `- ${point}`)].join("\n"),
    );
  }

  const projects = tree.addNode("projects", true);
  for (const project of PROJECTS) {
    tree.addNode(
      `${project.slug}.txt`,
      false,
      projects,
      [project.name, project.stack, project.description, project.url].join("\n"),
    );
  }

  const blog = tree.addNode("blog", true);
  for (const post of posts) {
    tree.addNode(`${post.slug}.md`, false, blog, `${post.title}\n${post.date}\n\n${post.body}`);
  }

  tree.addNode(".vault-config", false, null, "overseer=J\nwater_chip=fine_probably");
  tree.addNode(".status", false, null, "Dogs: fed\nChickens: say they weren't\nSee for yourself: open coop");
  return tree;
}

const say = (...text: string[]): Result => ({ lines: text.map((line) => ({ text: line })) });

function list(tree: FileTree, args: string[]): Result {
  const showHidden = args.includes("-a") || args.includes("-la");
  const target = args.find((arg) => !arg.startsWith("-"));
  const info = tree.getNodeInfo(target);
  if (!info) return say(`ls: ${target}: No such file or directory`);
  if (!info.isDirectory) return say(info.name);
  const base = info.path === "/" ? "" : info.path;
  return {
    lines: (info.children ?? [])
      .filter((name) => showHidden || !name.startsWith("."))
      .map((name) => {
        const child = tree.getNodeInfo(`${info.path}/${name}`);
        const path = `${base}/${name}`;
        return child?.isDirectory
          ? { text: `${name}/`, command: `cd ${path}` }
          : { text: name, command: `cat ${path}` };
      }),
  };
}

function read(tree: FileTree, path?: string): Result {
  if (!path) return say("cat: which file?");
  const info = tree.getNodeInfo(path);
  if (!info) return say(`cat: ${path}: No such file or directory`);
  if (info.isDirectory) return say(`cat: ${path}: Is a directory`);
  return say(...(info.content ?? "").split("\n"));
}

function open(name?: string): Result {
  const wanted = name?.toLowerCase();
  const channel = CHANNELS.find(
    ({ number, name: title, path }) =>
      wanted === String(number) || wanted === title.toLowerCase() || `/${wanted}` === path,
  );
  if (!channel) {
    return say(`open: try one of ${CHANNELS.map(({ path }) => path.slice(1) || "home").join(", ")}`);
  }
  return { ...say(`Tuning to channel ${channel.number}...`), effect: { type: "open", path: channel.path } };
}

function color(name?: string): Result {
  const phosphor = PHOSPHORS.find((option) => option === name?.toLowerCase());
  if (!phosphor) return say(`color: try one of ${PHOSPHORS.join(", ")}`);
  return { ...say(`Phosphor set to ${phosphor}.`), effect: { type: "phosphor", phosphor } };
}

export function runCommand(tree: FileTree, input: string): Result {
  const [command = "", ...args] = input.trim().split(/\s+/);
  switch (command.toLowerCase()) {
    case "":
      return { lines: [] };
    case "ls":
    case "dir":
      return list(tree, args);
    case "la":
      return list(tree, ["-a", ...args]);
    case "cd":
      return tree.navigate(args[0] ?? "/")
        ? { lines: [] }
        : say(`cd: ${args[0]}: No such directory`);
    case "pwd":
      return say(tree.getCurrentPath());
    case "cat":
      return read(tree, args[0]);
    case "open":
      return open(args.join(" "));
    case "color":
    case "colour":
      return color(args[0]);
    case "degauss":
      return { ...say("THUNK."), effect: { type: "degauss" } };
    case "echo":
      return say(args.join(" "));
    case "whoami":
      return say("vault dweller");
    case "clear":
    case "cls":
      return { lines: [], effect: { type: "clear" } };
    case "help":
      return say(...HELP);
    default:
      return say(`${command}: Command not found. Type "help" for commands.`);
  }
}

const COMMANDS = ["cat", "cd", "clear", "color", "degauss", "echo", "help", "ls", "open", "pwd", "whoami"];

export function complete(tree: FileTree, input: string): string {
  const words = input.split(" ");
  const last = words[words.length - 1];
  if (!last) return input;

  let options = COMMANDS;
  let prefix = "";
  if (words.length > 1) {
    const slash = last.lastIndexOf("/") + 1;
    prefix = last.slice(0, slash);
    const info = tree.getNodeInfo(prefix || undefined);
    options = (info?.children ?? []).map((name) =>
      tree.getNodeInfo(`${info!.path}/${name}`)?.isDirectory ? `${name}/` : name,
    );
  }
  const stem = last.slice(prefix.length);
  const matches = options.filter((option) => option.startsWith(stem) && !/^\.+\/$/.test(option));
  if (matches.length !== 1) return input;
  return [...words.slice(0, -1), prefix + matches[0]].join(" ");
}
