const operationNames = {
  addition: "Additions",
  soustraction: "Soustractions",
  multiplication: "Multiplications",
  division: "Divisions"
};

const operationSymbols = {
  addition: "+",
  soustraction: "−",
  multiplication: "×",
  division: "÷"
};

const storageKey = "operations-exercices-joueurs-v1";
const storageNotice = document.getElementById("storageNotice");
const storageError = document.getElementById("storageError");
let currentOperation = "addition";
let currentProblems = [];
let hasSubmitted = false;
let practiceRequested = false;
let storageReady = true;
let playerData = { players: [], selectedPlayerId: "" };
let displayTimer = null;
let displayIndex = 0;
let displayRemaining = 10;
let displayPaused = false;
let displayCorrections = false;

const cards = document.querySelectorAll(".operation-card");
const exerciseCount = document.getElementById("exerciseCount");
const minValue = document.getElementById("minValue");
const maxValue = document.getElementById("maxValue");
const secondMax = document.getElementById("secondMax");
const secondRange = document.getElementById("secondRange");
const secondLabel = document.getElementById("secondLabel");
const rangeLegend = document.getElementById("rangeLegend");
const showAnswers = document.getElementById("showAnswers");
const problemGrid = document.getElementById("problemGrid");
const worksheetTitle = document.getElementById("worksheetTitle");
const worksheetPlayer = document.getElementById("worksheetPlayer");
const worksheetDate = document.getElementById("worksheetDate");
const worksheetScore = document.getElementById("worksheetScore");
const practiceMode = document.getElementById("practiceMode");
const modeNote = document.getElementById("modeNote");
const practiceActions = document.getElementById("practiceActions");
const practiceMessage = document.getElementById("practiceMessage");
const submitAnswersButton = document.getElementById("submitAnswersButton");
const displayMode = document.getElementById("displayMode");
const displayActions = document.getElementById("displayActions");
const startDisplayButton = document.getElementById("startDisplayButton");
const displayOverlay = document.getElementById("displayOverlay");
const closeDisplayButton = document.getElementById("closeDisplayButton");
const displayPhase = document.getElementById("displayPhase");
const displayProgress = document.getElementById("displayProgress");
const displayExpression = document.getElementById("displayExpression");
const displayAnswer = document.getElementById("displayAnswer");
const displayCountdown = document.getElementById("displayCountdown");
const previousDisplayButton = document.getElementById("previousDisplayButton");
const pauseDisplayButton = document.getElementById("pauseDisplayButton");
const nextDisplayButton = document.getElementById("nextDisplayButton");
const displaySeconds = document.getElementById("displaySeconds");
const correctionSeconds = document.getElementById("correctionSeconds");
const playerForm = document.getElementById("playerForm");
const playerName = document.getElementById("playerName");
const playerSelect = document.getElementById("playerSelect");
const deletePlayerButton = document.getElementById("deletePlayerButton");
const playerSummary = document.getElementById("playerSummary");
const scoreHistory = document.getElementById("scoreHistory");

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function formatNumber(value) {
  return value.toLocaleString("fr-FR");
}

function getStoredNumber(input, fallback) {
  const value = Number(input.value);
  return Number.isFinite(value) ? Math.floor(value) : fallback;
}

function isValidPlayerData(data) {
  return data && Array.isArray(data.players) &&
    (typeof data.selectedPlayerId === "string" || data.selectedPlayerId === null) &&
    data.players.every(player =>
      player && typeof player.id === "string" && typeof player.name === "string" &&
      Array.isArray(player.scores) && player.scores.every(score =>
        score && typeof score.date === "string" && operationNames[score.operation] &&
        Number.isInteger(score.score) && Number.isInteger(score.total) &&
        score.total > 0 && score.score >= 0 && score.score <= score.total
      )
    );
}

function showStorageFailure(message) {
  storageReady = false;
  storageNotice.hidden = true;
  storageError.textContent = message;
  storageError.hidden = false;
  renderPlayers();
}

function loadPlayerData() {
  try {
    const savedData = localStorage.getItem(storageKey);
    if (savedData === null) return;

    const parsedData = JSON.parse(savedData);
    if (!isValidPlayerData(parsedData)) {
      throw new Error("format invalide");
    }

    playerData = {
      players: parsedData.players,
      selectedPlayerId: parsedData.selectedPlayerId || ""
    };
  } catch (error) {
    showStorageFailure("Impossible de lire les profils enregistrés sur cet appareil. Les données existantes sont conservées et le mode réponse est désactivé.");
  }
}

