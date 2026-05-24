const fs = require('fs');
const path = require('path');

const basePrompt = fs.readFileSync(path.join(__dirname, '../prompts/doodleverse-prompt.txt'), 'utf8');

function buildDoodlePrompt(imageUrl, customStyle) {
  let prompt = `${basePrompt}\nInput image: ${imageUrl}`;

  if (customStyle) {
    prompt += `\nCustom style request: Combine the doodle aesthetic with: ${customStyle}.`;
  }

  return prompt;
}

module.exports = {
  buildDoodlePrompt,
};
