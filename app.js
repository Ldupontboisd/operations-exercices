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
const secondMin = document.getElementById("secondMin");
const allowRemainder = document.getElementById("allowRemainder");
const remainderField = document.getElementById("remainderField");
const secondMax = document.getElementById("secondMax");
const firstRangeTitle = document.getElementById("firstRangeTitle");
const secondRangeTitle = document.getElementById("secondRangeTitle");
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
const qrBlock = document.getElementById("qrBlock");
const qrImage = document.getElementById("qrImage");

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function formatNumber(value) {
  return value.toLocaleString("fr-FR", { useGrouping: false });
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

function getRange(minInput, maxInput, lowest = -Infinity) {
  const min = Math.max(getStoredNumber(minInput, lowest === -Infinity ? 0 : lowest), lowest);
  const max = Math.max(getStoredNumber(maxInput, min), min);
  return { min, max };
}

function computeAnswer(operation, a, b) {
  switch (operation) {
    case "addition": return a + b;
    case "soustraction": return a - b;
    case "multiplication": return a * b;
    default: return Math.floor(a / b);
  }
}

// hole : -1 (opération classique) ou 0, 1, 2 pour l'emplacement du « □ » en format à trous.
function buildProblem(operation, a, b, hole) {
  const symbol = operationSymbols[operation];
  const answer = computeAnswer(operation, a, b);
  let text = `${formatNumber(a)} ${symbol} ${formatNumber(b)} =`;
  let expectedAnswer = answer;

  if (hole === 0) {
    text = `□ ${symbol} ${formatNumber(b)} = ${formatNumber(answer)}`;
    expectedAnswer = a;
  } else if (hole === 1) {
    text = `${formatNumber(a)} ${symbol} □ = ${formatNumber(answer)}`;
    expectedAnswer = b;
  } else if (hole === 2) {
    text = `${formatNumber(a)} ${symbol} ${formatNumber(b)} = □`;
  }

  return { text, answer: expectedAnswer, a, b, hole, symbol };
}

function createProblem() {
  let a;
  let b;

  const firstRange = getRange(minValue, maxValue, currentOperation === "division" ? 0 : -Infinity);
  const secondRange = getRange(secondMin, secondMax, currentOperation === "division" ? 1 : -Infinity);

  switch (currentOperation) {
    case "addition":
      a = randomInt(firstRange.min, firstRange.max);
      b = randomInt(secondRange.min, secondRange.max);
      break;
    case "soustraction":
      // Le premier nombre doit pouvoir être au moins égal au plus petit second nombre.
      a = randomInt(Math.min(Math.max(firstRange.min, secondRange.min), firstRange.max), firstRange.max);
      b = Math.min(a, randomInt(secondRange.min, Math.max(secondRange.min, Math.min(secondRange.max, a))));
      break;
    case "multiplication":
      a = randomInt(firstRange.min, firstRange.max);
      b = randomInt(secondRange.min, secondRange.max);
      break;
    case "division": {
      if (allowRemainder.checked && document.querySelector('input[name="format"]:checked').value !== "holes") {
        // Division avec reste : dividende et diviseur dans leurs plages, quotient et reste calculés.
        b = randomInt(secondRange.min, secondRange.max);
        a = randomInt(Math.min(Math.max(firstRange.min, b), firstRange.max), firstRange.max);
        break;
      }
      // Dividende et diviseur dans leurs plages, avec un quotient entier.
      let quotient = null;
      for (let attempt = 0; attempt < 50 && quotient === null; attempt++) {
        const divisor = randomInt(secondRange.min, secondRange.max);
        const lowest = Math.ceil(firstRange.min / divisor);
        const highest = Math.floor(firstRange.max / divisor);
        if (lowest <= highest) {
          b = divisor;
          quotient = randomInt(lowest, highest);
        }
      }
      if (quotient === null) {
        b = secondRange.min;
        quotient = Math.ceil(firstRange.min / b);
      }
      a = b * quotient;
      break;
    }
  }

  const holesMode = document.querySelector('input[name="format"]:checked').value === "holes";
  return buildProblem(currentOperation, a, b, holesMode ? randomInt(0, 2) : -1);
}

function createStepLine(text, trailingDigits, underlined, subtracted = false) {
  const line = document.createElement("div");
  line.className = underlined ? "step-line step-underlined" : "step-line";
  if (subtracted) {
    const sign = document.createElement("span");
    sign.className = "step-sign";
    sign.textContent = "−";
    line.appendChild(sign);
  }
  line.append(text);
  line.style.marginRight = `${trailingDigits}ch`;
  return line;
}

// Produits partiels d'une multiplication posée (chiffre par chiffre du 2e facteur, en partant des unités).
// Le décalage est matérialisé par des zéros rouges, et chaque ligne sauf la première est précédée d'un « + ».
function getMultiplicationSteps(a, b) {
  if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < 10) return [];
  return String(b).split("").reverse().map((digit, position) => {
    const line = document.createElement("div");
    line.className = "step-line step-partial";

    if (position > 0) {
      const symbol = document.createElement("span");
      symbol.className = "stacked-symbol";
      symbol.textContent = "+";
      line.appendChild(symbol);
    }
    line.append(String(a * Number(digit)));

    if (position > 0) {
      const shift = document.createElement("span");
      shift.className = "shift-zero";
      shift.textContent = "0".repeat(position);
      line.appendChild(shift);
    }
    return line;
  });
}

