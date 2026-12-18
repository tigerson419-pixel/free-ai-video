const $ = (selector) => document.querySelector(selector);

const serverInput = $("#server-url");
const connectButton = $("#connect-button");
const connectionBadge = $("#connection-badge");
const connectionLabel = $("#connection-label");
const connectionHelp = $("#connection-help");
const workflowInput = $("#workflow-json");
const promptInput = $("#prompt");
const negativeInput = $("#negative-prompt");
const durationInput = $("#duration-seconds");
const fpsInput = $("#fps");
const generateButton = $("#generate-button");
const generateLabel = $("#generate-label");
const resultGrid = $("#result-grid");
const resultStatus = $("#result-status");
const resultCount = $("#result-count");
const toast = $("#toast");

let connected = false;
let baseUrl = "";
let toastTimeout;

serverInput.value = localStorage.getItem("free-ai-video.server") || serverInput.value;
workflowInput.value = localStorage.getItem("free-ai-video.workflow") || "";
durationInput.value = localStorage.getItem("free-ai-video.duration") || durationInput.value;
fpsInput.value = localStorage.getItem("free-ai-video.fps") || fpsInput.value;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.remove("visible"), 3800);
}

function setConnection(state, message) {
  connected = state === "connected";
  connectionBadge.classList.toggle("connected", connected);
  connectionBadge.classList.toggle("error", state === "error");
  connectionLabel.textContent = connected ? "接続中" : state === "error" ? "接続エラー" : "未接続";
  connectionHelp.textContent = message;
  updateGenerateButton();
}

function updateGenerateButton() {
  const ready = connected && promptInput.value.trim().length > 0 && getDurationSettings() !== null;
  generateButton.disabled = !ready;
  generateLabel.textContent = ready ? "動画を生成" : connected ? "プロンプトを入力" : "接続して生成";
}

function getDurationSettings() {
  const seconds = Number(durationInput.value);
  const fps = Number(fpsInput.value);
  const frameCount = Math.ceil(seconds * fps);
  if (!Number.isSafeInteger(seconds) || seconds < 1 || !Number.isSafeInteger(fps) || fps < 1 || !Number.isSafeInteger(frameCount)) {
    return null;
  }
  return { seconds, fps, frameCount };
}

function updateDurationDisplay() {
  const settings = getDurationSettings();
  $("#frame-count").textContent = settings ? settings.frameCount.toLocaleString() : "—";
  updateGenerateButton();
}

function normalizeUrl(value) {
  const url = new URL(value.trim());
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("URLは http:// または https:// で入力してください。");
  return url.href.replace(/\/+$/, "");
}

async function connect() {
  let url;
  try {
    url = normalizeUrl(serverInput.value);
  } catch (error) {
    setConnection("error", error.message);
    return;
  }
  connectButton.disabled = true;
  connectButton.textContent = "確認中…";
  try {
    const response = await fetch(`${url}/system_stats`, { signal: AbortSignal.timeout(6000) });
    if (!response.ok) throw new Error(`ComfyUIからHTTP ${response.status}が返りました。`);
    await response.json();
    baseUrl = url;
    localStorage.setItem("free-ai-video.server", url);
    setConnection("connected", `接続済み：${url}`);
    showToast("ComfyUIに接続しました。");
  } catch (error) {
    baseUrl = "";
    const help = error.name === "TimeoutError"
      ? "接続がタイムアウトしました。ComfyUIが起動しているか、入力したアドレスが正しいか確認してください。"
      : error instanceof TypeError
        ? "ブラウザが接続を拒否しました。ComfyUIを --enable-cors-header \"*\" 付きで再起動し、ブラウザのローカルネットワーク接続確認が出たら許可してください。"
        : error.message || "ComfyUIの応答を確認できませんでした。";
    setConnection("error", help);
    showToast(help);
  } finally {
    connectButton.disabled = false;
    connectButton.textContent = "接続";
  }
}

function replaceMarkers(value, values) {
  if (typeof value === "string") {
    const exactMarker = /^\{\{(prompt|negative_prompt|duration_seconds|frame_count|fps)\}\}$/.exec(value);
    if (exactMarker) return values[exactMarker[1]];
    return value.replace(/\{\{(prompt|negative_prompt|duration_seconds|frame_count|fps)\}\}/g,
      (marker) => String(values[marker.slice(2, -2)]));
  }
  if (Array.isArray(value)) return value.map((item) => replaceMarkers(item, values));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, replaceMarkers(item, values)]));
  }
  return value;
}

