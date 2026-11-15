// Feature 1: replaces prices with the hours of work they cost.

const DEFAULT_WAGE = 1000;
let currentWage = DEFAULT_WAGE;

function findPriceElements() {
  return document.querySelectorAll(".a-price");
}

function parsePrice(text) {
  const priceString = text.match(/[\d,]+/);
  if (priceString === null) {
    return null
  } else {
    return parseFloat(priceString[0].replaceAll(",", ""));
  }
}

function priceToHours(price, wage) {
  const totalMinuteToSpend = Math.round((price / wage)*60);
  const roundedHour = Math.floor(totalMinuteToSpend/60);
  const roundedMinute = totalMinuteToSpend % 60;
  let hourText;
  let minuteText;
  if (roundedHour === 1) {
    hourText = "hour"
  } else {
    hourText = "hours"
  }
  if (roundedMinute === 1) {
    minuteText = "minute"
  } else {
    minuteText = "minutes"
  }
  // Safe as HTML: only numbers and our own words, never text from the page.
  return `<span class="msg-lead">It costs you</span>
    <span class="msg-group"><span class="msg-num msg-num-hours">${roundedHour}</span><span class="msg-unit">${hourText}</span></span>
    <span>&amp;</span>
    <span class="msg-group"><span class="msg-num msg-num-minutes">${roundedMinute}</span><span class="msg-unit">${minuteText}</span></span>
    <span class="msg-tail">of labor!</span>`
}

// Prices inside these boxes are small, so they get the short message. Comma-separate to add more.
const COMPACT_SELECTOR = ".dimension-values-carousel";

function showActualPrice (priceElement, message) {
  const newDiv = document.createElement("div");
  const body = document.createElement("div");
  body.classList.add("actual-price-body");
  body.innerHTML = message;
  newDiv.append(body);
  newDiv.classList.add("actual-price-mess");
  if (priceElement.closest(COMPACT_SELECTOR)) {
    newDiv.classList.add("actual-price-mess--compact");
  }
  priceElement.after(newDiv);
  priceElement.style.display = "none";
}

async function getWage() {
  const {wage} = await chrome.storage.sync.get("wage");
  if (wage) {
    return wage
  } else {
    return DEFAULT_WAGE;
  }
}

function replacePrices(wage) {
  const priceElements = findPriceElements();
  for (let p = 0; p < priceElements.length; p++) {
    if (priceElements[p].dataset.conversionDone === "true") {continue; }
    const price = parsePrice(priceElements[p].textContent);
    if (price === null) {continue; }
    const message = priceToHours(price, wage);
    showActualPrice(priceElements[p], message);
    priceElements[p].dataset.conversionDone = "true";
  }
}

// Only runs while the popup's mode is "hours". The flag stops a double start or double stop.
// Names end in "Prices" because content.js and runaway.js share one global scope.
let pricesOn = false;

async function startPrices() {
  if (pricesOn) return;
  pricesOn = true;
  currentWage = await getWage();
  replacePrices(currentWage);
  observer.observe(document.body, {childList: true, subtree: true});
}

// Undo everything: stop watching, remove the badges, show the real prices again.
function stopPrices() {
  if (!pricesOn) return;
  pricesOn = false;
  observer.disconnect();
  clearTimeout(debounceTimer);
  document.querySelectorAll(".actual-price-mess").forEach((badge) => badge.remove());
  document.querySelectorAll('[data-conversion-done="true"]').forEach((price) => {
    price.style.display = "";
    delete price.dataset.conversionDone;
  });
}

// React to popup changes without a page reload.
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === "sync" && changes.mode) {
    if (changes.mode.newValue === "hours") startPrices();
    else stopPrices();
  }
  // New wage: remove the old badges first, otherwise every price gets a second one.
  if (areaName === "sync" && changes.wage && pricesOn) {
    document.querySelectorAll(".actual-price-mess").forEach((badge) => badge.remove());
    currentWage = changes.wage.newValue;
    const priceElements = findPriceElements();
    for (let p = 0; p < priceElements.length; p++) {
      delete priceElements[p].dataset.conversionDone
    }
    replacePrices(currentWage);
  }
});

// Prices that load later (carousels, scrolling). Amazon changes the page in bursts,
// so wait until it is quiet for 200ms and run once (debounce).
let debounceTimer;
const observer = new MutationObserver(() => {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    replacePrices(currentWage);
  }, 200);
});

// Before Play was ever pressed, mode is undefined, so default to "hours".
async function initPrices() {
  const {mode = "hours"} = await chrome.storage.sync.get("mode");
  if (mode === "hours") startPrices();
}
initPrices();
