const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/interactions';
const GEMINI_MODEL = 'gemini-4-hydrogen';

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type !== 'EXPLAIN_DOODLE_SKETCH') return;

  // Only accept image-analysis requests from this extension's page content script.
  if (sender.id !== chrome.runtime.id || !sender.tab) {
    sendResponse({ success: false, error: 'This request did not come from a webpage sketch.' });
    return;
  }

  explainSketch(request.imageDataUrl)
    .then((explanation) => sendResponse({ success: true, explanation }))
    .catch((error) => sendResponse({ success: false, error: error.message }));

  // Keep the message channel open while the service worker waits for Gemini.
  return true;
});

async function explainSketch(imageDataUrl) {
  if (typeof imageDataUrl !== 'string' || !imageDataUrl.startsWith('data:image/png;base64,')) {
    throw new Error('The sketch image was not in the expected PNG format.');
  }
  if (imageDataUrl.length > 12_000_000) {
    throw new Error('The sketch image is too large to send. Try drawing on a smaller area.');
  }

  const { geminiApiKey } = await chrome.storage.local.get('geminiApiKey');
  if (!geminiApiKey) {
    throw new Error('Add your Gemini API key in the extension settings, then try again.');
  }

  const imageBase64 = imageDataUrl.slice(imageDataUrl.indexOf(',') + 1);
  const response = await fetch(GEMINI_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': geminiApiKey,
      'Api-Revision': '2026-05-20'
    },
    body: JSON.stringify({
      model: GEMINI_MODEL,
      input: [
        {
          type: 'text',
          text: 'Explain this rough sketch in a few concise sentences. Describe visible shapes, labels, and relationships. Separate clear observations from guesses. If the image is blank or ambiguous, say so. Do not assume any webpage context.'
        },
        {
          type: 'image',
          data: imageBase64,
          mime_type: 'image/png'
        }
      ]
    })
  });

  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = result.error?.message || `HTTP ${response.status}`;
    throw new Error(`Gemini request failed: ${detail}`);
  }

  const explanation = result.output_text?.trim();
  if (!explanation) {
    throw new Error('Gemini returned no explanation for this sketch.');
  }

  return explanation;
}
