const express = require('express');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const path = require('path');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 3000;

// Initialize Google Generative AI with your API key
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

app.post('/api/convert', async (req, res) => {
    try {
        const { text, history } = req.body;

        if (!text) {
            return res.status(400).json({ error: 'Text is required' });
        }

        // We use gemini-2.0-flash as requested
        const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

        const promptContext = history.length > 0 ? `これまでの文脈: ${history.join('')}\n` : '';
        const prompt = `あなたは入力されたテキスト（ひらがな、カタカナ、漢字、英数字などが混ざっている、またはひらがなのみ）を、自然で適切な日本語の文（漢字・カタカナ・数字・記号を適切に使用したもの）に変換・推敲するアシスタントです。
${promptContext}
以下の入力テキストを自然な日本語に変換してください。文脈がある場合は、文脈に沿った自然な変換を行ってください。出力は変換後のテキストのみとし、余計な説明や挨拶などは一切不要です。
入力テキスト: ${text}`;

        const result = await model.generateContent(prompt);
        const responseText = result.response.text();

        res.json({ convertedText: responseText.trim() });
    } catch (error) {
        console.error('Error in /api/convert:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

app.listen(port, () => {
    console.log(`Server listening on port ${port}`);
});
