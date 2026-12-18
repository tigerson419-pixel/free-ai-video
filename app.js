const gpuTitle = document.querySelector("#gpu-title");
const gpuDetail = document.querySelector("#gpu-detail");
const gpuCard = document.querySelector("#gpu-card");
const startDemoButton = document.querySelector("#start-demo");
const demoSection = document.querySelector("#demo-section");
const demoFrame = document.querySelector("#video-demo");
const demoStatus = document.querySelector("#demo-status");

startDemoButton.addEventListener("click", (event) => {
  event.preventDefault();
  demoSection.hidden = false;
  startDemoButton.querySelector("span").textContent = "動画生成デモを読み込み中…";
  demoStatus.textContent = "WebGPUデモを読み込んでいます。初回はモデルのダウンロードに1〜2分かかる場合があります。";
  if (demoFrame.dataset.loaded !== "true") {
    demoFrame.addEventListener("load", () => {
      demoStatus.textContent = "読み込みを開始しました。表示されない場合は「別タブで開く」をお試しください。";
    }, { once: true });
    demoFrame.src = startDemoButton.href;
    demoFrame.dataset.loaded = "true";
  }
  demoSection.scrollIntoView({ behavior: "smooth", block: "start" });
});

async function checkWebGpu() {
  if (!("gpu" in navigator)) {
    gpuCard.dataset.state = "unsupported";
    gpuTitle.textContent = "このブラウザーではWebGPUを確認できません";
    gpuDetail.textContent = "ChromeまたはEdgeの最新版で再度お試しください。ブラウザーとOS、GPUドライバーがWebGPUに対応している必要があります。";
    return;
  }

  try {
    const adapter = await navigator.gpu.requestAdapter();
    if (!adapter) throw new Error("WebGPU adapter unavailable");
    gpuCard.dataset.state = "supported";
    gpuTitle.textContent = "WebGPU対応GPUを検出しました";
    gpuDetail.textContent = "生成できることを保証するものではありません。モデルの読み込み時にGPUメモリ不足となる場合があります。";
  } catch {
    gpuCard.dataset.state = "unsupported";
    gpuTitle.textContent = "利用できるWebGPUが見つかりません";
    gpuDetail.textContent = "対応ブラウザー、GPUドライバー、ブラウザーのハードウェアアクセラレーション設定をご確認ください。";
  }
}

checkWebGpu();
