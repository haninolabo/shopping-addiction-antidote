// Popup: lets the user save their hourly wage.

const wageInput = document.querySelector("#wage");
const saveButton = document.querySelector("#save");
const status = document.querySelector("#status");

// Step 1 (Friday): EVENT. When the Save button is clicked, read the input and save it.
// MDN: https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/Events
saveButton.addEventListener("click", async() => {
  // TODO: read wageInput.value, check it is a positive number,
  // then chrome.storage.sync.set({ wage: ... }) and show a message in `status`.
  // Docs: https://developer.chrome.com/docs/extensions/reference/api/storage
  const wage = Number(wageInput.value);
  if (wage > 0) {
    await chrome.storage.sync.set({wage});
    status.textContent = "saved";
    
  } else {
    status.textContent = "i don't think you can afford anything here";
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