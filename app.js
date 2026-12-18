const promptForm = document.querySelector("#prompt-form");
const promptInput = document.querySelector("#prompt");
const promptStatus = document.querySelector("#prompt-status");
const durationNote = document.querySelector("#duration-note");
const copyPromptButton = document.querySelector("#copy-prompt");
const copyStatus = document.querySelector("#copy-status");
const demoSection = document.querySelector("#demo-section");
const demoFrame = document.querySelector("#video-demo");
const demoStatus = document.querySelector("#demo-status");
const demoUrl = new URL("./demo/", window.location.href).href;

const characterForm = document.querySelector("#character-form");
const characterName = document.querySelector("#character-name");
const characterAppearance = document.querySelector("#character-appearance");
const characterViews = document.querySelector("#character-views");
const characterPersonality = document.querySelector("#character-personality");
const characterVoice = document.querySelector("#character-voice");
const characterList = document.querySelector("#character-list");
const characterCount = document.querySelector("#character-count");
const characterSummary = document.querySelector("#character-summary");
const characterSummaryText = document.querySelector("#character-summary-text");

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

const starterCharacters = [
  {
    name: "神崎蓮",
    appearance: "日本人の成人男性。黒髪の短髪、引き締まった体格、黒または濃灰色の実用的な作戦服、左肩に目立たない傷跡、シーンを通じて持ち手は弾1発のハンドガン",
    views: "正面・横・後ろ姿でも短髪、引き締まった体格、黒灰色の作戦服、手持ちハンドガンを同一人物として維持",
    personality: "冷静沈着、無駄口を減らす、体術に優れる元特殊部隊工作員、焦りや恐怖を表情に出しにくい",
    voice: "低めから中くらいの落ち着いた声、間を置いた低速の台詞、短く簡潔に話す"
  },
  {
    name: "黒沢陣",
    appearance: "日本人の成人男性。黒または濃茶色の短髪、均整の取れた長身、黒または濃紺の暗殺者風コート、サバイバルナイフを常に携行",
    views: "正面・横・後ろ姿でも短髪、長身、黒系コート、サバイバルナイフを同一人物として維持",
    personality: "不敵で余裕のある元相棒兼暗殺者、相手を挑発する、冷酷だが約束を守る、組織を裏切った経緯を持つ",
    voice: "低めで落ち着いた声、ゆっくり挑発的に話す、笑みを含んだ低い声"
  }
];

let characters = loadCharacters();
if (!characters.length) {
  characters = starterCharacters;
  saveCharacters(characters);
}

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
  let scene = prompt.trim();
  mentioned.forEach((character) => {
    scene = scene.replace(new RegExp(`(^|[^\\\\w])@${character.name.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\\\$&")}(?!\\\\w)`, "gu"), "$1");
  });
  scene = scene.replace(/\s+/g, " ").trim();

  if (!mentioned.length) {
    return `${scene}; clear subject; one simple action; fixed 8-frame short shot; simple background; stable lighting; no scene changes; no metaphors.`;
  }

  const subject = mentioned.map((character) => {
    const fixedAppearance = character.appearance || "specified appearance and clothing";
    return `${character.name}, fixed appearance: ${fixedAppearance}`;
  }).join("; ");

  return `Subject & fixed appearance: ${subject}. Action & movement: ${scene || "remain still while facing forward"}. Camera: one continuous short close-to-medium shot, slow and stable. Background & lighting: simple, clearly visible, consistent lighting. Quality & consistency: 8-frame short video only, one clear motion, no camera cuts, no scene changes, preserve the same faces, hairstyles, clothing, body proportions, props, and character personalities; no ambiguous metaphors.`;
}

function buildCharacterSummary(prompt) {
  const mentioned = findMentionedCharacters(prompt);
  if (!mentioned.length) return "";
  return mentioned.map((character) => [
    `【${character.name}】`,
    `外見・服装：${character.appearance || "未登録"}`,
    `多視点基準：${character.views || "正面・横・後ろ姿を同一人物として維持"}`,
    `性格・振る舞い：${character.personality || "未登録"}`,
    `声・話し方：${character.voice || "未登録"}`
  ].join(" ／ ")).join("\n");
}

renderCharacters();

function updateCharacterSummary() {
  const summary = buildCharacterSummary(promptInput.value);
  characterSummary.hidden = !summary;
  characterSummaryText.textContent = summary;
}

promptInput.addEventListener("input", updateCharacterSummary);

copyPromptButton.addEventListener("click", async () => {
  const prompt = promptInput.value.trim();
  if (!prompt) {
    copyStatus.textContent = "先に上の入力欄へ動画の内容を書いてください。";
    promptInput.focus();
    return;
  }
  updateCharacterSummary();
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

async function startGeneration() {
  const prompt = promptInput.value.trim();
  if (!prompt) {
    promptStatus.textContent = "作りたい動画の内容を入力してください。";
    promptInput.focus();
    return;
  }
  updateCharacterSummary();

  const enhancedPrompt = buildEnhancedPrompt(prompt);
  let copied = false;

  demoSection.hidden = false;
  demoStatus.textContent = "生成画面を開いています。完了したら、入力欄に貼り付けて「Generate」を押してください。";
  promptStatus.textContent = "生成画面を開きました。文章のコピーは自動で試みています。";

  if (demoFrame.dataset.loaded !== "true") {
    demoFrame.src = demoUrl;
    demoFrame.dataset.loaded = "true";
    demoFrame.addEventListener("load", () => {
      demoStatus.textContent = "生成画面を開きました。入力欄に貼り付けて「Generate」を押してください。";
    }, { once: true });
  }

  demoSection.scrollIntoView({ behavior: "smooth", block: "start" });

  try {
    await Promise.race([
      navigator.clipboard.writeText(enhancedPrompt),
      new Promise((resolve) => setTimeout(resolve, 800))
    ]);
    copied = true;
  } catch {
    copied = false;
  }

  if (copied) {
    promptStatus.textContent = `入力文をコピーしました。長さ設定（${selectedDuration === "unlimited" ? "無制限" : `${selectedDuration}秒`}）は反映されず、8フレーム固定です。`;
    copyStatus.textContent = "コピーしました。生成画面に貼り付けてください。";
  } else {
    promptStatus.textContent = "自動コピーできませんでした。「文章をコピー」ボタンからコピーして貼り付けてください。";
  }
}

document.querySelector("#start-demo").addEventListener("click", startGeneration);
promptForm.addEventListener("submit", (event) => {
  event.preventDefault();
  startGeneration();
});
