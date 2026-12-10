let doodleActive = false;
let doodleCanvas = null;
let ctx = null;
let isDrawing = false;
let lastX = 0;
let lastY = 0;
let isPreviewingShape = false;
let previewImageData = null;
const history = [];
const pageUrl = window.location.href;
const storageKey = `doodles_${btoa(pageUrl)}`;

// Tool settings
let currentTool = 'pen';
let brushStyle = 'solid';
let fillColor = null;
let brushColor = '#667eea';
let brushSize = 3;
let highlighterOpacity = 0.3;

console.log('Enhanced Doodle content script loaded');

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('Message received:', request.action);
  try {
    if (request.action === 'toggleDoodleMode') {
      toggleDoodleMode();
      sendResponse({ success: true });
      return true;
    } else if (request.action === 'checkDoodleMode') {
      sendResponse({ active: doodleActive });
      return true;
    }
  } catch (error) {
    console.error('Error in message handler:', error);
    sendResponse({ success: false, error: error.message });
  }
});

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', loadSavedDoodles);
} else {
  loadSavedDoodles();
}

function toggleDoodleMode() {
  if (doodleActive) {
    disableDoodle();
  } else {
    enableDoodle();
  }
}

function enableDoodle() {
  if (doodleActive) return;

  try {
    doodleActive = true;

    let existingCanvas = document.getElementById('doodle-canvas-overlay');
    if (existingCanvas) {
      doodleCanvas = existingCanvas;
      ctx = doodleCanvas.getContext('2d');
      doodleCanvas.classList.remove('tw:pointer-events-none');
      doodleCanvas.classList.add('tw:pointer-events-auto');
    } else {
      const maxWidth = Math.min(document.documentElement.scrollWidth, 4000);
      const maxHeight = Math.min(document.documentElement.scrollHeight, 4000);

      doodleCanvas = document.createElement('canvas');
      doodleCanvas.id = 'doodle-canvas-overlay';
      doodleCanvas.width = maxWidth;
      doodleCanvas.height = maxHeight;
      doodleCanvas.className = 'tw:absolute tw:left-0 tw:top-0 tw:z-[2147483000] tw:cursor-crosshair tw:bg-transparent tw:pointer-events-auto';

      if (document.body) {
        document.body.appendChild(doodleCanvas);
      }

      ctx = doodleCanvas.getContext('2d', { willReadFrequently: true });
      loadSavedDoodles();
    }

    saveState();

    doodleCanvas.addEventListener('mousedown', handleMouseDown);
    doodleCanvas.addEventListener('mousemove', handleMouseMove);
    doodleCanvas.addEventListener('mouseup', handleMouseUp);
    doodleCanvas.addEventListener('mouseleave', handleMouseLeave);

    doodleCanvas.addEventListener('touchstart', handleTouchStart);
    doodleCanvas.addEventListener('touchmove', handleTouchMove);
    doodleCanvas.addEventListener('touchend', handleTouchEnd);

    document.addEventListener('keydown', handleKeyDown);

    createDoodleUI();
  } catch (error) {
    console.error('Error enabling doodle:', error);
    doodleActive = false;
  }
}

function disableDoodle() {
  if (!doodleActive) return;

  try {
    doodleActive = false;

    if (doodleCanvas) {
      saveDoodlesToStorage();
      doodleCanvas.classList.remove('tw:pointer-events-auto');
      doodleCanvas.classList.add('tw:pointer-events-none');
    }

    const ui = document.getElementById('doodle-ui');
    if (ui) ui.remove();

    const textBoxContainer = document.getElementById('doodle-textbox-container');
    if (textBoxContainer) textBoxContainer.remove();

    document.removeEventListener('keydown', handleKeyDown);
  } catch (error) {
    console.error('Error disabling doodle:', error);
  }
}

function saveState() {
  if (doodleCanvas && ctx) {
    try {
      if (history.length > 20) {
        history.shift();
      }
      history.push(doodleCanvas.toDataURL('image/webp', 0.8));
    } catch (error) {
      console.error('Error saving state:', error);
    }
  }
}

function saveDoodlesToStorage() {
  if (doodleCanvas && ctx) {
    try {
      const doodleData = doodleCanvas.toDataURL('image/webp', 0.7);
      const estimatedSize = doodleData.length;
      if (estimatedSize > 5000000) {
        console.warn('Doodles too large to save');
        return;
      }
      localStorage.setItem(storageKey, doodleData);
    } catch (error) {
      console.error('Error saving doodles:', error);
    }
  }
}