function savePlayerData(nextData) {
  if (!storageReady) return false;

  try {
    localStorage.setItem(storageKey, JSON.stringify(nextData));
    playerData = nextData;
    return true;
  } catch (error) {
    showStorageFailure("Impossible d’enregistrer les profils ou les scores sur cet appareil. Les modifications ne seront pas conservées.");
    return false;
  }
}

function getSelectedPlayer() {
  return playerData.players.find(player => player.id === playerData.selectedPlayerId) || null;
}

function updateWorksheetHeader() {
  const selectedPlayer = getSelectedPlayer();
  worksheetPlayer.textContent = practiceMode.checked && selectedPlayer ? selectedPlayer.name : "________________";
  worksheetDate.textContent = new Date().toLocaleDateString("fr-FR");
}

function updateModeAvailability() {
  const hasSelectedPlayer = Boolean(getSelectedPlayer());
  practiceMode.disabled = !storageReady;

  if (practiceMode.checked && (!storageReady || !hasSelectedPlayer)) {
    document.querySelector('input[name="mode"][value="worksheet"]').checked = true;
  }

  const onlineMode = practiceMode.checked;
  const displayOnlineMode = displayMode.checked;
  if (!storageReady) {
    modeNote.textContent = "Le stockage local est indisponible : les profils et les scores ne peuvent pas être enregistrés.";
  } else if (!hasSelectedPlayer) {
    modeNote.textContent = displayOnlineMode
      ? "Affichez les opérations une par une, puis lancez les corrections."
      : "Ajoutez un joueur dans « Joueurs et scores » pour activer le mode réponse.";
  } else if (onlineMode) {
    modeNote.textContent = "Saisissez vos réponses dans les champs sous les opérations, puis vérifiez-les.";
  } else if (displayOnlineMode) {
    modeNote.textContent = "Affichez les opérations une par une, puis lancez les corrections.";
  } else {
    modeNote.textContent = "Choisissez « Répondre » pour afficher les champs de saisie.";
  }
  if (onlineMode || displayOnlineMode) showAnswers.checked = false;
  showAnswers.disabled = onlineMode || displayOnlineMode;
  practiceActions.hidden = !onlineMode;
  displayActions.hidden = !displayOnlineMode;
  updateWorksheetHeader();
}

function renderPlayers() {
  playerSelect.innerHTML = "";

  if (playerData.selectedPlayerId && !getSelectedPlayer()) {
    playerData.selectedPlayerId = "";
  }

  if (playerData.players.length === 0) {
    const emptyOption = document.createElement("option");
    emptyOption.value = "";
    emptyOption.textContent = "Aucun joueur";
    playerSelect.appendChild(emptyOption);
  } else {
    playerData.players.forEach(player => {
      const option = document.createElement("option");
      option.value = player.id;
      option.textContent = player.name;
      playerSelect.appendChild(option);
    });
  }

  playerSelect.value = playerData.selectedPlayerId;
  playerSelect.disabled = !storageReady || playerData.players.length === 0;
  playerName.disabled = !storageReady;
  playerForm.querySelector('button[type="submit"]').disabled = !storageReady;
  deletePlayerButton.disabled = !storageReady || !getSelectedPlayer();
  updateModeAvailability();
  renderScoreHistory();
}

function renderScoreHistory() {
  const selectedPlayer = getSelectedPlayer();
  scoreHistory.innerHTML = "";

  if (!selectedPlayer || selectedPlayer.scores.length === 0) {
    playerSummary.textContent = selectedPlayer ? "Aucun résultat pour ce joueur." : "Ajoutez un joueur pour commencer.";
    const emptyItem = document.createElement("li");
    emptyItem.textContent = "Aucun score enregistré.";
    scoreHistory.appendChild(emptyItem);
    return;
  }

  const best = selectedPlayer.scores.reduce((top, score) =>
    score.score / score.total > top.score / top.total ? score : top
  );
  playerSummary.textContent = `${selectedPlayer.scores.length} partie${selectedPlayer.scores.length === 1 ? "" : "s"} · Meilleur résultat : ${best.score} / ${best.total}`;

  selectedPlayer.scores.slice(-5).reverse().forEach(score => {
    const item = document.createElement("li");
    const date = new Date(score.date);
    const dateLabel = Number.isNaN(date.getTime()) ? "" : date.toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" });
    item.textContent = `${dateLabel} — ${operationNames[score.operation]} : ${score.score} / ${score.total}`;
    scoreHistory.appendChild(item);
  });
}

