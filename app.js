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

let currentOperation = "addition";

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

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function formatNumber(value) {
  return value.toLocaleString("fr-FR");
}

function createProblem() {
  let a;
  let b;
  let answer;
  let text;

  const operationMin = Number(minValue.value) || 0;
  const operationMax = Math.max(Number(maxValue.value) || 0, operationMin);
  const optionalMax = Math.max(Number(secondMax.value) || 1, 1);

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
      if (b > a) b = randomInt(operationMin, a);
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
      b = randomInt(Math.max(operationMin, 1), optionalMax);
      const quotient = randomInt(operationMin, operationMax);
      a = b * quotient;
      answer = quotient;
      text = `${formatNumber(a)} ÷ ${formatNumber(b)} =`;
      break;
  }

  const holesMode = document.querySelector('input[name="format"]:checked').value === "holes";
  if (holesMode) {
    const symbol = operationSymbols[currentOperation];
    const hole = randomInt(0, 2);
    if (hole === 0) {
      text = `□ ${symbol} ${formatNumber(b)} = ${formatNumber(answer)}`;
    } else if (hole === 1) {
      text = `${formatNumber(a)} ${symbol} □ = ${formatNumber(answer)}`;
    } else {
      text = `${formatNumber(a)} ${symbol} ${formatNumber(b)} = □`;
    }
  }

  return { text, answer };
}

function generateWorksheet() {
  const count = Math.min(Math.max(Number(exerciseCount.value) || 10, 1), 40);
  exerciseCount.value = count;
  problemGrid.innerHTML = "";
  worksheetTitle.textContent = operationNames[currentOperation];

  for (let i = 0; i < count; i++) {
    const problem = createProblem();
    const element = document.createElement("div");
    element.className = "problem";

    const expression = document.createElement("span");
    expression.textContent = problem.text;
    element.appendChild(expression);

    if (showAnswers.checked) {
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

document.getElementById("generateButton").addEventListener("click", generateWorksheet);
document.getElementById("shuffleButton").addEventListener("click", generateWorksheet);
document.getElementById("printButton").addEventListener("click", () => window.print());
showAnswers.addEventListener("change", generateWorksheet);

generateWorksheet();
