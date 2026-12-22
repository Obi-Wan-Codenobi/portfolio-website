import { beforeEach, describe, expect, it } from "vitest";
import type { FileTree } from "./file-tree";
import { buildTree, complete, runCommand } from "./shell";

const POST = { slug: "first", title: "First", date: "2025-10-04", summary: "s", body: "Hello there" };

let tree: FileTree;
const text = (input: string) => runCommand(tree, input).lines.map((line) => line.text);

beforeEach(() => {
  tree = buildTree([POST]);
});

describe("shell", () => {
  it("lists the root and only shows hidden files with -a", () => {
    expect(text("ls")).toEqual(["about.txt", "experience/", "projects/", "blog/"]);
    expect(text("ls -a")).toContain(".status");
  });

  it("walks directories by relative, absolute and parent paths", () => {
    expect(text("cd blog")).toEqual([]);
    expect(text("pwd")).toEqual(["/blog"]);
    expect(text("cat first.md")).toContain("Hello there");
    runCommand(tree, "cd ../projects");
    expect(text("pwd")).toEqual(["/projects"]);
    runCommand(tree, "cd /");
    expect(text("pwd")).toEqual(["/"]);
  });

  it("explains what went wrong and stays put", () => {
    expect(text("cd about.txt")).toEqual(["cd: about.txt: No such directory"]);
    expect(text("cat nope")).toEqual(["cat: nope: No such file or directory"]);
    expect(text("cat blog")).toEqual(["cat: blog: Is a directory"]);
    expect(text("cd constructor")).toEqual(["cd: constructor: No such directory"]);
    expect(text("frobnicate")[0]).toContain("Command not found");
    expect(text("pwd")).toEqual(["/"]);
  });

  it("gives every listed entry a command that works from any directory", () => {
    const entries = runCommand(tree, "ls").lines;
    runCommand(tree, "cd projects");
    for (const { command } of entries) {
      expect(runCommand(tree, command!).lines.map((line) => line.text).join()).not.toContain("No such");
    }
  });

  it("controls the television", () => {
    expect(runCommand(tree, "open coop cam").effect).toEqual({ type: "open", path: "/coop" });
    expect(runCommand(tree, "open 5").effect).toEqual({ type: "open", path: "/blog" });
    expect(runCommand(tree, "color amber").effect).toEqual({ type: "phosphor", phosphor: "amber" });
    expect(runCommand(tree, "color mauve").effect).toBeUndefined();
    expect(runCommand(tree, "degauss").effect).toEqual({ type: "degauss" });
    expect(runCommand(tree, "clear").effect).toEqual({ type: "clear" });
  });

  it("completes commands and paths when there is one match", () => {
    expect(complete(tree, "deg")).toBe("degauss");
    expect(complete(tree, "c")).toBe("c");
    expect(complete(tree, "cat ab")).toBe("cat about.txt");
    expect(complete(tree, "cat blog/f")).toBe("cat blog/first.md");
    expect(complete(tree, "cd pro")).toBe("cd projects/");
  });
});
