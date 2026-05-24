# DoodleVerse-AI

DoodleVerse AI is a starter image transformation service scaffold for converting user photos into trendy Instagram-style doodle-art portraits.

## What is included

- `src/server.js` — Express API server with a `/api/transform` endpoint
- `src/prompt.js` — Prompt builder that generates the doodle transformation instructions
- `prompts/doodleverse-prompt.txt` — Base doodle-art prompt with style and negative prompt guidance
- `package.json` — Project dependencies and scripts
- `.gitignore` — Standard Node.js ignore entries

## Getting started

1. Install dependencies:
   ```bash
   npm install
   ```

2. Run the server:
   ```bash
   npm start
   ```

3. Call the API:
   ```bash
   curl -X POST http://localhost:4000/api/transform \
     -H "Content-Type: application/json" \
     -d '{"imageUrl":"https://example.com/photo.jpg","customStyle":"pastel pop-art"}'
   ```

## How it works

- The server builds a polished doodle-art prompt from user input.
- `src/prompt.js` reads the base style instructions from `prompts/doodleverse-prompt.txt`.
- The endpoint currently returns the generated prompt and is ready for integration with an image model.

## Next steps

- Integrate a real image generation API such as OpenAI Images, StabilityAI, or Replicate.
- Add authentication and file upload support.
- Expand prompt customization and output format handling.

## Notes

This scaffold is designed for the DoodleVerse AI aesthetic: trendy hand-drawn doodles, clean modern styling, and subject-preserving portrait enhancement.
