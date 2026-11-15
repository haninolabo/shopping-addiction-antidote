// Feature 2: "catch me buy if you can". Add to cart and Buy now run from the cursor and leave stamps behind.

const runDistance = 240;
const lastRun = new Map();
const margin = 20;
const words = ["check your balance first", "buy later", "drop the cart", "do you really need this?", "you have better hobbies", "you already have this", "maybe next time", "close the window", "are we deadass?", "how about no?", "nature is dying", "alexa for no shopping", "touch grass", "overconsuming is so 2008"];
const trail = [];
const maxWords = 300;

// Each real button gets one stand-in ("runner") that lives in <body>, where no parent can trap or clip it.
// Map: real button -> its runner.
const runners = new Map();

function getRunner(button) {
    if (runners.has(button)) return runners.get(button);

    const rect = button.getBoundingClientRect();
    const runner = button.cloneNode(true);
    runner.removeAttribute("id");
    runner.querySelectorAll("[id]").forEach(el => el.removeAttribute("id"));

    // position: fixed (styles.css) uses the same window coordinates as rect
    runner.classList.add("runaway-button");
    runner.style.left = rect.left + "px";
    runner.style.top = rect.top + "px";
    runner.style.width = rect.width + "px";

    // a click on the runner clicks the real button, which is still inside Amazon's form
    runner.addEventListener("click", () => {
        const realInput = button.querySelector("input");
        if (realInput) realInput.click();
    });

    document.body.appendChild(runner);
    // hidden but still taking up its space, so the buy box keeps its layout
    button.style.visibility = "hidden";
    runners.set(button, runner);
    return runner;
}

function distanceToCursor(button, event) {
    if (!button) return;
    let rect = button.getBoundingClientRect();
    let centerX = rect.left+rect.width/2;
    let centerY = rect.top+rect.height/2;
    let actualDistance = Math.hypot(event.clientX - centerX, event.clientY - centerY);
    if (actualDistance === 0) return;
    let directionX = (centerX - event.clientX)/actualDistance;
    let directionY = (centerY - event.clientY)/actualDistance;
    return {centerX, centerY, actualDistance, directionX, directionY};
}

function leaveWord(button, rect) {
    const word = button.cloneNode(true);
    word.removeAttribute("id");
    word.querySelectorAll("[id]").forEach(el => 
        el.removeAttribute("id")
    )
    word.classList.remove("runaway-button");
    word.classList.add("clone-runaway-text");
    const size = 0.25 + Math.random() * 3;
    word.style.transform = `scale(${size})`;

    const cloneButtonText = words[Math.floor(Math.random() * words.length)];
    const label = word.querySelector(".a-button-text");
    if (label) {
        label.textContent = cloneButtonText
    };
    const input = word.querySelector("input");
    if (input) {
        input.value = cloneButtonText;
    }

    word.style.left = rect.left + window.scrollX + "px";
    word.style.top = rect.top + window.scrollY + "px";

    document.body.appendChild(word);
    trail.push(word);
    if (trail.length > maxWords) {
        trail.shift().remove();
    }

}

function buttonRunAway(info, button) {
    if (!button) return;
    const randomJump = 100 + Math.random() * 300;
    if (info && info.actualDistance < runDistance) {
        // first dash: swap the real button for its runner (the real one never has this class)
        if (!button.classList.contains("runaway-button")) button = getRunner(button);
        const last = lastRun.get(button) || 0;
        if (Date.now() - last < 300) {
            return
        }
        lastRun.set(button, Date.now());
        const rect = button.getBoundingClientRect();
        
        leaveWord(button, rect);
        
        let xOffset = info.directionX * randomJump;
        let yOffset = info.directionY * randomJump;
        // where the button would land, before bouncing off the window edges
        const targetLeft = rect.left + xOffset;
        const targetRight = rect.right + xOffset;
        const targetTop = rect.top + yOffset;
        const targetBottom = rect.bottom + yOffset;
        if (targetRight >= window.innerWidth - margin) {
            const overDistance = targetRight - (window.innerWidth - margin);
            xOffset = xOffset - 2*overDistance;
        }
        if (targetLeft <= margin) {
            const overDistance = margin - targetLeft;
            xOffset = xOffset + 2*overDistance;
        }
        if (targetTop <= margin) {
            const overDistance = margin - targetTop;
            yOffset = yOffset + 2*overDistance;
        }
        if (targetBottom >= window.innerHeight - margin) {
            const overDistance = targetBottom - (window.innerHeight - margin);
            yOffset = yOffset - 2*overDistance;
        }
        const currentX = gsap.getProperty(button, "x");
        const currentY = gsap.getProperty(button, "y");
        const newPos = {x: currentX + xOffset, y: currentY + yOffset};
    
        gsap.to(button, {
            x: newPos.x,
            y: newPos.y,
            duration: 2,
            ease: "elastic.out(1, 0.3)",
            overwrite: "auto"
        })
    }
}

// The handler has a name (not an anonymous arrow function) so stopRunaway can remove it again.
function onMouseMove(move) {
    const cartInput = document.querySelector("#add-to-cart-button");
    const addToCartButton = cartInput? cartInput.closest(".a-button") : null;
    const buyInput = document.querySelector("#buy-now-button");
    const buyNowButton = buyInput? buyInput.closest(".a-button") : null;
    // once a button has a runner, the runner is the one that moves, so measure that instead
    const cartTarget = runners.get(addToCartButton) || addToCartButton;
    const buyTarget = runners.get(buyNowButton) || buyNowButton;
    buttonRunAway(distanceToCursor(cartTarget, move), cartTarget);
    buttonRunAway(distanceToCursor(buyTarget, move), buyTarget);
}

// Only runs while the popup's mode is "runaway". The flag stops a second listener being added.
let runawayOn = false;

function startRunaway() {
    if (runawayOn) return;
    runawayOn = true;
    document.addEventListener("mousemove", onMouseMove);
}

// Undo everything: stop listening, delete runners and stamps, show the real buttons again.
function stopRunaway() {
    if (!runawayOn) return;
    runawayOn = false;
    document.removeEventListener("mousemove", onMouseMove);
    runners.forEach((runner, realButton) => {
        gsap.killTweensOf(runner);
        runner.remove();
        realButton.style.visibility = "";
    });
    runners.clear();
    lastRun.clear();
    trail.forEach((word) => word.remove());
    trail.length = 0;
}

// No default here, so a fresh install shows prices only.
async function initRunaway() {
    const {mode} = await chrome.storage.sync.get("mode");
    if (mode === "runaway") startRunaway();
}
initRunaway();

// Mode switched in the popup: turn on or off right away, without a page refresh.
chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === "sync" && changes.mode) {
        if (changes.mode.newValue === "runaway") startRunaway();
        else stopRunaway();
    }
});