function createProblem() {
  let a;
  let b;
  let answer;
  let text;

  const operationMin = getStoredNumber(minValue, 0);
  const operationMax = Math.max(getStoredNumber(maxValue, operationMin), operationMin);
  const optionalMin = Math.max(operationMin, 1);
  const optionalMax = Math.max(getStoredNumber(secondMax, optionalMin), optionalMin);

  switch (currentOperation) {
    case "addition":
      a = randomInt(operationMin, operationMax);
      b = randomInt(operationMin, optionalMax);
      answer = a + b;
      text = `${formatNumber(a)} + ${formatNumber(b)} =`;
      break;
    case "soustraction":
      a = randomInt(operationMin, operationMax);
      b = randomInt(operationMin, Math.min(optionalMax, a));
      answer = a - b;
      text = `${formatNumber(a)} − ${formatNumber(b)} =`;
      break;
    case "multiplication":
      a = randomInt(operationMin, operationMax);
      b = randomInt(operationMin, optionalMax);
      answer = a * b;
      text = `${formatNumber(a)} × ${formatNumber(b)} =`;
      break;
    case "division":
      b = randomInt(optionalMin, optionalMax);
      const quotient = randomInt(operationMin, operationMax);
      a = b * quotient;
      answer = quotient;
      text = `${formatNumber(a)} ÷ ${formatNumber(b)} =`;
      break;
  }

  let expectedAnswer = answer;
  const holesMode = document.querySelector('input[name="format"]:checked').value === "holes";
  if (holesMode) {
    const symbol = operationSymbols[currentOperation];
    const hole = randomInt(0, 2);
    if (hole === 0) {
      text = `□ ${symbol} ${formatNumber(b)} = ${formatNumber(answer)}`;
      expectedAnswer = a;
    } else if (hole === 1) {
      text = `${formatNumber(a)} ${symbol} □ = ${formatNumber(answer)}`;
      expectedAnswer = b;
    } else {
      text = `${formatNumber(a)} ${symbol} ${formatNumber(b)} = □`;
    }
  }

  return { text, answer: expectedAnswer };
}

function generateWorksheet() {
  const count = Math.min(Math.max(Number(exerciseCount.value) || 10, 1), 40);
  exerciseCount.value = count;
  currentProblems = [];
  hasSubmitted = false;
  problemGrid.innerHTML = "";
  worksheetTitle.textContent = operationNames[currentOperation];
  worksheetScore.textContent = "____ / ____";
  submitAnswersButton.textContent = "Vérifier mes réponses";
  submitAnswersButton.disabled = false;
  practiceMessage.textContent = "Répondez à chaque opération, puis vérifiez vos réponses.";
  updateModeAvailability();

  for (let i = 0; i < count; i++) {
    const problem = createProblem();
    currentProblems.push(problem);
    const element = document.createElement("div");
    element.className = "problem";

    const expression = document.createElement("span");
    expression.textContent = problem.text;
    element.appendChild(expression);

    if (practiceMode.checked) {
      const input = document.createElement("input");
      input.className = "practice-answer";
      input.type = "number";
      input.step = "1";
      input.required = true;
      input.setAttribute("aria-label", `Réponse à l'opération ${i + 1}`);
      input.dataset.index = String(i);
      element.appendChild(input);
    } else if (showAnswers.checked) {
      const answer = document.createElement("span");
      answer.className = "problem-answer";
      answer.textContent = formatNumber(problem.answer);
      element.appendChild(answer);
    }

    problemGrid.appendChild(element);
  }
}

