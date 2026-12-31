import { initLogger, toLoggerConfig, type WideEvent } from "evlog";
import evlogConfig from "../../evlog.config";
import { withWideEvent } from "@backend/platform/logging/request-log";

describe("HTTP wide-event logging", () => {
  it("records the full request and response in development", async () => {
    const events: WideEvent[] = [];
    initLogger({
      drain: ({ event }) => {
        events.push(event);
      },
    });
    try {
      const request = new Request("http://localhost/api/tasks", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: "Write logs" }),
      });
      const response = new Response(JSON.stringify({ id: "task-1" }), {
        status: 201,
        headers: { "content-type": "application/json" },
      });

      await withWideEvent({ method: "POST", path: "/api/tasks", request }, () =>
        Promise.resolve({ response }),
      );

      expect(events).toHaveLength(1);
      expect(events[0]?.request).toEqual({
        method: "POST",
        path: "/api/tasks",
        headers: expect.objectContaining({ "content-type": "application/json" }),
        body: { title: "Write logs" },
      });
      expect(events[0]?.response).toEqual({
        status: 201,
        headers: expect.objectContaining({ "content-type": "application/json" }),
        body: { id: "task-1" },
      });
    } finally {
      initLogger(toLoggerConfig(evlogConfig));
    }
  });

  it("records error responses thrown by middleware", async () => {
    const events: WideEvent[] = [];
    initLogger({
      drain: ({ event }) => {
        events.push(event);
      },
    });
    try {
      const request = new Request("http://localhost/api/tasks");
      const response = new Response(JSON.stringify({ message: "Sign in required" }), {
        status: 401,
        headers: { "content-type": "application/json" },
      });

      await expect(
        withWideEvent({ method: "GET", path: "/api/tasks", request }, () =>
          Promise.reject(response),
        ),
      ).rejects.toBe(response);

      expect(events[0]?.response).toEqual({
        status: 401,
        headers: expect.objectContaining({ "content-type": "application/json" }),
        body: { message: "Sign in required" },
      });
    } finally {
      initLogger(toLoggerConfig(evlogConfig));
    }
  });
});
