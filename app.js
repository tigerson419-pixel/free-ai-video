const promptForm = document.querySelector("#prompt-form");
const promptInput = document.querySelector("#prompt");
const promptStatus = document.querySelector("#prompt-status");
const demoSection = document.querySelector("#demo-section");
const demoFrame = document.querySelector("#video-demo");
const demoStatus = document.querySelector("#demo-status");
const demoUrl = "https://webgpu-video-diffusion.github.io/WebGPU-Video-Diffusion/";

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
    ? "入力文をコピーしました。生成画面に貼り付けてください。"
    : "入力文を選択してコピーし、生成画面に貼り付けてください。";
  promptStatus.textContent = copied
    ? "入力文をコピーしました。生成画面に貼り付けて「Generate」を押してください。"
    : "自動コピーできませんでした。入力文をコピーして、生成画面に貼り付けてください。";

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
