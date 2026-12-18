const gpuTitle = document.querySelector("#gpu-title");
const gpuDetail = document.querySelector("#gpu-detail");
const gpuCard = document.querySelector("#gpu-card");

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