function loadSavedDoodles() {
  try {
    const savedDoodles = localStorage.getItem(storageKey);
    if (savedDoodles && doodleCanvas && ctx) {
      const img = new Image();
      img.onload = () => {
        try {
          ctx.drawImage(img, 0, 0);
          saveState();
        } catch (error) {
          console.error('Error drawing saved doodles:', error);
        }
      };
      img.onerror = () => {
        localStorage.removeItem(storageKey);
      };
      img.src = savedDoodles;
    }
  } catch (error) {
    console.error('Error loading doodles:', error);
  }
}

function applyBrushStyle(ctx) {
  if (brushStyle === 'dotted') {
    ctx.setLineDash([5, 5]);
  } else if (brushStyle === 'dashed') {
    ctx.setLineDash([10, 5]);
  } else {
    ctx.setLineDash([]);
  }
}

function drawLine(fromX, fromY, toX, toY) {
  if (!ctx || !doodleCanvas) return;

  ctx.strokeStyle = brushColor;
  ctx.lineWidth = brushSize;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.globalAlpha = 1;

  applyBrushStyle(ctx);

  ctx.beginPath();
  ctx.moveTo(fromX, fromY);
  ctx.lineTo(toX, toY);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawRectangle(fromX, fromY, toX, toY, preview = false) {
  if (!ctx) return;

  const width = toX - fromX;
  const height = toY - fromY;

  ctx.strokeStyle = brushColor;
  ctx.lineWidth = brushSize;
  ctx.setLineDash([]);
  
  if (fillColor) {
    ctx.fillStyle = fillColor;
    ctx.fillRect(fromX, fromY, width, height);
  }

  ctx.strokeRect(fromX, fromY, width, height);
}

function drawCircle(fromX, fromY, toX, toY) {
  if (!ctx) return;

  const radius = Math.sqrt(Math.pow(toX - fromX, 2) + Math.pow(toY - fromY, 2));

  ctx.strokeStyle = brushColor;
  ctx.lineWidth = brushSize;
  ctx.setLineDash([]);

  if (fillColor) {
    ctx.fillStyle = fillColor;
  }

  ctx.beginPath();
  ctx.arc(fromX, fromY, radius, 0, 2 * Math.PI);

  if (fillColor) {
    ctx.fill();
  }
  ctx.stroke();
}

function drawArrow(fromX, fromY, toX, toY) {
  if (!ctx) return;

  const headlen = 15;
  const angle = Math.atan2(toY - fromY, toX - fromX);

  ctx.strokeStyle = brushColor;
  ctx.fillStyle = brushColor;
  ctx.lineWidth = brushSize;
  ctx.setLineDash([]);

  ctx.beginPath();
  ctx.moveTo(fromX, fromY);
  ctx.lineTo(toX, toY);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(toX, toY);
  ctx.lineTo(toX - headlen * Math.cos(angle - Math.PI / 6), toY - headlen * Math.sin(angle - Math.PI / 6));
  ctx.lineTo(toX - headlen * Math.cos(angle + Math.PI / 6), toY - headlen * Math.sin(angle + Math.PI / 6));
  ctx.closePath();
  ctx.fill();
}

function drawHighlight(fromX, fromY, toX, toY) {
  if (!ctx) return;

  ctx.globalAlpha = highlighterOpacity;
  ctx.strokeStyle = brushColor;
  ctx.lineWidth = brushSize * 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.beginPath();
  ctx.moveTo(fromX, fromY);
  ctx.lineTo(toX, toY);
  ctx.stroke();

  ctx.globalAlpha = 1;
}

function erase(fromX, fromY, toX, toY) {
  if (!ctx) return;
  const size = brushSize * 2;
  ctx.clearRect(fromX - size / 2, fromY - size / 2, size, size);
  ctx.clearRect(toX - size / 2, toY - size / 2, size, size);
}

function handleMouseDown(e) {
  if (!doodleActive || !doodleCanvas) return;

  lastX = e.clientX + window.scrollX;
  lastY = e.clientY + window.scrollY;

  if (currentTool === 'text') {
    createTextBox(lastX, lastY);
  } else if (['rectangle', 'circle', 'line', 'arrow'].includes(currentTool)) {
    isDrawing = true;
    previewImageData = ctx.getImageData(0, 0, doodleCanvas.width, doodleCanvas.height);
  } else {
    isDrawing = true;
  }
}

function handleMouseMove(e) {
  if (!isDrawing || !doodleCanvas || currentTool === 'text') return;

  const currentX = e.clientX + window.scrollX;
  const currentY = e.clientY + window.scrollY;

  if (currentX < doodleCanvas.width && currentY < doodleCanvas.height) {
    if (currentTool === 'pen') {
      drawLine(lastX, lastY, currentX, currentY);
      lastX = currentX;
      lastY = currentY;
    } else if (currentTool === 'eraser') {
      erase(lastX, lastY, currentX, currentY);
      lastX = currentX;
      lastY = currentY;
    } else if (currentTool === 'highlighter') {
      drawHighlight(lastX, lastY, currentX, currentY);
      lastX = currentX;
      lastY = currentY;
    } else if (['rectangle', 'circle', 'line', 'arrow'].includes(currentTool)) {
      if (previewImageData) {
        ctx.putImageData(previewImageData, 0, 0);
      }

      if (currentTool === 'rectangle') {
        drawRectangle(lastX, lastY, currentX, currentY, true);
      } else if (currentTool === 'circle') {
        drawCircle(lastX, lastY, currentX, currentY);
      } else if (currentTool === 'line') {
        drawLine(lastX, lastY, currentX, currentY);
      } else if (currentTool === 'arrow') {
        drawArrow(lastX, lastY, currentX, currentY);
      }
    }
  }
}

function handleMouseUp() {
  if (!isDrawing || !doodleCanvas) return;

  isDrawing = false;
  previewImageData = null;
  saveState();

  clearTimeout(window.doodleSaveTimeout);
  window.doodleSaveTimeout = setTimeout(() => {
    saveDoodlesToStorage();
  }, 500);
}

function handleMouseLeave() {
  if (isDrawing) {
    isDrawing = false;
    previewImageData = null;
    saveState();
    clearTimeout(window.doodleSaveTimeout);
    window.doodleSaveTimeout = setTimeout(() => {
      saveDoodlesToStorage();
    }, 1000);
  }
}

function handleTouchStart(e) {
  if (!doodleActive) return;
  const touch = e.touches[0];
  lastX = touch.clientX + window.scrollX;
  lastY = touch.clientY + window.scrollY;
  isDrawing = true;
}

function handleTouchMove(e) {
  if (!isDrawing || !doodleCanvas) return;
  e.preventDefault();

  const touch = e.touches[0];
  const currentX = touch.clientX + window.scrollX;
  const currentY = touch.clientY + window.scrollY;

  if (currentX < doodleCanvas.width && currentY < doodleCanvas.height) {
    if (currentTool === 'pen') {
      drawLine(lastX, lastY, currentX, currentY);
      lastX = currentX;
      lastY = currentY;
    } else if (currentTool === 'eraser') {
      erase(lastX, lastY, currentX, currentY);
      lastX = currentX;
      lastY = currentY;
    } else if (currentTool === 'highlighter') {
      drawHighlight(lastX, lastY, currentX, currentY);
      lastX = currentX;
      lastY = currentY;
    }
  }
}

function handleTouchEnd() {
  if (isDrawing) {
    isDrawing = false;
    saveState();
    clearTimeout(window.doodleSaveTimeout);
    window.doodleSaveTimeout = setTimeout(() => {
      saveDoodlesToStorage();
    }, 1000);
  }
}

function handleKeyDown(e) {
  if (e.ctrlKey && e.key === 'z') {
    e.preventDefault();
    undo();
  } else if (e.key === 'Escape') {
    disableDoodle();
  }
}

function undo() {
  if (history.length > 1) {
    history.pop();
    const imageData = new Image();
    imageData.onload = () => {
      if (ctx && doodleCanvas) {
        ctx.clearRect(0, 0, doodleCanvas.width, doodleCanvas.height);
        ctx.drawImage(imageData, 0, 0);
        clearTimeout(window.doodleSaveTimeout);
        window.doodleSaveTimeout = setTimeout(() => {
          saveDoodlesToStorage();
        }, 500);
      }
    };
    imageData.onerror = () => {
      console.error('Error loading undo image');
    };
    imageData.src = history[history.length - 1];
  }
}

function createTextBox(x, y) {
  const container = document.getElementById('doodle-textbox-container') || (() => {
    const div = document.createElement('div');
    div.id = 'doodle-textbox-container';
    div.className = 'tw:font-sans';
    document.body.appendChild(div);
    return div;
  })();

  const textBox = document.createElement('div');
  textBox.className = 'tw:fixed tw:z-[2147483001] tw:min-w-52 tw:rounded-lg tw:border-2 tw:bg-white tw:p-3 tw:shadow-xl';
  textBox.style.left = `${x}px`;
  textBox.style.top = `${y}px`;
  textBox.style.borderColor = brushColor;

  const input = document.createElement('textarea');
  input.placeholder = 'Enter text...';
  input.className = 'tw:min-h-20 tw:w-full tw:resize tw:border-0 tw:bg-white tw:text-sm tw:text-stone-800 tw:outline-none';

  const buttonContainer = document.createElement('div');
  buttonContainer.className = 'tw:mt-2 tw:flex tw:gap-2';

  const addBtn = document.createElement('button');
  addBtn.textContent = '✓ Add';
  addBtn.type = 'button';
  addBtn.className = 'tw:flex-1 tw:rounded-md tw:px-3 tw:py-2 tw:text-xs tw:font-semibold tw:text-white';
  addBtn.style.backgroundColor = brushColor;

  const cancelBtn = document.createElement('button');
  cancelBtn.textContent = '✕ Cancel';
  cancelBtn.type = 'button';
  cancelBtn.className = 'tw:flex-1 tw:rounded-md tw:bg-stone-200 tw:px-3 tw:py-2 tw:text-xs tw:font-semibold tw:text-stone-800';

  const fontSizeControl = document.createElement('div');
  fontSizeControl.className = 'tw:mt-2 tw:flex tw:items-center tw:gap-2';
  fontSizeControl.innerHTML = `
    <label class="tw:mr-2 tw:text-xs tw:text-stone-600">Font Size:</label>
    <input class="tw:w-28 tw:accent-emerald-800" type="range" min="8" max="48" value="16">
  `;

  const fontSizeInput = fontSizeControl.querySelector('input');
  fontSizeInput.addEventListener('input', (e) => {
    input.style.fontSize = e.target.value + 'px';
  });

  addBtn.addEventListener('click', () => {
    if (input.value.trim()) {
      ctx.fillStyle = brushColor;
      ctx.font = `${parseInt(input.style.fontSize) || 16}px Arial`;
      ctx.fillText(input.value, x, y);
      saveState();
      saveDoodlesToStorage();
    }
    textBox.remove();
  });

  cancelBtn.addEventListener('click', () => {
    textBox.remove();
  });

  input.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.key === 'Enter') {
      addBtn.click();
    }
  });

  buttonContainer.appendChild(addBtn);
  buttonContainer.appendChild(cancelBtn);

  textBox.appendChild(input);
  textBox.appendChild(fontSizeControl);
  textBox.appendChild(buttonContainer);
  container.appendChild(textBox);

  input.focus();
}

