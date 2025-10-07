# Tikki — Inspection Report Builder (React + Tailwind)

A robust React rewrite of the original HTML/CSS app that builds structured inspection reports and lets you **download both PDF and DOCX** on the client.

## Stack
- Vite + React 18
- TailwindCSS
- `pdf-lib` for precise PDF generation
- `docx` for Word downloads

## Run locally
```bash
npm i
npm run dev
```
Open http://localhost:5173

## Build
```bash
npm run build
npm run preview
```

## Notes
- Images are embedded from client-selected files (as Data URLs).
- Table columns match the original app: Picture, Location, Observation, Suggested Action, Inform To.
