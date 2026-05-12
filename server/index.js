require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`;

const SYSTEM_PROMPT = `You are a freelance pricing expert. Analyze job descriptions and return ONLY a valid JSON object — no markdown, no explanation, no backticks.

Return exactly this structure:
{
  "projectType": "short label e.g. Landing Page Design",
  "estimatedHours": { "min": number, "max": number },
  "hourlyRate": number,
  "totalMin": number,
  "totalMax": number,
  "skills": ["skill1", "skill2", "skill3"],
  "complexity": "Low" | "Medium" | "High",
  "redFlags": ["any concerns about the job post, or empty array"],
  "proposal": "a 3-paragraph professional but friendly proposal the freelancer can send. Use [Your Name] as placeholder. Do not include a subject line."
}

Base hourly rates on experience level:
- beginner: $15–25/h
- mid: $30–50/h
- senior: $55–85/h
- expert: $90–150/h

Be realistic about hours. A simple landing page = 8–15h. A full e-commerce site = 60–120h.`;

app.post('/api/analyze', async (req, res) => {
  const { jobDescription, experienceLevel } = req.body;

  if (!jobDescription || !experienceLevel) {
    return res.status(400).json({ error: 'jobDescription and experienceLevel are required.' });
  }

  try {
    const response = await fetch(GEMINI_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [
          {
            parts: [
              {
                text: `Experience level: ${experienceLevel}\n\nJob description:\n${jobDescription}`,
              },
            ],
          },
        ],
        generationConfig: { temperature: 0.4 },
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('Gemini API error:', JSON.stringify(data.error));
      const status = response.status;
      const msg =
        status === 429
          ? 'Rate limit reached. Wait a moment and try again.'
          : 'Analysis failed. Please try again.';
      return res.status(500).json({ error: msg });
    }

    const raw = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? '';
    const cleaned = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
    const parsed = JSON.parse(cleaned);
    res.json(parsed);
  } catch (err) {
    console.error('Analysis error:', err.message);
    res.status(500).json({ error: 'Analysis failed. Please try again.' });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`FreelanceIQ server running on http://localhost:${PORT}`));