function updateOperationSettings() {
  worksheetTitle.textContent = operationNames[currentOperation];
  rangeLegend.textContent = "Grandeur des nombres";

  if (currentOperation === "division") {
    minValue.value = "0";
    maxValue.value = "10";
    secondMax.value = "10";
    secondRange.style.display = "block";
    secondLabel.textContent = "Diviseur maximum";
  } else if (currentOperation === "soustraction") {
    minValue.value = "0";
    maxValue.value = "100";
    secondMax.value = "20";
    secondRange.style.display = "block";
    secondLabel.textContent = "Nombre à soustraire maximum";
  } else if (currentOperation === "multiplication") {
    minValue.value = "0";
    maxValue.value = "10";
    secondMax.value = "10";
    secondRange.style.display = "block";
    secondLabel.textContent = "Deuxième facteur maximum";
  } else {
    minValue.value = "0";
    maxValue.value = "20";
    secondMax.value = "20";
    secondRange.style.display = "block";
    secondLabel.textContent = "Deuxième terme maximum";
  }
  generateWorksheet();
}

cards.forEach(card => {
  card.addEventListener("click", () => {
    cards.forEach(item => item.classList.remove("active"));
    card.classList.add("active");
    currentOperation = card.dataset.operation;
    updateOperationSettings();
  });
});

function stopDisplayTimer() {
  if (displayTimer) {
    window.clearInterval(displayTimer);
    displayTimer = null;
  }
}

function showDisplaySlide(index, corrections = false) {
  if (currentProblems.length === 0) return;

  stopDisplayTimer();
  displayIndex = Math.max(0, Math.min(index, currentProblems.length - 1));
  displayCorrections = corrections;
  displayPaused = false;
  pauseDisplayButton.textContent = "Pause";

  const problem = currentProblems[displayIndex];
  displayExpression.textContent = problem.text;
  displayAnswer.hidden = !corrections;

  if (corrections) {
    displayPhase.textContent = `Correction ${displayIndex + 1} / ${currentProblems.length}`;
    displayAnswer.textContent = formatNumber(problem.answer);
  } else {
    displayPhase.textContent = `Opération ${displayIndex + 1} / ${currentProblems.length}`;
  }

  const total = currentProblems.length;
  const slidePosition = displayIndex + (corrections ? total : 0);
  displayProgress.style.width = `${((slidePosition + 1) / (total * 2)) * 100}%`;
  displayRemaining = corrections
    ? Math.min(Math.max(Number(correctionSeconds.value) || 5, 1), 120)
    : Math.min(Math.max(Number(displaySeconds.value) || 10, 1), 120);
  displayCountdown.textContent = `${displayRemaining} s`;

  displayTimer = window.setInterval(() => {
    if (displayPaused) return;
    displayRemaining--;
    displayCountdown.textContent = `${displayRemaining} s`;
    if (displayRemaining <= 0) advanceDisplay();
  }, 1000);
}

function advanceDisplay() {
  if (displayCorrections) {
    if (displayIndex < currentProblems.length - 1) {
      showDisplaySlide(displayIndex + 1, true);
    } else {
      closeDisplay();
    }
    return;
  }

  if (displayIndex < currentProblems.length - 1) {
    showDisplaySlide(displayIndex + 1, false);
  } else {
    showDisplaySlide(0, true);
  }
}

function closeDisplay() {
  stopDisplayTimer();
  displayOverlay.hidden = true;
  displayPaused = false;
  document.exitFullscreen?.();
}

startDisplayButton.addEventListener("click", () => {
  displayOverlay.hidden = false;
  showDisplaySlide(0, false);
  if (displayOverlay.requestFullscreen) {
    displayOverlay.requestFullscreen().catch(() => {});
  }
});

closeDisplayButton.addEventListener("click", closeDisplay);
nextDisplayButton.addEventListener("click", advanceDisplay);
previousDisplayButton.addEventListener("click", () => {
  if (displayCorrections) {
    showDisplaySlide(Math.max(displayIndex - 1, 0), true);
  } else {
    showDisplaySlide(Math.max(displayIndex - 1, 0), false);
  }
});
pauseDisplayButton.addEventListener("click", () => {
  displayPaused = !displayPaused;
  pauseDisplayButton.textContent = displayPaused ? "Reprendre" : "Pause";
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !displayOverlay.hidden) closeDisplay();
  if (event.key === "ArrowRight" && !displayOverlay.hidden) advanceDisplay();
  if (event.key === "ArrowLeft" && !displayOverlay.hidden) previousDisplayButton.click();
});

