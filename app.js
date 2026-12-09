const $ = id => document.getElementById(id);
const promptBox = $("prompt");
const generate = $("generate");
const output = $("output");
const answer = $("answer");
const errorBox = $("error");
let history = [];
let latest = "";

function escapeHTML(value) {
  return value.replace(/[&<>"]/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"
  })[char]);
}

function renderMarkdown(source) {
  let safe = escapeHTML(source);
  safe = safe.replace(/```([\w-]*)\n([\s\S]*?)```/g, (_, lang, code) =>
    `<pre><code>${code.trim()}</code></pre>`);
  safe = safe.replace(/^### (.*)$/gm, "<h3>$1</h3>")
    .replace(/^## (.*)$/gm, "<h2>$1</h2>")
    .replace(/^# (.*)$/gm, "<h1>$1</h1>")
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.*?)\*/g, "<em>$1</em>")
    .replace(/^(?:- |\* )(.*)$/gm, "• $1")
    .replace(/\n/g, "<br>");
  return safe;
}

async function refreshStatus() {
  try {
    const response = await fetch("/api/status");
    const status = await response.json();
    $("status").textContent = status.aiConnected
      ? "● Live AI connected"
      : "● Server ready · AI setup needed";
  } catch {
    $("status").textContent = "● Preview only · server unavailable";
  }
}

generate.addEventListener("click", async () => {
  const prompt = promptBox.value.trim();
  errorBox.hidden = true;
  if (!prompt) {
    errorBox.textContent = "Describe your Roblox game idea first.";
    errorBox.hidden = false;
    return;
  }
  generate.disabled = true;
  generate.textContent = "Generating…";
  output.hidden = false;
  answer.textContent = "Robox AI is preparing your game blueprint…";
  latest = "";
  try {
    const response = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt, history })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Generation failed.");
    latest = data.reply;
    history.push({ role: "user", content: prompt }, { role: "assistant", content: latest });
    answer.innerHTML = renderMarkdown(latest);
  } catch (error) {
    output.hidden = true;
    errorBox.textContent = error.message;
    errorBox.hidden = false;
  } finally {
    generate.disabled = false;
    generate.textContent = "✦ Generate game plan";
  }
});

$("copy").addEventListener("click", async () => {
  if (!latest) return;
  try {
    await navigator.clipboard.writeText(latest);
    $("copy").textContent = "Copied!";
    setTimeout(() => $("copy").textContent = "Copy response", 1500);
  } catch {
    $("copy").textContent = "Copy unavailable";
  }
});

refreshStatus();