function connectProgressSocket(clientId, onProgress) {
  const socketUrl = new URL("/ws", baseUrl);
  socketUrl.protocol = socketUrl.protocol === "https:" ? "wss:" : "ws:";
  socketUrl.searchParams.set("clientId", clientId);
  let socket;
  try {
    socket = new WebSocket(socketUrl);
  } catch (error) {
    console.warn("ComfyUI progress is unavailable; elapsed time will still be shown.", error);
    return null;
  }
  socket.addEventListener("error", () => {
    console.warn("ComfyUI progress is unavailable; elapsed time will still be shown.");
  });
  socket.addEventListener("message", (event) => {
    let message;
    try {
      message = JSON.parse(event.data);
    } catch (error) {
      console.warn("Ignoring non-JSON ComfyUI progress event.", error);
      return;
    }
    if (message.type === "progress" && Number(message.data?.max) > 0) {
      onProgress(message.data.prompt_id, Number(message.data.value) / Number(message.data.max));
    }
  });
  return socket;
}

function formatDuration(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const remainingSeconds = total % 60;
  return hours > 0
    ? `${hours}時間${String(minutes).padStart(2, "0")}分`
    : `${minutes}分${String(remainingSeconds).padStart(2, "0")}秒`;
}

function findOutputFiles(outputs) {
  const files = [];
  const seen = new Set();
  function visit(value) {
    if (!value || typeof value !== "object") return;
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }
    if (typeof value.filename === "string") {
      const key = `${value.type || "output"}/${value.subfolder || ""}/${value.filename}`;
      if (!seen.has(key)) {
        seen.add(key);
        files.push({ filename: value.filename, subfolder: value.subfolder || "", type: value.type || "output" });
      }
    }
    Object.values(value).forEach(visit);
  }
  visit(outputs);
  return files;
}

function mediaUrl(file) {
  const query = new URLSearchParams({ filename: file.filename, subfolder: file.subfolder, type: file.type });
  return `${baseUrl}/view?${query}`;
}

function renderResults(files, prompt) {
  $("#empty-state")?.remove();
  for (const file of files) {
    const card = document.createElement("article");
    card.className = "result-card";
    const url = mediaUrl(file);
    const extension = file.filename.split(".").pop().toLowerCase();
    const media = document.createElement(["mp4", "webm", "mov", "m4v"].includes(extension) ? "video" : "img");
    media.className = "result-media";
    media.src = url;
    if (media instanceof HTMLVideoElement) {
      media.controls = true;
      media.playsInline = true;
      media.preload = "metadata";
    } else {
      media.alt = `生成結果: ${prompt}`;
      media.loading = "lazy";
    }
    const meta = document.createElement("div");
    meta.className = "result-meta";
    const description = document.createElement("p");
    description.textContent = prompt;
    const actions = document.createElement("div");
    actions.className = "result-actions";
    const filename = document.createElement("span");
    filename.textContent = file.filename;
    const download = document.createElement("a");
    download.href = url;
    download.target = "_blank";
    download.rel = "noreferrer";
    download.textContent = "開く ↗";
    actions.append(filename, download);
    meta.append(description, actions);
    card.append(media, meta);
    resultGrid.prepend(card);
  }
  resultCount.textContent = `${resultGrid.querySelectorAll(".result-card").length} 件`;
}

