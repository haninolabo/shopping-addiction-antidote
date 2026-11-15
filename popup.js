// Popup: pick a mode, and set the hourly wage for the "hours" mode.

const wageInput = document.querySelector("#wage");
const saveButton = document.querySelector("#save");
const statusText = document.querySelector("#status");
const inputBox = document.querySelector(".input");
const playButton = document.querySelector("#play");
const backButton = document.querySelector("#back");
const clearButton = document.querySelector("#clear");
const landingScreen = document.querySelector("#landing-screen")
const wageSetting = document.querySelector("#wage-setting");
const clearOptionButton = document.querySelector("#clear-option");
const modeRadios = document.querySelectorAll('input[name="mode"]');

function getPickedMode() {
  const picked = document.querySelector('input[name="mode"]:checked');
  return picked ? picked.value : null;
}

// Play is disabled while no option is picked.
function updatePlayButton() {
  playButton.disabled = getPickedMode() === null;
}

modeRadios.forEach((radio) => radio.addEventListener("change", updatePlayButton));

// Only unchecks the radios. Nothing changes on Amazon until Play is pressed.
clearOptionButton.addEventListener("click", () => {
  modeRadios.forEach((radio) => { radio.checked = false; });
  updatePlayButton();
})

// The pages hear about the new mode through chrome.storage.onChanged in content.js and runaway.js.
playButton.addEventListener("click", async() => {
  const mode = getPickedMode();
  if (mode === null) return;
  await chrome.storage.sync.set({mode});
  if (mode === "hours") {
    landingScreen.hidden = true;
    wageSetting.hidden = false;
  } else {
    window.close();
  }
})

backButton.addEventListener("click", () => {
    landingScreen.hidden = false;
    wageSetting.hidden = true;
})

clearButton.addEventListener("click", () => {
  wageInput.value = "";
})

saveButton.addEventListener("click", async() => {
  // The input shows commas (12,000), so take them out before turning the text into a number.
  const wage = Number(wageInput.value.replaceAll(",", ""));
  const isValid = wage > 0;
  statusText.classList.toggle("is-warning", !isValid);
  inputBox.classList.toggle("is-error", !isValid);
  saveButton.classList.toggle("is-error", !isValid);
  if (isValid) {
    await chrome.storage.sync.set({wage});
    statusText.textContent = "Your wage has been successfully saved!";

  } else {
    statusText.textContent = "I don't think you can afford anything here.";
  }
});

// Shows the wage with thousands commas while typing. The saved value stays a plain number.
function formatWage(text) {
  const digits = text.replace(/\D/g, "");   // \D = anything that is not a digit
  return digits ? Number(digits).toLocaleString("en-US") : "";
}

wageInput.addEventListener("input", () => {
  wageInput.value = formatWage(wageInput.value);
});

async function showSavedWage() {
  const {wage} = await chrome.storage.sync.get("wage");
  if (wage) {
    wageInput.value = formatWage(String(wage));
  }
}

showSavedWage();

// Check the radio of the mode that is running now. With no saved mode, the "hours" radio
// (checked in the HTML) stays checked.
async function showSavedMode() {
  const {mode} = await chrome.storage.sync.get("mode");
  const radio = document.querySelector(`input[name="mode"][value="${mode}"]`);
  if (radio) radio.checked = true;
  updatePlayButton();
}

showSavedMode();
