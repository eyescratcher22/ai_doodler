// Get the toggle button
const toggleDoodleBtn = document.getElementById('toggleDoodle');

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
    chrome.tabs.sendMessage(tabs[0].id, { action: 'checkDoodleMode' }, (response) => {
      if (chrome.runtime.lastError) {
        toggleDoodleBtn.textContent = 'Enable Doodle Mode';
        toggleDoodleBtn.classList.remove('active');
      } else if (response && response.active) {
        toggleDoodleBtn.textContent = 'Disable Doodle Mode';
        toggleDoodleBtn.classList.add('active');
      } else {
        toggleDoodleBtn.textContent = 'Enable Doodle Mode';
        toggleDoodleBtn.classList.remove('active');
      }
    });
  });
}

// Check initial state when popup opens
updateButtonState();