// Soustractions successives d'une division posée (dividende entier, quotient entier).
function getDivisionSteps(dividend, divisor) {
  const digits = String(dividend).split("");
  const steps = [];
  let current = 0;
  let started = false;

  digits.forEach((digit, index) => {
    current = current * 10 + Number(digit);
    const quotientDigit = Math.floor(current / divisor);
    if (!started && quotientDigit === 0) return;
    started = true;
    if (quotientDigit === 0) return;

    const trailing = digits.length - 1 - index;
    if (steps.length > 0) steps.push(createStepLine(String(current), trailing, true));
    steps.push(createStepLine(String(quotientDigit * divisor), trailing, false, true));
    current -= quotientDigit * divisor;
  });

  if (steps.length > 0) steps.push(createStepLine(String(current), 0, true));
  return steps;
}

function createStackedProblem(problem, detailed) {
  const stacked = document.createElement("div");
  const result = document.createElement("div");
  result.className = "stacked-result";

  if (currentOperation === "division") {
    stacked.className = "stacked stacked-division";
    const left = document.createElement("div");
    left.className = "division-left";
    const dividend = document.createElement("div");
    dividend.className = "division-dividend";
    const steps = detailed ? getDivisionSteps(problem.a, problem.b) : [];
    dividend.textContent = formatNumber(problem.a);
    left.appendChild(dividend);
    if (steps.length > 0) {
      const list = document.createElement("div");
      list.className = "division-steps";
      list.append(...steps);
      left.appendChild(list);
    }
    const side = document.createElement("div");
    side.className = "division-side";
    const divisor = document.createElement("div");
    divisor.className = "division-divisor";
    divisor.textContent = formatNumber(problem.b);
    side.append(divisor, result);
    stacked.append(left, side);
  } else {
    stacked.className = "stacked";
    const top = document.createElement("div");
    top.className = "stacked-line";
    top.textContent = formatNumber(problem.a);
    const bottom = document.createElement("div");
    bottom.className = "stacked-line";
    const symbol = document.createElement("span");
    symbol.className = "stacked-symbol";
    symbol.textContent = problem.symbol;
    bottom.append(symbol, formatNumber(problem.b));
    stacked.append(top, bottom);

    const steps = detailed && currentOperation === "multiplication" ? getMultiplicationSteps(problem.a, problem.b) : [];
    if (steps.length > 0) {
      const partials = document.createElement("div");
      partials.className = "stacked-partials";
      partials.append(...steps);
      stacked.appendChild(partials);
    }
    stacked.appendChild(result);
  }

  return { stacked, result };
}

// Rangs du tableau de numération, des unités vers les plus grands (U, D, C, Um, Dm, Cm, UM…).
const rankLabels = [
  ["U", "Unités"], ["D", "Dizaines"], ["C", "Centaines"],
  ["Um", "Unités de mille"], ["Dm", "Dizaines de mille"], ["Cm", "Centaines de mille"],
  ["UM", "Unités de million"], ["DM", "Dizaines de million"], ["CM", "Centaines de million"]
];

function createPlaceValueRow(symbol, digits, columns) {
  const row = document.createElement("tr");
  const symbolCell = document.createElement("th");
  symbolCell.scope = "row";
  symbolCell.className = "place-symbol";
  symbolCell.textContent = symbol;
  row.appendChild(symbolCell);

  const cells = [];
  for (let column = columns - 1; column >= 0; column--) {
    const cell = document.createElement("td");
    if (column % 3 === 2 && column !== columns - 1) cell.classList.add("place-group-start");
    const digit = digits[digits.length - 1 - column];
    if (digit !== undefined) cell.textContent = digit;
    row.appendChild(cell);
    cells.push(cell);
  }
  return { row, cells };
}

