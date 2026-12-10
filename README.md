# AI Doodler 🎨

**A browser-based drawing and annotation tool that lets you sketch, highlight, and capture ideas directly on webpages.**

AI Doodler is a Chrome extension designed to make interacting with web content more visual. It provides an interactive drawing overlay that allows users to annotate webpages, create sketches, highlight important information, and export their work as images.

The project currently focuses on its drawing and annotation experience, with plans to evolve into an AI-powered visual workspace.

## ✨ Features

- **Drawing tools:** Freehand pen, highlighter, eraser, rectangles, circles, lines, and arrows.
- **Text annotations:** Add text directly to your drawings with customizable font sizes.
- **Image insertion:** Insert images into your drawing workspace.
- **Custom styling:** Adjust brush colour, size, and opacity.
- **Undo and clear:** Manage drawing history and clear the canvas.
- **Persistent drawings:** Save drawings locally for individual webpages.
- **Screenshot export:** Capture webpages with annotations.
- **Image export:** Download your drawings for future use or sharing.
- **Browser integration:** Draw directly over webpages through a Chrome extension interface.

## 🖥️ Preview

<!-- Add screenshots or a demo GIF here -->

*Screenshots and a demonstration video will be added soon.*

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| JavaScript | Core application logic |
| HTML5 | Extension interface |
| Tailwind CSS | Extension interface styling |
| HTML Canvas API | Rendering drawings and annotations |
| Chrome Extension APIs | Browser integration |
| html2canvas | Capturing webpage content |

Tailwind utilities use the `tw:` prefix and are bundled into `tailwind.css`. Preflight is disabled because the content script runs on third-party webpages.

## 📁 Project Structure

```text
ai_doodler/
│
├── manifest.json          # Chrome extension configuration
├── background.js          # Background service worker
├── content.js             # Drawing overlay and core interactions
├── popup.html             # Extension popup interface
├── popup.js               # Popup interactions
├── options.html           # Gemini API key settings
├── options.js             # API key storage controls
├── tailwind.input.css     # Tailwind source imports
├── tailwind.css           # Generated styles loaded by the extension
├── package.json           # Tailwind development scripts
├── package-lock.json      # Reproducible development dependencies
├── html2canvas.min.js     # Webpage capture library
├── .gitignore             # Excludes installed npm packages
│
└── README.md
```

## 🚀 Getting Started

### Prerequisites

- Google Chrome or a Chromium-based browser
- Git
- Node.js and npm (to build Tailwind styles)

### Installation

**1. Clone the repository**

```bash
git clone https://github.com/eyescratcher22/ai_doodler.git
```

**2. Install the styling tools and build the local stylesheet**

```bash
npm ci
npm run build:css
```

**3. Open Chrome extensions**

Navigate to:

```text
chrome://extensions/
```

**4. Enable Developer Mode**

Turn on Developer Mode in the top-right corner.

**5. Load the extension**

- Click **Load unpacked**.
- Select the cloned `ai_doodler` directory.
- AI Doodler should now appear in your extensions list.

**6. Start using it**

Open a webpage, activate the extension, and start drawing and annotating directly on the page.

## 🗺️ Roadmap

AI Doodler is being developed towards a more capable visual interaction workspace.

Planned improvements include:

- [ ] Refactor the drawing engine into modular components.
- [ ] Introduce structured drawing data instead of relying exclusively on canvas image snapshots.
- [ ] Improve drawing persistence and history management.
- [ ] Add an LLM provider abstraction.
- [ ] Implement AI-powered sketch understanding.
- [ ] Convert rough sketches into structured, editable diagrams.
- [ ] Generate diagrams from natural-language prompts.
- [ ] Support exporting generated diagrams in editable formats.
- [ ] Develop a standalone client-side web application.

## 🤖 AI Integration

The extension includes an experimental **Explain Sketch with Gemini** action. It sends a scaled PNG of the doodle canvas to Gemini and displays a concise interpretation. It does not send webpage text or other page content.

### Configure Gemini for personal development

1. Create a Gemini API key in [Google AI Studio](https://aistudio.google.com/apikey).
2. Open the AI Doodler extension popup and choose **Gemini API key settings**.
3. Paste and save your key, then reload the webpage and enable drawing mode.
4. Draw a sketch and choose **Explain Sketch with Gemini**.

This prototype stores the user-provided key in the local Chrome extension storage and sends requests from the Manifest V3 service worker. Do not commit or distribute your key. A shared release should use a backend proxy so the publisher's key is not shipped in client code.

The planned AI functionality aims to let users interact with visual content through both drawing and natural language. The goal is to bridge the gap between freeform sketches and structured, editable visual representations.

Potential use cases include:

- Converting hand-drawn flowcharts into clean diagrams.
- Understanding sketches and explaining their components.
- Generating architecture diagrams from text prompts.
- Editing existing visual representations through natural-language instructions.

## 🤝 Contributing

Contributions, suggestions, and feedback are welcome!

If you are interested in contributing:

1. Fork the repository.
2. Create a feature branch.
3. Make your changes.
4. Test your implementation.
5. Submit a pull request with a clear description.

For substantial changes, please open an issue or discuss the proposed implementation before starting work.

## 📌 Project Status

<kbd>Early development</kbd>

AI Doodler currently provides a functional browser-based drawing and annotation experience. Its AI capabilities and standalone web application are planned future developments.

## 📄 License

A license has not yet been specified. Please check the repository for licensing information before reusing or distributing the source code.
