import emailjs from "@emailjs/browser";

export function buildCustomPromptParams(topic, toEmail = "") {
  const keywords = Array.isArray(topic.keywords) ? topic.keywords.join(", ") : "";
  return {
    title: topic.title,
    prompt: topic.prompt,
    category: topic.category,
    difficulty: topic.difficulty,
    keywords,
    submitted_at: new Date().toISOString(),
    message: [
      `Title: ${topic.title}`,
      `Category: ${topic.category}`,
      `Difficulty: ${topic.difficulty}`,
      `Prompt: ${topic.prompt}`,
      `Keywords: ${keywords}`,
    ].join("\n"),
    ...(toEmail ? { to_email: toEmail } : {}),
  };
}

export async function sendCustomPromptEmail(
  topic,
  {
    env = import.meta.env ?? {},
    sender = emailjs.send,
  } = {}
) {
  const serviceId = String(env.VITE_EMAILJS_SERVICE_ID || "").trim();
  const templateId = String(env.VITE_EMAILJS_TEMPLATE_ID || "").trim();
  const publicKey = String(env.VITE_EMAILJS_PUBLIC_KEY || "").trim();
  const toEmail = String(env.VITE_EMAILJS_TO_EMAIL || "").trim();

  if (!serviceId || !templateId || !publicKey) {
    return { sent: false, skipped: true };
  }

  try {
    await sender(serviceId, templateId, buildCustomPromptParams(topic, toEmail), { publicKey });
    return { sent: true, skipped: false };
  } catch {
    return { sent: false, skipped: false };
  }
}
