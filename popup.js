// Popup: lets the user save their hourly wage.

const wageInput = document.querySelector("#wage");
const saveButton = document.querySelector("#save");
const status = document.querySelector("#status");
const inputBox = document.querySelector(".input-box");

// Step 1 (Friday): EVENT. When the Save button is clicked, read the input and save it.
// MDN: https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/Events
saveButton.addEventListener("click", async() => {
  // TODO: read wageInput.value, check it is a positive number,
  // then chrome.storage.sync.set({ wage: ... }) and show a message in `status`.
  // Docs: https://developer.chrome.com/docs/extensions/reference/api/storage
  const wage = Number(wageInput.value);
  // The error look from Figma is a CSS class we turn on and off.
  // MDN: https://developer.mozilla.org/en-US/docs/Web/API/Element/classList
  const isValid = wage > 0;
  status.classList.toggle("is-warning", !isValid);
  inputBox.classList.toggle("is-error", !isValid);
  saveButton.classList.toggle("is-error", !isValid);
  if (isValid) {
    await chrome.storage.sync.set({wage});
    status.textContent = "Your wage has been successfully saved!";

  } else {
    status.textContent = "I don't think you can afford anything here.";
  }
});

// Step 2 (Friday): when the popup opens, show the saved wage in the input.


async function showSavedWage() {
  const {wage} = await chrome.storage.sync.get("wage");
  if (wage) {
    wageInput.value = wage;
  }
}

showSavedWage();