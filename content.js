// Feature 1: price -> hours of work.
// Runs on every page matched in manifest.json.

const DEFAULT_WAGE = 1000;
let currentWage = DEFAULT_WAGE;

// Step 1 (Thursday): prove the script runs.
console.log("[shopping-addiction-antidote] content script loaded");

// Step 2: find prices on the page.
// Hint: start by logging the elements Amazon uses, then try matching text with a regex.
// MDN: https://developer.mozilla.org/en-US/docs/Web/API/Document/querySelectorAll
function findPriceElements() {
  const productPrice = document.querySelectorAll(".a-price");
  return productPrice;
}

// Step 3: turn text like "$49.99" into the number 49.99.
// MDN: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Regular_expressions
function parsePrice(text) {
  const priceString = text.match(/[\d,]+/);
  if (priceString === null) {
    return null
  } else {
    return parseFloat(priceString[0].replaceAll(",", ""));
  }
}

// Step 4: price / wage = hours. Decide how to round and how to word it
// (e.g. "3.1 hrs of your life").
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
  // The Figma design highlights the numbers and underlines the units, so the message is now small HTML pieces.
  // Safe to use as HTML: it only contains numbers and words we wrote, never text from the page.
  return `<span class="msg-lead">It costs you</span>
    <span class="msg-group"><span class="msg-num msg-num-hours">${roundedHour}</span><span class="msg-unit">${hourText}</span></span>
    <span>&amp;</span>
    <span class="msg-group"><span class="msg-num msg-num-minutes">${roundedMinute}</span><span class="msg-unit">${minuteText}</span></span>
    <span class="msg-tail">of labor!</span>`
}

// Prices inside these boxes are small, so they get the short version of the message (just "2 hours & 50 minutes").
// Add more selectors here, separated by commas, when you find other small boxes.
const COMPACT_SELECTOR = ".dimension-values-carousel";

// Step 5: show the result next to the price.
// MDN: https://developer.mozilla.org/en-US/docs/Web/API/Document/createElement
// Also hide the real price so only the hours text is visible. Two ways to try:
// - change its style: https://developer.mozilla.org/en-US/docs/Web/API/HTMLElement/style
// - add a CSS class in styles.css and toggle it: https://developer.mozilla.org/en-US/docs/Web/API/Element/classList
function showActualPrice (priceElement, message) {
  // Two boxes like the Figma frame: a yellow outer one and a white inner one that holds the text.
  // MDN: https://developer.mozilla.org/en-US/docs/Web/API/Element/innerHTML
  const newDiv = document.createElement("div");
  const body = document.createElement("div");
  body.classList.add("actual-price-body");
  body.innerHTML = message;
  newDiv.append(body);
  newDiv.classList.add("actual-price-mess");
  // closest() walks up from the price and returns the first parent that matches, or null.
  // MDN: https://developer.mozilla.org/en-US/docs/Web/API/Element/closest
  if (priceElement.closest(COMPACT_SELECTOR)) {
    newDiv.classList.add("actual-price-mess--compact");
  }
  priceElement.after(newDiv);
  priceElement.style.display = "none";
}

// Step 6 (Friday): read the wage the user saved in the popup. This is async.
// MDN: https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/Asynchronous_JavaScript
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

async function main() {
  currentWage = await getWage();
  replacePrices(currentWage);
}
main();

// Step 7: update the page when the wage is saved in the popup, without a reload.
// Remove the old badges first, otherwise every price gets a second one.
// MDN: https://developer.mozilla.org/en-US/docs/Web/API/Element/remove
// Docs: https://developer.chrome.com/docs/extensions/reference/api/storage#event-onChanged
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === "sync" && changes.wage) {
    document.querySelectorAll(".actual-price-mess").forEach((badge) => badge.remove());
    currentWage = changes.wage.newValue;
    const priceElements = findPriceElements();
    for (let p = 0; p < priceElements.length; p++) {
      delete priceElements[p].dataset.conversionDone
    }
    replacePrices(currentWage);
  }
});

// Step 8: prices that load later (carousels, scrolling). Watch the page for new elements.
// Amazon changes the page hundreds of times in a burst, so we wait until it is quiet for 200ms and run once (debounce).
// MDN: https://developer.mozilla.org/en-US/docs/Web/API/MutationObserver
// MDN: https://developer.mozilla.org/en-US/docs/Web/API/Window/setTimeout
let debounceTimer;
const observer = new MutationObserver(() => {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    replacePrices(currentWage);
  }, 200);
});
observer.observe(document.body, {childList: true, subtree: true});