interface FileNode {
  name: string;
  isDirectory: boolean;
  parent: FileNode | null;
  content?: string | null; // For files, e.g., portfolio item description or link
  children?: Record<string, FileNode> | null; // Only directories have children
}

interface NodeInfo {
    name: string;
    isDirectory: boolean;
    path: string;
    content?: string | null;
    children: string[] | null;
  }

export class FileTree {
  private root: FileNode;
  private currentNode: FileNode;

  constructor() {
    // Initialize root directory
    this.root = {
      name: '/',
      isDirectory: true,
      parent: null,
      children: {},
    };
    this.currentNode = this.root;
    this.root.children!['.'] = this.root;
    this.root.children!['..'] = this.root;
  }

  addNode(
    name: string,
    isDirectory: boolean = false,
    parent: FileNode | null = null,
    content: string | null = null
  ): FileNode {
    const targetParent = parent || this.currentNode;
    if (!targetParent.isDirectory) {
      throw new Error('Parent must be a directory');
    }
    if (targetParent.children![name]) {
      throw new Error(`Node '${name}' already exists in directory`);
    }

    const newNode: FileNode = {
      name,
      isDirectory,
      parent: targetParent,
      content,
      children: isDirectory ? {} : null,
    };

    targetParent.children![name] = newNode;

    // If directory, add special '.' and '..' nodes
    if (isDirectory) {
      newNode.children!['.'] = newNode;
      newNode.children!['..'] = targetParent;
    }

    return newNode;
  }

  navigate(path: string): boolean {
    const target = this.resolve(path);
    if (!target?.isDirectory) return false;
    this.currentNode = target;
    return true;
  }

  private resolve(path: string): FileNode | null {
    let node = path.startsWith('/') ? this.root : this.currentNode;
    for (const part of path.split('/').filter((p) => p)) {
      const child = node.children && Object.hasOwn(node.children, part) ? node.children[part] : null;
      if (!child) return null;
      node = child;
    }
    return node;
  }

  getNodeInfo(path?: string): NodeInfo | null {
    const node = path ? this.resolve(path) : this.currentNode;
    if (!node) {
      return null;
    }
    return {
      name: node.name,
      isDirectory: node.isDirectory,
      path: this.getFullPath(node),
      content: node.content,
      children: node.isDirectory ? Object.keys(node.children!) : null,
    };
  }

  listDirectory(): Array<{ name: string; isDirectory: boolean }> {
    if (!this.currentNode.isDirectory) {
      return [];
    }
    return Object.entries(this.currentNode.children!).map(([name, node]) => ({
      name,
      isDirectory: node.isDirectory,
    }));
  }

  getFullPath(node: FileNode): string {
    if (node === this.root) {
      return '/';
    }
    const path: string[] = [];
    let current: FileNode | null = node;
    while (current && current !== this.root) {
      path.push(current.name);
      current = current.parent;
    }
    return '/' + path.reverse().join('/');
  }

  getCurrentPath(): string {
    return this.getFullPath(this.currentNode);
  }
}
