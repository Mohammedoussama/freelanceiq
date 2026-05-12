# FreelanceIQ

FreelanceIQ analyzes any job post and instantly gives you a realistic hourly rate, estimated hours, a total project price, and a ready-to-send client proposal — all powered by Google Gemini AI. Stop guessing your rates and start winning better projects.

## Setup

### 1. Install dependencies

```bash
# From the project root
npm install

# Install server dependencies
cd server && npm install && cd ..

# Install client dependencies
cd client && npm install && cd ..
```

### 2. Add your Gemini API key

Open the `.env` file in the project root and replace `your_key_here`:

```
GEMINI_API_KEY=AIza...
PORT=3001
```

Get your free API key at: https://aistudio.google.com/apikey

### 3. Run the app

```bash
npm run dev
```

This starts both the backend (port 3001) and the React frontend (port 5173) together.

Open your browser to: **http://localhost:5173**

## How to get a free Gemini API key

1. Go to https://aistudio.google.com/apikey
2. Sign in with your Google account
3. Click **Create API key**
4. Copy the key and paste it into your `.env` file as shown above

The free tier includes generous limits with no credit card required.
