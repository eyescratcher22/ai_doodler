const keyInput = document.getElementById('apiKey');
const status = document.getElementById('saveStatus');

chrome.storage.local.get('geminiApiKey', ({ geminiApiKey }) => {
  if (geminiApiKey) {
    keyInput.value = geminiApiKey;
    status.textContent = 'A key is saved in this browser.';
  } else {
    status.textContent = 'No key saved yet.';
  }
});

document.getElementById('keyForm').addEventListener('submit', (event) => {
  event.preventDefault();
  const geminiApiKey = keyInput.value.trim();
  if (!geminiApiKey) {
    status.textContent = 'Paste a key before saving.';
    return;
  }

  chrome.storage.local.set({ geminiApiKey }, () => {
    status.textContent = chrome.runtime.lastError
      ? 'Could not save the key. Try again.'
      : 'Gemini API key saved in this browser.';
  });
});

document.getElementById('removeKey').addEventListener('click', () => {
  chrome.storage.local.remove('geminiApiKey', () => {
    keyInput.value = '';
    status.textContent = chrome.runtime.lastError
      ? 'Could not remove the key. Try again.'
      : 'Gemini API key removed.';
  });
});

document.getElementById('toggleVisibility').addEventListener('click', (event) => {
  const showKey = keyInput.type === 'password';
  keyInput.type = showKey ? 'text' : 'password';
  event.currentTarget.textContent = showKey ? 'Hide' : 'Show';
});
