// Get the toggle button
const toggleDoodleBtn = document.getElementById('toggleDoodle');
const toggleLabel = document.getElementById('toggleLabel');
const statusDot = document.getElementById('statusDot');

document.getElementById('openSettings').addEventListener('click', () => {
  chrome.runtime.openOptionsPage();
});

// Listen for clicks on the toggle button
toggleDoodleBtn.addEventListener('click', () => {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (!tabs[0]) return;
    sendToggleMessage(tabs[0].id, false);
  });
});

function sendToggleMessage(tabId, retriedAfterInjection) {
  chrome.tabs.sendMessage(tabId, { action: 'toggleDoodleMode' }, (response) => {
    if (chrome.runtime.lastError) {
      if (retriedAfterInjection) {
        console.error('Could not reach the doodle content script:', chrome.runtime.lastError.message);
        return;
      }

      // Static content scripts normally handle this. Inject only for an already
      // open tab that did not receive the extension script after installation.
      chrome.scripting.executeScript({ target: { tabId }, files: ['content.js'] }, () => {
        if (chrome.runtime.lastError) {
          console.error('Could not inject the doodle content script:', chrome.runtime.lastError.message);
          return;
        }
        sendToggleMessage(tabId, true);
      });
    } else if (response && response.success) {
      updateButtonState();
      setTimeout(() => window.close(), 300);
    }
  });
}

// Update button state based on whether doodle is active
function updateButtonState() {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (!tabs[0]) {
      setButtonState(false);
      return;
    }
    chrome.tabs.sendMessage(tabs[0].id, { action: 'checkDoodleMode' }, (response) => {
      if (chrome.runtime.lastError) {
        setButtonState(false);
      } else if (response && response.active) {
        setButtonState(true);
      } else {
        setButtonState(false);
      }
    });
  });
}

function setButtonState(active) {
  toggleLabel.textContent = active ? 'Finish drawing' : 'Start drawing';
  toggleDoodleBtn.className = active
    ? 'tw:flex tw:min-h-11 tw:w-full tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:bg-stone-700 tw:px-4 tw:py-3 tw:text-sm tw:font-semibold tw:text-white tw:shadow-sm tw:transition tw:hover:bg-stone-800 tw:focus-visible:outline-2 tw:focus-visible:outline-offset-2 tw:focus-visible:outline-amber-700'
    : 'tw:flex tw:min-h-11 tw:w-full tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:bg-emerald-900 tw:px-4 tw:py-3 tw:text-sm tw:font-semibold tw:text-white tw:shadow-sm tw:transition tw:hover:bg-emerald-950 tw:focus-visible:outline-2 tw:focus-visible:outline-offset-2 tw:focus-visible:outline-amber-700';
  statusDot.className = active
    ? 'tw:size-2 tw:rounded-full tw:bg-emerald-600 tw:shadow-[0_0_0_3px_#e9eee5]'
    : 'tw:size-2 tw:rounded-full tw:bg-stone-300';
  statusDot.setAttribute('aria-label', active ? 'Drawing active' : 'Drawing inactive');
  toggleDoodleBtn.setAttribute('aria-pressed', String(active));
}

// Check initial state when popup opens
updateButtonState();