// Tableau de numération d'une opération : chaque nombre est placé chiffre par chiffre dans ses colonnes.
// En mode réponse, la ligne résultat devient une seule cellule contenant le champ de saisie.
function createPlaceValueTable(problem, showResult, inputResult) {
  const toDigits = value => {
    const digits = String(Math.abs(value)).split("");
    if (value < 0) digits[0] = `−${digits[0]}`;
    return digits;
  };
  const answerDigits = toDigits(problem.answer);
  const firstDigits = toDigits(problem.a);
  const secondDigits = toDigits(problem.b);
  const columns = Math.max(3, answerDigits.length, firstDigits.length, secondDigits.length);

  const table = document.createElement("table");
  table.className = "place-table";
  const head = document.createElement("thead");
  const headRow = document.createElement("tr");
  headRow.appendChild(document.createElement("td"));
  for (let column = columns - 1; column >= 0; column--) {
    const [short, long] = rankLabels[column] || [`10^${column}`, `10^${column}`];
    const header = document.createElement("th");
    header.scope = "col";
    header.textContent = short;
    header.title = long;
    if (column % 3 === 2 && column !== columns - 1) header.classList.add("place-group-start");
    headRow.appendChild(header);
  }
  head.appendChild(headRow);

  const body = document.createElement("tbody");
  body.appendChild(createPlaceValueRow("", firstDigits, columns).row);
  body.appendChild(createPlaceValueRow(problem.symbol, secondDigits, columns).row);

  const result = createPlaceValueRow("=", showResult ? answerDigits : [], columns);
  result.row.classList.add("place-result");
  let resultTarget = null;
  if (inputResult) {
    // Une seule cellule fusionnée remplace les cases de chiffres pour accueillir le champ de saisie.
    resultTarget = result.cells[0];
    resultTarget.colSpan = columns;
    resultTarget.classList.add("place-answer-cell");
    result.cells.slice(1).forEach(cell => cell.remove());
  }
  body.appendChild(result.row);

  table.append(head, body);
  return { table, resultTarget };
}

function generateWorksheet() {
  renderWorksheet(null);
}

function renderWorksheet(preset) {
  const count = preset ? preset.length : Math.min(Math.max(Number(exerciseCount.value) || 10, 1), 40);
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

  const stackedFormat = document.querySelector('input[name="format"]:checked').value === "stacked";
  const tableFormat = document.querySelector('input[name="format"]:checked').value === "table";
  problemGrid.classList.toggle("stacked-grid", stackedFormat);
  problemGrid.classList.toggle("table-grid", tableFormat);

  for (let i = 0; i < count; i++) {
    const problem = preset ? preset[i] : createProblem();
    currentProblems.push(problem);
    const element = document.createElement("div");
    element.className = "problem";
    let answerTarget = element;

    if (stackedFormat) {
      element.classList.add("problem-stacked");
      const { stacked, result } = createStackedProblem(problem, showAnswers.checked);
      element.appendChild(stacked);
      answerTarget = result;
    } else if (tableFormat) {
      element.classList.add("problem-table");
      const { table, resultTarget } = createPlaceValueTable(problem, showAnswers.checked, practiceMode.checked);
      element.appendChild(table);
      if (resultTarget) answerTarget = resultTarget;
    } else {
      const expression = document.createElement("span");
      expression.textContent = problem.text;
      element.appendChild(expression);
    }

    if (practiceMode.checked) {
      const input = document.createElement("input");
      input.className = "practice-answer";
      input.type = "number";
      input.step = "1";
      input.required = true;
      input.setAttribute("aria-label", `Réponse à l'opération ${i + 1}`);
      input.dataset.index = String(i);
      answerTarget.appendChild(input);
    } else if (showAnswers.checked && !tableFormat) {
      const answer = document.createElement("span");
      answer.className = "problem-answer";
      answer.textContent = formatNumber(problem.answer);
      answerTarget.appendChild(answer);
    }

    problemGrid.appendChild(element);
  }

  updateQrCode();
}

const operationCodes = { addition: "a", soustraction: "s", multiplication: "m", division: "d" };
const formatCodes = { classic: "c", holes: "h", stacked: "p", table: "t" };