async function waitForResult(promptId, prompt, startedAt, progress) {
  while (true) {
    await new Promise((resolve) => setTimeout(resolve, 2000));
    const response = await fetch(`${baseUrl}/history/${encodeURIComponent(promptId)}`);
    if (!response.ok) throw new Error(`生成状況の取得に失敗しました（HTTP ${response.status}）。`);
    const history = await response.json();
    const entry = history[promptId];
    if (entry?.status?.status_str === "error") {
      throw new Error("ComfyUIで生成エラーが発生しました。ワークフローとComfyUIのログをご確認ください。");
    }
    if (entry?.outputs && Object.keys(entry.outputs).length > 0) {
      const files = findOutputFiles(entry.outputs);
      if (!files.length) throw new Error("生成は完了しましたが、結果ファイルが見つかりません。ワークフローの出力ノードを確認してください。");
      renderResults(files, prompt);
      resultStatus.textContent = `生成完了 · 所要時間 ${formatDuration((Date.now() - startedAt) / 1000)}`;
      return;
    }
    const elapsed = (Date.now() - startedAt) / 1000;
    const currentProgress = progress.fraction;
    const estimate = currentProgress > 0
      ? ` · 残り約 ${formatDuration(elapsed * (1 - currentProgress) / currentProgress)}`
      : " · 進捗を計測中（ComfyUIの進捗が届くと残り時間を表示）";
    const percentage = currentProgress > 0 ? ` · ${Math.floor(currentProgress * 100)}%` : "";
    resultStatus.textContent = `生成中 · 経過 ${formatDuration(elapsed)}${percentage}${estimate}`;
  }
}

async function generate() {
  let workflow;
  try {
    workflow = JSON.parse(workflowInput.value);
  } catch {
    showToast("ワークフロー設定に有効なJSONを貼り付けてください。");
    document.querySelector(".workflow-details").open = true;
    return;
  }
  if (!JSON.stringify(workflow).includes("{{prompt}}")) {
    showToast("ワークフロー内のプロンプト欄を {{prompt}} に置き換えてください。");
    document.querySelector(".workflow-details").open = true;
    return;
  }

  const duration = getDurationSettings();
  if (!duration) {
    showToast("動画の長さとFPSは、1以上の安全な整数で入力してください。");
    return;
  }

  const prompt = promptInput.value.trim();
  const body = replaceMarkers(workflow, {
    prompt,
    negative_prompt: negativeInput.value.trim(),
    duration_seconds: duration.seconds,
    frame_count: duration.frameCount,
    fps: duration.fps
  });
  generateButton.disabled = true;
  generateLabel.textContent = "キューに送信中…";
  resultStatus.textContent = "ComfyUIに生成を依頼しています";
  const startedAt = Date.now();
  const clientId = crypto.randomUUID();
  const progress = { fraction: 0 };
  const socket = connectProgressSocket(clientId, (promptId, fraction) => {
    if (progress.promptId && promptId === progress.promptId) {
      progress.fraction = Math.max(0, Math.min(1, fraction));
    }
  });
  try {
    const response = await fetch(`${baseUrl}/prompt`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: body, client_id: clientId })
    });
    const data = await response.json();
    if (!response.ok || data.error || !data.prompt_id) {
      const detail = data.error?.message || data.error || response.statusText;
      throw new Error(`ComfyUIがワークフローを受け付けませんでした: ${detail}`);
    }
    progress.promptId = data.prompt_id;
    generateLabel.textContent = "生成中…";
    await waitForResult(data.prompt_id, prompt, startedAt, progress);
    showToast("動画の生成が完了しました。");
  } catch (error) {
    resultStatus.textContent = "生成に失敗しました";
    showToast(error.message || "生成に失敗しました。接続設定をご確認ください。");
  } finally {
    socket?.close();
    updateGenerateButton();
  }
}

connectButton.addEventListener("click", connect);
serverInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") connect();
});
promptInput.addEventListener("input", () => {
  $("#char-count").textContent = `${promptInput.value.length} / 1000`;
  updateGenerateButton();
});
durationInput.addEventListener("input", updateDurationDisplay);
fpsInput.addEventListener("input", updateDurationDisplay);
durationInput.addEventListener("change", () => localStorage.setItem("free-ai-video.duration", durationInput.value));
fpsInput.addEventListener("change", () => localStorage.setItem("free-ai-video.fps", fpsInput.value));
generateButton.addEventListener("click", generate);
$("#save-workflow").addEventListener("click", () => {
  try {
    JSON.parse(workflowInput.value);
    localStorage.setItem("free-ai-video.workflow", workflowInput.value);
    showToast("ワークフローをこのブラウザに保存しました。");
  } catch {
    showToast("有効なJSONを入力してください。");
  }
});
$("#clear-workflow").addEventListener("click", () => {
  workflowInput.value = "";
  localStorage.removeItem("free-ai-video.workflow");
  showToast("ワークフローを消去しました。");
});

updateDurationDisplay();
