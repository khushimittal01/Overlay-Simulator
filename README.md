# InterviewIQ — AI Interview Simulator
### Built for Hack The Mind | Team: Raju Chur Chur Naan | NSUT

---

## What This Does
A full AI-powered interview simulator that gives you:
- Real mock interviews (HR, Technical, Behavioral, Mixed)
- Live filler word detection ("um", "uh", "like", etc.)
- Confidence, Clarity, and Relevance scoring per answer
- Smart coaching tips after each answer
- Voice input (speak your answers!)
- Full post-interview performance report with charts

---

## Setup (5 minutes)

### Step 1 — Get your Claude API key
1. Go to https://console.anthropic.com
2. Sign up / log in
3. Click "API Keys" → "Create Key"
4. Copy the key (starts with `sk-ant-...`)

### Step 2 — Install Python dependencies
Make sure Python 3.8+ is installed, then run:
```bash
pip install -r requirements.txt
```

### Step 3 — Set your API key

**On Windows:**
```cmd
set ANTHROPIC_API_KEY=sk-ant-your-key-here
```

**On Mac/Linux:**
```bash
export ANTHROPIC_API_KEY=sk-ant-your-key-here
```

### Step 4 — Run the app
```bash
python app.py
```

### Step 5 — Open in browser
Go to: http://localhost:5000

---

## Project Structure
```
interview-simulator/
├── app.py                  # Flask backend + Claude API integration
├── requirements.txt        # Python dependencies
├── templates/
│   └── index.html          # Main HTML (all 3 screens)
└── static/
    ├── css/
    │   └── style.css       # Dark cyberpunk theme
    └── js/
        └── app.js          # Frontend logic + speech recognition
```

---

## Features Built
✅ Conversation Simulator (HR / Technical / Behavioral / Mixed)
✅ Filler Word Detection (real-time count per word)
✅ Confidence, Clarity, Relevance scoring
✅ Live AI Coaching Tips after each answer
✅ Voice Input via browser microphone (Web Speech API)
✅ Post-Interview Dashboard with scores + charts
✅ Performance Summary with AI assessment

## Roadmap (Phase 2)
🔜 Body language tracking via MediaPipe
🔜 Stress detection via voice pitch (Librosa)
🔜 Live video call overlay for Zoom/Meet
🔜 Multi-language support

---

## Tech Stack
- **Backend:** Python + Flask
- **AI:** Claude claude-sonnet-4-20250514 (Anthropic)
- **Frontend:** HTML + CSS + Vanilla JavaScript
- **Speech:** Web Speech API (built into Chrome/Edge)
- **Fonts:** Syne + DM Sans (Google Fonts)

---

## For the Hackathon Demo
1. Run the app locally
2. Record a screen recording showing:
   - Setup screen → pick interview type
   - Answer 3-4 questions (use mic!)
   - Show live confidence meters updating
   - Show filler word tracker
   - End and show the full report
3. Submit your recording + this code to the FlowZint portal

Good luck! — Team Raju Chur Chur Naan 🚀
