import { defineEvlog } from "evlog";

export default defineEvlog({
  service: "modular-monolith",
  exclude: ["/_internal/**", "/health"],
  routes: {
    "/api/auth/**": { service: "identity" },
    "/api/tasks/**": { service: "tasks" },
  },
});