function addImage() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.onchange = (e) => {
    const file = e.target.files[0];
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const maxWidth = doodleCanvas.width * 0.3;
        const scale = maxWidth / img.width;
        ctx.drawImage(img, 50, 50, img.width * scale, img.height * scale);
        saveState();
        saveDoodlesToStorage();
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };
  input.click();
}

function downloadWebsiteWithDoodles() {
  const statusDiv = document.createElement('div');
  statusDiv.className = 'tw:fixed tw:left-1/2 tw:top-1/2 tw:z-[2147483002] tw:-translate-x-1/2 tw:-translate-y-1/2 tw:rounded-xl tw:bg-white tw:p-7 tw:text-center tw:font-sans tw:shadow-2xl';
  statusDiv.innerHTML = `
    <div class="tw:mb-2 tw:text-base tw:font-semibold tw:text-emerald-900">
      Capturing Website...
    </div>
    <div class="tw:text-xs tw:text-stone-600">
      This may take a moment. Please don't interact with the page.
    </div>
  `;
  document.body.appendChild(statusDiv);

  setTimeout(() => {
    try {
      const currentScrollX = window.scrollX;
      const currentScrollY = window.scrollY;
      const scrollHeight = document.documentElement.scrollHeight;
      const scrollWidth = document.documentElement.scrollWidth;
      const maxWidth = Math.min(scrollWidth, 3000);
      const maxHeight = Math.min(scrollHeight, 6000);

      window.scrollTo(0, 0);

      setTimeout(() => {
        try {
          if (typeof html2canvas !== 'undefined') {
            html2canvas(document.documentElement, {
              allowTaint: true,
              useCORS: true,
              backgroundColor: null,
              scale: 1,
              width: maxWidth,
              height: maxHeight,
              windowHeight: scrollHeight,
              windowWidth: scrollWidth
            }).then((websiteCanvas) => {
              const finalCanvas = document.createElement('canvas');
              finalCanvas.width = websiteCanvas.width;
              finalCanvas.height = websiteCanvas.height;
              const finalCtx = finalCanvas.getContext('2d');

              finalCtx.drawImage(websiteCanvas, 0, 0);

              if (doodleCanvas) {
                finalCtx.drawImage(doodleCanvas, 0, 0);
              }

              const link = document.createElement('a');
              link.href = finalCanvas.toDataURL('image/png');
              link.download = `website-with-doodles-${Date.now()}.png`;
              link.click();

              window.scrollTo(currentScrollX, currentScrollY);
              statusDiv.remove();
            }).catch((error) => {
              console.error('html2canvas failed:', error);
              captureWebsiteManual(maxWidth, maxHeight, currentScrollX, currentScrollY, statusDiv);
            });
          } else {
            captureWebsiteManual(maxWidth, maxHeight, currentScrollX, currentScrollY, statusDiv);
          }
        } catch (error) {
          console.error('Error during capture:', error);
          captureWebsiteManual(maxWidth, maxHeight, currentScrollX, currentScrollY, statusDiv);
        }
      }, 500);
    } catch (error) {
      console.error('Error in downloadWebsiteWithDoodles:', error);
      statusDiv.textContent = `Error: ${error.message}`;
      statusDiv.className = 'tw:fixed tw:left-1/2 tw:top-1/2 tw:z-[2147483002] tw:-translate-x-1/2 tw:-translate-y-1/2 tw:rounded-xl tw:bg-white tw:p-7 tw:text-center tw:font-semibold tw:text-red-700 tw:shadow-2xl';
      setTimeout(() => statusDiv.remove(), 4000);
    }
  }, 100);
}

