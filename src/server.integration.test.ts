import { afterAll, describe, expect, test } from "bun:test";
import { normalizeResponsesInputIds, startServer } from "./server.ts";

describe("POST /v1/chat/completions", () => {
  const server = startServer({
    host: "127.0.0.1",
    port: 0,
    defaultReasoningEffort: "medium",
    logLevel: "quiet",
    authPath: "/nonexistent/auth.json",
  });

  afterAll(() => {
    server.stop();
  });

  test("accepts Chat Completions messages bodies (not Responses-only 400)", async () => {
    const res = await fetch(`http://${server.hostname}:${server.port}/v1/chat/completions`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        model: "gpt-5.4",
        messages: [{ role: "user", content: "ping" }],
        stream: true,
        stream_options: { include_usage: true },
      }),
    });
    const body = (await res.json().catch(() => ({}))) as {
      error?: { message?: string };
    };
    if (res.status === 400 && body.error?.message) {
      expect(body.error.message).not.toContain("only accepts OpenAI Responses-API");
    }
    // Without real auth we expect upstream/auth failure, not shape rejection.
    expect(res.status).not.toBe(400);
  });
});

describe("normalizeResponsesInputIds", () => {
  test("keeps long Cursor IDs within the Codex 64-character limit", () => {
    const longId = `call_${"x".repeat(84)}`;
    const input = normalizeResponsesInputIds([
      { type: "function_call", id: longId, call_id: longId },
      { type: "function_call_output", call_id: longId, output: "ok" },
    ]);

    const call = input[0] as Record<string, unknown>;
    const output = input[1] as Record<string, unknown>;
    expect(call.id).toHaveLength(64);
    expect(call.call_id).toBe(call.id);
    expect(output.call_id).toBe(call.id);
  });

  test("replaces invalid characters in short Cursor IDs", () => {
    const invalidId = "fc_call-82690077-446e-4c98-8c04-1f9b02282e54-0\\n_c7bcedcca727a358";
    const input = normalizeResponsesInputIds([
      { type: "function_call", id: invalidId },
      { type: "function_call_output", call_id: invalidId, output: "ok" },
    ]);

    const call = input[0] as Record<string, unknown>;
    const output = input[1] as Record<string, unknown>;
    expect(call.id).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(call.id).toHaveLength(64);
    expect(output.call_id).toBe(call.id);
  });
});
