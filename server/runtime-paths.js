import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

// Local development keeps temporary files under the ignored .runtime folder.
// Container deployments can point this at their writable scratch directory.
export const runtimeDirectory = path.resolve(
  process.env.RUNTIME_DIR || path.join(projectRoot, ".runtime"),
);

export function runtimePath(...segments) {
  return path.join(runtimeDirectory, ...segments);
}