function getCurrentFormat() {
  return document.querySelector('input[name="format"]:checked').value;
}

// Fiche → fragment d'URL compact : « #f=<opération><format><réponses>;a,b[,trou];… »
function encodeWorksheet() {
  const header = operationCodes[currentOperation] + formatCodes[getCurrentFormat()] + (showAnswers.checked ? "1" : "0");
  const items = currentProblems.map(problem =>
    problem.hole >= 0 ? `${problem.a},${problem.b},${problem.hole}` : `${problem.a},${problem.b}`
  );
  return `f=${[header, ...items].join(";")}`;
}

function decodeWorksheet(fragment) {
  const match = /^#?f=([^&]*)/.exec(fragment);
  if (!match) return null;

  const [header, ...items] = match[1].split(";");
  const operation = Object.keys(operationCodes).find(key => operationCodes[key] === header[0]);
  const format = Object.keys(formatCodes).find(key => formatCodes[key] === header[1]);
  if (!operation || !format || !/^[01]$/.test(header[2] || "") || header.length !== 3) return null;
  if (items.length < 1 || items.length > 40) return null;

  const problems = [];
  for (const item of items) {
    if (!/^-?\d{1,9},-?\d{1,9}(,[0-2])?$/.test(item)) return null;
    const [a, b, hole] = item.split(",").map(Number);
    if (operation === "division" && b === 0) return null;
    if ((hole === undefined) === (format === "holes")) return null;
    problems.push(buildProblem(operation, a, b, hole === undefined ? -1 : hole));
  }
  return { operation, format, answers: header[2] === "1", problems };
}

function updateQrCode() {
  if (typeof qrcode !== "function" || currentProblems.length === 0) {
    qrBlock.hidden = true;
    return;
  }

  const link = `${window.location.href.split("#")[0]}#${encodeWorksheet()}`;
  try {
    const qr = qrcode(0, "L");
    qr.addData(link, "Byte");
    qr.make();
    qrImage.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 8, scalable: true });
    qrBlock.hidden = false;
    qrBlock.title = window.location.protocol === "file:"
      ? "Ce lien pointe vers un fichier local : il ne s'ouvrira que sur cet appareil."
      : "Scannez pour ouvrir cette fiche";
  } catch (error) {
    qrBlock.hidden = true;
  }
}

function applyWorksheetFromUrl() {
  const worksheet = decodeWorksheet(window.location.hash);
  if (!worksheet) return false;

  currentOperation = worksheet.operation;
  cards.forEach(card => card.classList.toggle("active", card.dataset.operation === currentOperation));
  document.querySelector(`input[name="format"][value="${worksheet.format}"]`).checked = true;
  showAnswers.checked = worksheet.answers;
  if (worksheet.answers) document.querySelector('input[name="mode"][value="worksheet"]').checked = true;
  applyOperationDefaults();
  renderWorksheet(worksheet.problems);
  return true;
}

function applyOperationDefaults() {
  worksheetTitle.textContent = operationNames[currentOperation];

  const defaults = {
    addition: { titles: ["1er terme", "2e terme"], ranges: [0, 20, 0, 20] },
    soustraction: { titles: ["Nombre de départ", "Nombre à soustraire"], ranges: [0, 100, 0, 20] },
    multiplication: { titles: ["1er facteur", "2e facteur"], ranges: [0, 10, 0, 10] },
    division: { titles: ["Dividende", "Diviseur"], ranges: [0, 100, 1, 10] }
  }[currentOperation];

  [firstRangeTitle.textContent, secondRangeTitle.textContent] = defaults.titles;
  [minValue.value, maxValue.value, secondMin.value, secondMax.value] = defaults.ranges.map(String);
  remainderField.hidden = currentOperation !== "division";
}

function updateOperationSettings() {
  applyOperationDefaults();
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
allowRemainder.addEventListener("change", generateWorksheet);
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
    const problem = currentProblems[index];
    const isCorrect = input.value !== "" && Number(input.value) === problem.answer;
    if (isCorrect) correct++;
    input.disabled = true;

    const result = document.createElement("span");
    result.className = isCorrect ? "answer-feedback correct" : "answer-feedback incorrect";
    result.textContent = isCorrect ? "✓" : `✗ ${formatNumber(problem.answer)}`;
    result.setAttribute("aria-label", isCorrect ? "Bonne réponse" : `Bonne réponse : ${formatNumber(problem.answer)}`);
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
if (!applyWorksheetFromUrl()) generateWorksheet();
