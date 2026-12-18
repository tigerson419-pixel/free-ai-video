const promptForm = document.querySelector("#prompt-form");
const promptInput = document.querySelector("#prompt");
const promptStatus = document.querySelector("#prompt-status");
const durationNote = document.querySelector("#duration-note");
const copyPromptButton = document.querySelector("#copy-prompt");
const copyStatus = document.querySelector("#copy-status");
const demoSection = document.querySelector("#demo-section");
const demoFrame = document.querySelector("#video-demo");
const demoStatus = document.querySelector("#demo-status");
const demoUrl = "https://webgpu-video-diffusion.github.io/WebGPU-Video-Diffusion/";

copyPromptButton.addEventListener("click", async () => {
  const prompt = promptInput.value.trim();
  if (!prompt) {
    copyStatus.textContent = "先に上の入力欄へ動画の内容を書いてください。";
    promptInput.focus();
    return;
  }
  try {
    await navigator.clipboard.writeText(prompt);
    copyStatus.textContent = "コピーしました。下の入力欄に貼り付けてください。";
  } catch {
    copyStatus.textContent = "自動コピーできませんでした。上の入力欄から文章をコピーしてください。";
  }
});
const savedDuration = localStorage.getItem("video-duration-choice");
let selectedDuration = ["3", "5", "10", "unlimited"].includes(savedDuration) ? savedDuration : "5";

document.querySelectorAll(".duration-option").forEach((button) => {
  const selected = button.dataset.duration === selectedDuration;
  button.classList.toggle("is-selected", selected);
  button.setAttribute("aria-pressed", String(selected));
  button.addEventListener("click", () => {
    selectedDuration = button.dataset.duration;
    localStorage.setItem("video-duration-choice", selectedDuration);
    document.querySelectorAll(".duration-option").forEach((option) => {
      const isSelected = option === button;
      option.classList.toggle("is-selected", isSelected);
      option.setAttribute("aria-pressed", String(isSelected));
    });
    durationNote.textContent = selectedDuration === "unlimited"
      ? "※「無制限」を選択しましたが、現在のデモは8フレーム固定のため反映されません。"
      : `※${selectedDuration}秒を選択しましたが、現在のデモは8フレーム固定のため反映されません。`;
  });
});
durationNote.textContent = selectedDuration === "unlimited"
  ? "※「無制限」を選択しましたが、現在のデモは8フレーム固定のため反映されません。"
  : `※${selectedDuration}秒を選択しましたが、現在のデモは8フレーム固定のため反映されません。`;

document.querySelectorAll(".example-chip").forEach((button) => {
  button.addEventListener("click", () => {
    promptInput.value = button.dataset.prompt || "";
    promptInput.focus();
  });
});

promptForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const prompt = promptInput.value.trim();
  if (!prompt) {
    promptStatus.textContent = "作りたい動画の内容を入力してください。";
    promptInput.focus();
    return;
  }

  let copied = false;
  try {
    await navigator.clipboard.writeText(prompt);
    copied = true;
  } catch {
    copied = false;
  }

  demoSection.hidden = false;
  demoStatus.textContent = copied
    ? `入力文をコピーしました。長さ設定（${selectedDuration === "unlimited" ? "無制限" : `${selectedDuration}秒`}）はこのデモでは使われず、8フレームで生成されます。生成画面に貼り付けてください。`
    : `長さ設定は使われず、8フレームで生成されます。入力文をコピーして貼り付けてください。`;
  promptStatus.textContent = copied
    ? `入力文をコピーしました。選択した長さ（${selectedDuration === "unlimited" ? "無制限" : `${selectedDuration}秒`}）は反映されず、8フレーム固定です。生成画面に貼り付けて「Generate」を押してください。`
    : "自動コピーできませんでした。長さは8フレーム固定です。入力文をコピーして、生成画面に貼り付けてください。";

  if (demoFrame.dataset.loaded !== "true") {
    demoFrame.src = demoUrl;
    demoFrame.dataset.loaded = "true";
    demoFrame.addEventListener("load", () => {
      demoStatus.textContent = copied
        ? "生成画面を開きました。入力欄に貼り付けて「Generate」を押してください。"
        : "生成画面を開きました。入力文をコピーして貼り付けてください。";
    }, { once: true });
  }

  demoSection.scrollIntoView({ behavior: "smooth", block: "start" });
});
