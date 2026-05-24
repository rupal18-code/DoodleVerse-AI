const express = require('express');
const { buildDoodlePrompt } = require('./prompt');

const app = express();
const port = process.env.PORT || 4000;

app.use(express.json());

app.get('/', (req, res) => {
  res.json({
    service: 'DoodleVerse AI',
    message: 'POST /api/transform with { imageUrl, customStyle? } to generate a doodle art prompt.',
  });
});

app.post('/api/transform', async (req, res) => {
  const { imageUrl, customStyle } = req.body;

  if (!imageUrl) {
    return res.status(400).json({ error: 'Missing required field: imageUrl' });
  }

  try {
    const prompt = buildDoodlePrompt(imageUrl, customStyle);

    // Replace this block with your preferred AI image service integration.
    // Example: call OpenAI Images API, Stability, Replicate, or another model provider.
    // const aiResult = await generateImageFromPrompt(prompt);

    return res.json({
      prompt,
      note: 'This endpoint currently returns the generated prompt. Integrate your image model to produce the final output.',
    });
  } catch (error) {
    console.error('Transform error:', error);
    return res.status(500).json({ error: 'Failed to build doodle transformation prompt.' });
  }
});

app.listen(port, () => {
  console.log(`DoodleVerse AI service listening on http://localhost:${port}`);
});
