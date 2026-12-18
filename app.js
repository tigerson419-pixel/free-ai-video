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

const characterForm = document.querySelector("#character-form");
const characterName = document.querySelector("#character-name");
const characterAppearance = document.querySelector("#character-appearance");
const characterViews = document.querySelector("#character-views");
const characterPersonality = document.querySelector("#character-personality");
const characterVoice = document.querySelector("#character-voice");
const characterList = document.querySelector("#character-list");
const characterCount = document.querySelector("#character-count");

function loadCharacters() {
  try {
    return JSON.parse(localStorage.getItem("frame-studio.characters") || "[]");
  } catch {
    return [];
  }
}

function saveCharacters(characters) {
  localStorage.setItem("frame-studio.characters", JSON.stringify(characters));
}

let characters = loadCharacters();

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function renderCharacters() {
  characterCount.textContent = `${characters.length}人`;
  if (!characters.length) {
    characterList.innerHTML = '<p class="character-empty">まだキャラクターが登録されていません。</p>';
    return;
  }
  characterList.innerHTML = characters.map((character) => `
    <article class="character-item">
      <button type="button" class="character-use" data-character="${escapeHtml(character.name)}">@${escapeHtml(character.name)}</button>
      <p>${escapeHtml(character.appearance)}</p>
      <button type="button" class="character-delete" data-delete="${escapeHtml(character.name)}" aria-label="${escapeHtml(character.name)}を削除">削除</button>
    </article>
  `).join("");

  characterList.querySelectorAll(".character-use").forEach((button) => {
    button.addEventListener("click", () => {
      const mention = `@${button.dataset.character}`;
      promptInput.setRangeText(promptInput.value ? ` ${mention}` : mention, promptInput.selectionStart, promptInput.selectionEnd, "end");
      promptInput.focus();
    });
  });
  characterList.querySelectorAll(".character-delete").forEach((button) => {
    button.addEventListener("click", () => {
      characters = characters.filter((character) => character.name !== button.dataset.delete);
      saveCharacters(characters);
      renderCharacters();
    });
  });
}

characterForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = characterName.value.trim();
  if (!name) return;
  const character = {
    name,
    appearance: characterAppearance.value.trim(),
    views: characterViews.value.trim(),
    personality: characterPersonality.value.trim(),
    voice: characterVoice.value.trim()
  };
  characters = characters.filter((item) => item.name !== name);
  characters.push(character);
  saveCharacters(characters);
  renderCharacters();
  characterForm.reset();
});

document.querySelector("#character-reset").addEventListener("click", () => characterForm.reset());

function findMentionedCharacters(prompt) {
  return characters.filter((character) => {
    const escaped = character.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(^|[^\\w])@${escaped}(?!\\w)`, "u").test(prompt);
  });
}

function buildEnhancedPrompt(prompt) {
  const mentioned = findMentionedCharacters(prompt);
  if (!mentioned.length) return prompt;

  const fixedBlocks = mentioned.map((character) => [
    `キャラクター名：${character.name}`,
    `外見・服装（不変）：${character.appearance || "指定なし"}`,
    `三面図・多視点の基準（不変）：${character.views || "正面・横・後ろ姿を同一人物として維持"}`,
    `性格・振る舞い・癖（不変）：${character.personality || "指定なし"}`,
    `声・話し方（不変）：${character.voice || "指定なし"}`
  ].join(" / ")).join("\n");

  return [
    "固定ブロック（キャラクター設定を絶対に維持）",
    fixedBlocks,
    "変動ブロック（今回のシーンのみ）",
    prompt,
    "厳密な生成指示：曖昧な比喩で固定要素を変更せず、外見・服装・体型・顔・声・性格を全カットで一貫させる。カメラや背景が変わっても登場人物を別人にしない。",
    "英語で、自然で具体的な動画生成プロンプトに変換して、画像からビデオフレームを生成してください。"
  ].join("\n\n");
}

renderCharacters();

copyPromptButton.addEventListener("click", async () => {
  const prompt = promptInput.value.trim();
  if (!prompt) {
    copyStatus.textContent = "先に上の入力欄へ動画の内容を書いてください。";
    promptInput.focus();
    return;
  }
  try {
    await navigator.clipboard.writeText(buildEnhancedPrompt(prompt));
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
  const enhancedPrompt = buildEnhancedPrompt(prompt);
  try {
    await navigator.clipboard.writeText(enhancedPrompt);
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
