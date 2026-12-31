import { readdirSync, readFileSync } from "node:fs";
import { extractGraph, type Edge } from "archunit";
import { GENERATED_FILES } from "../../config/generated.ts";

export interface SourceFile {
  readonly path: string;
  readonly content: string;
}

export interface Snapshot {
  readonly edges: readonly Edge[];
  readonly files: readonly SourceFile[];
  readonly generated: ReadonlySet<string>;
}

const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = `${dir}/${entry.name}`;
    return entry.isDirectory() ? walk(path) : [path];
  });

const build = async (): Promise<Snapshot> => {
  const generated = new Set<string>(GENERATED_FILES);
  const edges = (await extractGraph(undefined, { extendedDependencies: true })).filter(
    (edge) => !generated.has(edge.source) && !generated.has(edge.target),
  );
  const files = walk("src")
    .filter((path) => /\.(?:ts|tsx)$/.test(path) && !generated.has(path))
    .map((path) => ({ path, content: readFileSync(path, "utf-8") }));
  return { edges, files, generated };
};

let cached: Promise<Snapshot> | undefined;

/** One TypeScript program + one file read per gate run; rules are O(files + edges). */
export const loadSnapshot = (): Promise<Snapshot> => (cached ??= build());

export interface FsdLocation {
  readonly layer: string;
  readonly slice: string;
}

export const fsdLocation = (path: string): FsdLocation | undefined => {
  const match = path.match(/^src\/frontend\/([^/]+)\/([^/]+)/);
  return match ? { layer: match[1]!, slice: match[2]! } : undefined;
};

export interface ModuleLocation {
  readonly name: string;
  readonly sublayer: string;
}

export const moduleLocation = (path: string): ModuleLocation | undefined => {
  const match = path.match(/^src\/backend\/modules\/([^/]+)\/([^/]+)/);
  return match ? { name: match[1]!, sublayer: match[2]! } : undefined;
};

/** Tarjan strongly-connected components: O(V + E), no recursion depth risk on wide graphs. */
export const findCycles = (edges: readonly Edge[]): string[][] => {
  const adjacency = new Map<string, Set<string>>();
  for (const edge of edges) {
    if (edge.external || edge.source === edge.target) continue;
    let targets = adjacency.get(edge.source);
    if (!targets) adjacency.set(edge.source, (targets = new Set()));
    targets.add(edge.target);
  }

  let index = 0;
  const indices = new Map<string, number>();
  const lowlink = new Map<string, number>();
  const stack: string[] = [];
  const onStack = new Set<string>();
  const cycles: string[][] = [];

  for (const start of adjacency.keys()) {
    if (indices.has(start)) continue;
    const frames: Array<{ node: string; neighbors: string[]; cursor: number }> = [
      { node: start, neighbors: [...(adjacency.get(start) ?? [])], cursor: 0 },
    ];
    indices.set(start, index);
    lowlink.set(start, index++);
    stack.push(start);
    onStack.add(start);

    while (frames.length > 0) {
      const frame = frames[frames.length - 1]!;
      if (frame.cursor < frame.neighbors.length) {
        const neighbor = frame.neighbors[frame.cursor++]!;
        if (!indices.has(neighbor)) {
          indices.set(neighbor, index);
          lowlink.set(neighbor, index++);
          stack.push(neighbor);
          onStack.add(neighbor);
          frames.push({
            node: neighbor,
            neighbors: [...(adjacency.get(neighbor) ?? [])],
            cursor: 0,
          });
        } else if (onStack.has(neighbor)) {
          lowlink.set(frame.node, Math.min(lowlink.get(frame.node)!, indices.get(neighbor)!));
        }
        continue;
      }

      frames.pop();
      const parent = frames[frames.length - 1];
      if (parent) {
        lowlink.set(parent.node, Math.min(lowlink.get(parent.node)!, lowlink.get(frame.node)!));
      }
      if (lowlink.get(frame.node) === indices.get(frame.node)) {
        const component: string[] = [];
        let node: string;
        do {
          node = stack.pop()!;
          onStack.delete(node);
          component.push(node);
        } while (node !== frame.node);
        if (component.length > 1) cycles.push(component.toSorted());
      }
    }
  }
  return cycles;
};
