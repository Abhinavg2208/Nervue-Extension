# Requirements

## System Requirements

- **Node.js** v18 or higher — [Download here](https://nodejs.org/)
- **npm** v9 or higher (comes with Node.js)
- **Google Chrome** browser (v116 or higher)

## API Key

- **Anthropic Claude API key** — [Get one here](https://console.anthropic.com/settings/keys)
- Requires a funded Anthropic account (pay-as-you-go, ~$0.01-0.03 per resume tailoring)

## Dependencies (installed automatically via npm install)

| Package | Version | Purpose |
|---------|---------|---------|
| react | ^18.2.0 | UI framework |
| react-dom | ^18.2.0 | React DOM renderer |
| zustand | ^4.5.0 | State management |
| pdfjs-dist | ^3.11.174 | PDF resume parsing |
| mammoth | ^1.12.0 | DOCX resume parsing |
| jspdf | latest | PDF export/download |
| docx | latest | DOCX export/download |
| file-saver | latest | File download helper |

## Dev Dependencies (installed automatically via npm install)

| Package | Version | Purpose |
|---------|---------|---------|
| typescript | ^5.3.0 | TypeScript compiler |
| vite | ^5.0.0 | Build tool / bundler |
| @vitejs/plugin-react | ^4.2.0 | React support for Vite |
| @types/chrome | ^0.0.260 | Chrome extension types |
| vitest | ^1.0.0 | Test runner |

## Quick Check

Run these commands to verify your setup:

```bash
node --version    # Should print v18.x.x or higher
npm --version     # Should print 9.x.x or higher
```

If Node.js is not installed, download it from https://nodejs.org/ (LTS version recommended).