function captureWebsiteManual(width, height, scrollX, scrollY, statusDiv) {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (doodleCanvas) {
      ctx.drawImage(doodleCanvas, 0, 0);
    }

    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/png');
    link.download = `website-with-doodles-${Date.now()}.png`;
    link.click();

    window.scrollTo(scrollX, scrollY);
    statusDiv.remove();
  } catch (error) {
    console.error('Manual capture failed:', error);
    if (doodleCanvas) {
      const link = document.createElement('a');
      link.href = doodleCanvas.toDataURL('image/png');
      link.download = `doodles-only-${Date.now()}.png`;
      link.click();
    }
    statusDiv.remove();
  }
}

function exportDoodlesAsJson() {
  if (!doodleCanvas) return;

  try {
    const exportData = {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      pageUrl,
      canvas: {
        width: doodleCanvas.width,
        height: doodleCanvas.height
      },
      image: {
        mimeType: 'image/png',
        dataUrl: doodleCanvas.toDataURL('image/png')
      }
    };

    const jsonBlob = new Blob([JSON.stringify(exportData, null, 2)], {
      type: 'application/json'
    });
    const downloadUrl = URL.createObjectURL(jsonBlob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = `ai-doodler-${Date.now()}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
  } catch (error) {
    console.error('Error exporting doodles as JSON:', error);
  }
}

function createSketchExplanationPanel() {
  const panel = document.createElement('section');
  panel.className = 'tw:fixed tw:left-1/2 tw:top-5 tw:z-[2147483001] tw:max-h-[70vh] tw:w-[min(360px,calc(100vw-32px))] tw:-translate-x-1/2 tw:overflow-auto tw:rounded-2xl tw:border tw:border-stone-200 tw:bg-[#fffefa] tw:p-5 tw:font-sans tw:text-sm tw:leading-relaxed tw:text-stone-800 tw:shadow-2xl';
  panel.setAttribute('aria-live', 'polite');

  const heading = document.createElement('div');
  heading.textContent = 'Gemini sketch notes';
  heading.className = 'tw:mb-2 tw:mr-7 tw:text-sm tw:font-semibold';

  const closeButton = document.createElement('button');
  closeButton.type = 'button';
  closeButton.textContent = '×';
  closeButton.setAttribute('aria-label', 'Close sketch explanation');
  closeButton.className = 'tw:absolute tw:right-3 tw:top-2 tw:cursor-pointer tw:bg-transparent tw:text-2xl tw:text-stone-500 tw:hover:text-stone-900';
  closeButton.addEventListener('click', () => panel.remove());

  const body = document.createElement('div');
  body.className = 'tw:whitespace-pre-wrap tw:break-words tw:text-stone-600';
  body.textContent = 'Looking at your sketch…';

  panel.append(heading, closeButton, body);
  document.body.appendChild(panel);
  return { panel, body };
}

function explainSketchWithGemini() {
  if (!doodleCanvas) return;

  const previousPanel = document.getElementById('doodle-ai-result');
  if (previousPanel) previousPanel.remove();

  const { panel, body } = createSketchExplanationPanel();
  panel.id = 'doodle-ai-result';

  try {
    // Downscale large canvases before encoding so a long webpage doesn't create
    // an unnecessarily large extension message or API request.
    const maxDimension = 1600;
    const scale = Math.min(1, maxDimension / Math.max(doodleCanvas.width, doodleCanvas.height));
    const imageCanvas = document.createElement('canvas');
    imageCanvas.width = Math.max(1, Math.round(doodleCanvas.width * scale));
    imageCanvas.height = Math.max(1, Math.round(doodleCanvas.height * scale));
    imageCanvas.getContext('2d').drawImage(doodleCanvas, 0, 0, imageCanvas.width, imageCanvas.height);

    chrome.runtime.sendMessage({
      type: 'EXPLAIN_DOODLE_SKETCH',
      imageDataUrl: imageCanvas.toDataURL('image/png')
    }, (response) => {
      if (chrome.runtime.lastError) {
        body.textContent = 'Could not reach the Gemini service. Reload the extension and try again.';
        console.error('Gemini message failed:', chrome.runtime.lastError.message);
      } else if (response && response.success) {
        body.textContent = response.explanation;
      } else {
        body.textContent = response?.error || 'Gemini could not explain this sketch.';
      }
    });
  } catch (error) {
    body.textContent = 'Could not prepare the sketch image. Try drawing on a smaller page.';
    console.error('Could not prepare sketch for Gemini:', error);
  }
}

function createDoodleUI() {
  const ui = document.createElement('div');
  ui.id = 'doodle-ui';
  ui.className = 'tw:fixed tw:right-4 tw:top-4 tw:z-[2147483000] tw:max-h-[90vh] tw:w-[280px] tw:overflow-y-auto tw:rounded-2xl tw:border tw:border-stone-200 tw:bg-[#fffefa] tw:p-3 tw:font-sans tw:text-stone-800 tw:shadow-2xl';
  ui.innerHTML = `
    <div class="tw:flex tw:flex-col tw:gap-3">
      <header class="tw:border-b tw:border-stone-200 tw:pb-3 tw:text-center tw:text-sm tw:font-semibold">Doodle Studio</header>
      <section class="tw:rounded-xl tw:border tw:border-stone-200 tw:bg-stone-50 tw:p-3">
        <h2 class="tw:mb-2 tw:text-[10px] tw:font-bold tw:uppercase tw:tracking-widest tw:text-stone-500">Drawing tools</h2>
        <div class="tw:grid tw:grid-cols-2 tw:gap-1.5">
          <button class="tool-btn" data-tool="pen" type="button" aria-label="Pen"><svg class="tw:size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m4 16.5 9.8-9.8a2.5 2.5 0 0 1 3.5 3.5L7.5 20H4v-3.5Z"/><path d="m13 7.5 3.5 3.5"/></svg><span>Pen</span></button>
          <button class="tool-btn" data-tool="highlighter" type="button" aria-label="Highlighter"><svg class="tw:size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m4 16 10-10 4 4L8 20H4v-4Z"/><path d="m12 8 4 4M4 20h13"/></svg><span>Highlight</span></button>
          <button class="tool-btn" data-tool="line" type="button" aria-label="Line"><svg class="tw:size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5 19 19 5"/></svg><span>Line</span></button>
          <button class="tool-btn" data-tool="arrow" type="button" aria-label="Arrow"><svg class="tw:size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19 19 5M9 5h10v10"/></svg><span>Arrow</span></button>
          <button class="tool-btn" data-tool="rectangle" type="button" aria-label="Rectangle"><svg class="tw:size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="5" width="16" height="14" rx="1.5"/></svg><span>Box</span></button>
          <button class="tool-btn" data-tool="circle" type="button" aria-label="Circle"><svg class="tw:size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="7.5"/></svg><span>Circle</span></button>
          <button class="tool-btn" data-tool="text" type="button" aria-label="Text"><svg class="tw:size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5 6h14M12 6v13M9 19h6"/></svg><span>Text</span></button>
          <button class="tool-btn" data-tool="eraser" type="button" aria-label="Eraser"><svg class="tw:size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m7 16 9-9a2 2 0 0 1 3 3l-8 10H8l-4-4 5-5"/><path d="m8 20 8-8"/></svg><span>Eraser</span></button>
        </div>
      </section>
      <section class="tw:rounded-xl tw:border tw:border-stone-200 tw:bg-stone-50 tw:p-3">
        <h2 class="tw:mb-2 tw:text-[10px] tw:font-bold tw:uppercase tw:tracking-widest tw:text-stone-500">Color and style</h2>
        <div class="tw:mb-2 tw:flex tw:gap-2">
          <label class="tw:flex-1 tw:text-[10px] tw:text-stone-600">Stroke<input class="tw:mt-1 tw:h-9 tw:w-full tw:cursor-pointer tw:rounded-md tw:border tw:border-stone-200 tw:bg-white tw:p-1" type="color" id="doodle-color" value="#4285F4"></label>
          <label class="tw:flex-1 tw:text-[10px] tw:text-stone-600">Fill<input class="tw:mt-1 tw:h-9 tw:w-full tw:cursor-pointer tw:rounded-md tw:border tw:border-stone-200 tw:bg-white tw:p-1" type="color" id="doodle-fill" value="#4285F4"></label>
        </div>
        <label class="tw:flex tw:items-center tw:gap-2 tw:text-[11px] tw:text-stone-600"><input class="tw:accent-emerald-800" type="checkbox" id="doodle-fill-toggle"> Use fill</label>
        <label class="tw:mt-2 tw:block tw:text-[10px] tw:text-stone-600" for="doodle-brush-style">Line style</label>
        <select class="tw:mt-1 tw:w-full tw:rounded-md tw:border tw:border-stone-300 tw:bg-white tw:px-2 tw:py-1.5 tw:text-xs" id="doodle-brush-style"><option value="solid">Solid</option><option value="dotted">Dotted</option><option value="dashed">Dashed</option></select>
      </section>
      <section class="tw:rounded-xl tw:border tw:border-stone-200 tw:bg-stone-50 tw:p-3">
        <h2 class="tw:mb-2 tw:text-[10px] tw:font-bold tw:uppercase tw:tracking-widest tw:text-stone-500">Size and opacity</h2>
        <label class="tw:block tw:text-[10px] tw:text-stone-600" for="doodle-size">Brush size: <span id="doodle-size-value">3</span>px</label>
        <input class="tw:my-1 tw:w-full tw:accent-emerald-800" type="range" id="doodle-size" min="1" max="50" value="3">
        <label class="tw:block tw:text-[10px] tw:text-stone-600" for="doodle-opacity">Highlighter: <span id="doodle-opacity-value">30</span>%</label>
        <input class="tw:mt-1 tw:w-full tw:accent-emerald-800" type="range" id="doodle-opacity" min="10" max="100" value="30" step="10">
      </section>
      <section class="tw:flex tw:flex-col tw:gap-1.5">
        <button class="panel-button" id="doodle-add-image" type="button">Add image</button>
        <div class="tw:flex tw:gap-1.5"><button class="panel-button tw:flex-1" id="doodle-undo" type="button">Undo</button><button class="panel-button tw:flex-1 tw:border-red-200 tw:bg-red-50 tw:text-red-800 tw:hover:bg-red-100" id="doodle-clear" type="button">Clear</button></div>
        <button class="panel-button tw:border-emerald-900 tw:bg-emerald-900 tw:text-white tw:hover:bg-emerald-950" id="doodle-download" type="button">Download PNG</button>
        <button class="panel-button" id="doodle-export-json" type="button">Export JSON</button>
        <button class="panel-button tw:border-emerald-900 tw:bg-emerald-900 tw:text-white tw:hover:bg-emerald-950" id="doodle-explain-sketch" type="button">Explain sketch with Gemini</button>
        <button class="panel-button tw:border-emerald-900 tw:bg-emerald-900 tw:text-white tw:hover:bg-emerald-950" id="doodle-download-website" type="button">Page screenshot</button>
        <button class="panel-button" id="doodle-close" type="button">Close - Esc</button>
      </section>
      <p class="tw:m-0 tw:text-center tw:text-[10px] tw:text-stone-500">Ctrl + Z to undo - Esc to close</p>
    </div>
  `;

  const toolButtonClass = 'tw:flex tw:min-h-9 tw:items-center tw:gap-2 tw:rounded-lg tw:border tw:border-stone-200 tw:bg-white tw:px-2 tw:text-left tw:text-[11px] tw:font-medium tw:text-stone-700 tw:transition tw:hover:border-emerald-300 tw:hover:bg-emerald-50 tw:focus-visible:outline-2 tw:focus-visible:outline-offset-2 tw:focus-visible:outline-amber-700';
  const panelButtonClass = 'tw:flex tw:min-h-9 tw:items-center tw:justify-center tw:gap-2 tw:rounded-lg tw:border tw:border-stone-300 tw:bg-white tw:px-2 tw:py-2 tw:text-xs tw:font-semibold tw:text-stone-700 tw:transition tw:hover:bg-stone-100 tw:focus-visible:outline-2 tw:focus-visible:outline-offset-2 tw:focus-visible:outline-amber-700';
  const selectedToolClasses = ['tw:border-emerald-700', 'tw:bg-emerald-50', 'tw:text-emerald-950'];

  ui.querySelectorAll('.tool-btn').forEach((button) => {
    button.className = toolButtonClass;
    if (button.dataset.tool === currentTool) button.classList.add(...selectedToolClasses);
  });
  ui.querySelectorAll('.panel-button').forEach((button) => {
    button.className = panelButtonClass + ' ' + button.className.replace('panel-button', '').trim();
  });
  document.body.appendChild(ui);

  ui.querySelectorAll('.tool-btn').forEach((button) => {
    button.addEventListener('click', (event) => {
      ui.querySelectorAll('.tool-btn').forEach((toolButton) => toolButton.classList.remove(...selectedToolClasses));
      const selectedButton = event.currentTarget;
      selectedButton.classList.add(...selectedToolClasses);
      currentTool = selectedButton.dataset.tool;
    });
  });

  ui.querySelector('#doodle-color').addEventListener('change', (event) => { brushColor = event.target.value; });
  ui.querySelector('#doodle-fill').addEventListener('change', (event) => { fillColor = event.target.value; });
  ui.querySelector('#doodle-fill-toggle').addEventListener('change', (event) => {
    fillColor = event.target.checked ? ui.querySelector('#doodle-fill').value : null;
  });
  ui.querySelector('#doodle-brush-style').addEventListener('change', (event) => { brushStyle = event.target.value; });
  ui.querySelector('#doodle-size').addEventListener('input', (event) => {
    brushSize = event.target.value;
    ui.querySelector('#doodle-size-value').textContent = event.target.value;
  });
  ui.querySelector('#doodle-opacity').addEventListener('input', (event) => {
    highlighterOpacity = event.target.value / 100;
    ui.querySelector('#doodle-opacity-value').textContent = event.target.value;
  });

  ui.querySelector('#doodle-add-image').addEventListener('click', addImage);
  ui.querySelector('#doodle-undo').addEventListener('click', undo);
  ui.querySelector('#doodle-clear').addEventListener('click', () => {
    if (!ctx || !doodleCanvas) return;
    ctx.clearRect(0, 0, doodleCanvas.width, doodleCanvas.height);
    history.length = 0;
    saveState();
    saveDoodlesToStorage();
  });
  ui.querySelector('#doodle-download').addEventListener('click', () => {
    if (!doodleCanvas) return;
    const link = document.createElement('a');
    link.href = doodleCanvas.toDataURL('image/png');
    link.download = 'webpage-doodles-' + Date.now() + '.png';
    link.click();
  });
  ui.querySelector('#doodle-export-json').addEventListener('click', exportDoodlesAsJson);
  ui.querySelector('#doodle-explain-sketch').addEventListener('click', explainSketchWithGemini);
  ui.querySelector('#doodle-download-website').addEventListener('click', downloadWebsiteWithDoodles);
  ui.querySelector('#doodle-close').addEventListener('click', disableDoodle);
}