document.getElementById("generateButton").addEventListener("click", generateWorksheet);
document.getElementById("shuffleButton").addEventListener("click", generateWorksheet);
document.getElementById("printButton").addEventListener("click", () => window.print());
showAnswers.addEventListener("change", generateWorksheet);
document.querySelectorAll('input[name="format"]').forEach(input => {
  input.addEventListener("change", generateWorksheet);
});
document.querySelectorAll('input[name="mode"]').forEach(input => {
  input.addEventListener("change", () => {
    if (input.value === "practice" && !getSelectedPlayer()) {
      practiceRequested = true;
      document.querySelector('input[name="mode"][value="worksheet"]').checked = true;
      updateModeAvailability();
      if (storageReady) playerName.focus();
      return;
    }
    practiceRequested = false;
    generateWorksheet();
  });
});

playerForm.addEventListener("submit", event => {
  event.preventDefault();
  const name = playerName.value.trim();
  if (!name) {
    playerName.focus();
    return;
  }
  if (playerData.players.some(player => player.name.toLocaleLowerCase("fr") === name.toLocaleLowerCase("fr"))) {
    storageError.textContent = "Ce nom de joueur existe déjà.";
    storageError.hidden = false;
    return;
  }

  const player = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name,
    scores: []
  };
  const nextData = {
    players: [...playerData.players, player],
    selectedPlayerId: player.id
  };
  if (savePlayerData(nextData)) {
    playerName.value = "";
    storageError.hidden = true;
    renderPlayers();
    if (practiceRequested) {
      practiceMode.checked = true;
      practiceRequested = false;
    }
    generateWorksheet();
  }
});

playerSelect.addEventListener("change", () => {
  const nextData = { ...playerData, selectedPlayerId: playerSelect.value };
  if (savePlayerData(nextData)) {
    if (practiceRequested && getSelectedPlayer()) {
      practiceMode.checked = true;
      practiceRequested = false;
    }
    renderPlayers();
    generateWorksheet();
  }
});

deletePlayerButton.addEventListener("click", () => {
  const selectedPlayer = getSelectedPlayer();
  if (!selectedPlayer || !window.confirm(`Supprimer le profil de ${selectedPlayer.name} et ses scores sur cet appareil ?`)) return;

  const remainingPlayers = playerData.players.filter(player => player.id !== selectedPlayer.id);
  const nextData = {
    players: remainingPlayers,
    selectedPlayerId: remainingPlayers.length ? remainingPlayers[0].id : ""
  };
  if (savePlayerData(nextData)) {
    renderPlayers();
    generateWorksheet();
  }
});

submitAnswersButton.addEventListener("click", () => {
  if (hasSubmitted) {
    generateWorksheet();
    return;
  }
  if (!practiceMode.checked || !getSelectedPlayer()) return;

  const inputs = problemGrid.querySelectorAll(".practice-answer");
  let correct = 0;
  inputs.forEach(input => {
    const index = Number(input.dataset.index);
    const isCorrect = input.value !== "" && Number(input.value) === currentProblems[index].answer;
    if (isCorrect) correct++;
    input.disabled = true;

    const result = document.createElement("span");
    result.className = isCorrect ? "answer-feedback correct" : "answer-feedback incorrect";
    result.textContent = isCorrect ? "✓" : `✗ ${formatNumber(currentProblems[index].answer)}`;
    result.setAttribute("aria-label", isCorrect ? "Bonne réponse" : `Bonne réponse : ${formatNumber(currentProblems[index].answer)}`);
    input.parentElement.appendChild(result);
  });

  worksheetScore.textContent = `${correct} / ${currentProblems.length}`;
  practiceMessage.textContent = `Résultat : ${correct} bonne${correct === 1 ? "" : "s"} réponse${correct === 1 ? "" : "s"} sur ${currentProblems.length}. Cliquez sur « Nouvel exercice » pour continuer.`;
  hasSubmitted = true;
  submitAnswersButton.textContent = "Nouvel exercice";

  const selectedPlayer = getSelectedPlayer();
  const score = {
    date: new Date().toISOString(),
    operation: currentOperation,
    score: correct,
    total: currentProblems.length
  };
  const nextData = {
    ...playerData,
    players: playerData.players.map(player =>
      player.id === selectedPlayer.id
        ? { ...player, scores: [...player.scores, score].slice(-100) }
        : player
    )
  };
  if (savePlayerData(nextData)) {
    storageError.hidden = true;
    renderPlayers();
  }
});

loadPlayerData();
if (getSelectedPlayer()) {
  practiceMode.checked = true;
}
renderPlayers();
generateWorksheet();
