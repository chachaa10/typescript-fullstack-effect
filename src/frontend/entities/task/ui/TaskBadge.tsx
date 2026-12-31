import { Badge } from "@shared-ui/badge";
import type { TaskStatus } from "../model/task";

export function TaskBadge({ status }: { readonly status: TaskStatus }) {
  return <Badge variant={status === "done" ? "secondary" : "outline"}>[{status}]</Badge>;
}
