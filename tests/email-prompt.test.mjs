import test from "node:test";
import assert from "node:assert/strict";
import { buildCustomPromptParams, sendCustomPromptEmail } from "../src/lib/emailPrompt.js";

const sampleTopic = {
  id: "custom-1",
  category: "society",
  difficulty: "intermediate",
  title: "Remote Work Tradeoffs",
  prompt: "Explain one benefit and one drawback of remote work.",
  keywords: ["async", "autonomy", "isolation"],
  isCustom: true,
};

test("sendCustomPromptEmail skips silently when EmailJS env values are missing", async () => {
  let calls = 0;
  const result = await sendCustomPromptEmail(sampleTopic, {
    env: {},
    sender: async () => { calls += 1; },
  });
  assert.deepEqual(result, { sent: false, skipped: true });
  assert.equal(calls, 0);
});

test("sendCustomPromptEmail sends formatted template params and swallows delivery errors", async () => {
  let captured = null;
  const ok = await sendCustomPromptEmail(sampleTopic, {
    env: {
      VITE_EMAILJS_SERVICE_ID: "svc_123",
      VITE_EMAILJS_TEMPLATE_ID: "tpl_456",
      VITE_EMAILJS_PUBLIC_KEY: "pub_789",
      VITE_EMAILJS_TO_EMAIL: "owner@example.com",
    },
    sender: async (serviceId, templateId, params, opts) => {
      captured = { serviceId, templateId, params, opts };
    },
  });

  assert.deepEqual(ok, { sent: true, skipped: false });
  assert.equal(captured.serviceId, "svc_123");
  assert.equal(captured.templateId, "tpl_456");
  assert.deepEqual(captured.opts, { publicKey: "pub_789" });
  assert.equal(captured.params.title, "Remote Work Tradeoffs");
  assert.equal(captured.params.keywords, "async, autonomy, isolation");
  assert.equal(captured.params.to_email, "owner@example.com");
  assert.match(captured.params.message, /Remote Work Tradeoffs/);

  const params = buildCustomPromptParams(sampleTopic);
  assert.equal(params.to_email, undefined);

  const failed = await sendCustomPromptEmail(sampleTopic, {
    env: {
      VITE_EMAILJS_SERVICE_ID: "svc_123",
      VITE_EMAILJS_TEMPLATE_ID: "tpl_456",
      VITE_EMAILJS_PUBLIC_KEY: "pub_789",
    },
    sender: async () => { throw new Error("network error"); },
  });
  assert.deepEqual(failed, { sent: false, skipped: false });
});
