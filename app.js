// ─── STATE ───────────────────────────────────────────────────────────
let selectedType = 'HR';
let currentQuestion = '';
let nextQuestion = '';
let nextQuestionNumber = 1;
let questionCount = 0;
let recognition = null;
let isListening = false;
let scores = [];

// ─── SETUP SCREEN ────────────────────────────────────────────────────
document.querySelectorAll('.type-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.type-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        selectedType = btn.dataset.type;
    });
});

document.getElementById('answer-input').addEventListener('input', function() {
    const words = this.value.trim() ? this.value.trim().split(/\s+/).length : 0;
    document.getElementById('word-count').textContent = `${words} word${words !== 1 ? 's' : ''}`;
});

async function startInterview() {
    const name = document.getElementById('candidate-name').value.trim() || 'Candidate';
    const role = document.getElementById('job-role').value.trim() || 'Software Engineer';

    showLoading('Setting up your interview...');

    try {
        const res = await fetch('/api/start', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
                candidate_name: name,
                job_role: role,
                interview_type: selectedType
            })
        });
        const data = await res.json();

        if (data.success) {
            currentQuestion = data.question;
            questionCount = 1;
            scores = [];

            document.getElementById('panel-name').textContent = name;
            document.getElementById('panel-role').textContent = role;
            document.getElementById('panel-type').textContent = selectedType + ' Interview';
            document.getElementById('question-text').textContent = currentQuestion;
            document.getElementById('q-number-badge').textContent = 'Question 1';
            document.getElementById('q-dots').innerHTML = '<div class="q-dot active"></div>';

            resetAnswerArea();
            switchScreen('interview');
        }
    } catch (e) {
        alert('Error starting interview: ' + e.message);
    } finally {
        hideLoading();
    }
}

// ─── INTERVIEW SCREEN ────────────────────────────────────────────────
async function submitAnswer() {
    const answer = document.getElementById('answer-input').value.trim();
    if (!answer) {
        alert('Please type or speak an answer first!');
        return;
    }

    showLoading('Analyzing your answer...');
    document.getElementById('submit-btn').disabled = true;
    hideFeedback();

    try {
        const res = await fetch('/api/answer', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ answer })
        });
        const data = await res.json();

        if (data.success) {
            scores.push(data.analysis.overall_score);
            nextQuestion = data.next_question;
            nextQuestionNumber = data.next_question_number;

            updateMeters(data.analysis);
            updateFillers(data.analysis.filler_counts, data.analysis.total_fillers);
            updateTips(data.analysis.live_tips);
            showFeedback(data.analysis, data.question_number);
            markQuestionDone(questionCount);
        } else {
            alert('Error: ' + data.error);
        }
    } catch (e) {
        alert('Error submitting answer: ' + e.message);
    } finally {
        hideLoading();
        document.getElementById('submit-btn').disabled = false;
    }
}

function showNextQuestion() {
    if (!nextQuestion) {
        endInterview();
        return;
    }

    questionCount++;
    currentQuestion = nextQuestion;

    document.getElementById('question-text').textContent = currentQuestion;
    document.getElementById('q-number-badge').textContent = `Question ${questionCount}`;

    addQuestionDot(questionCount);
    hideFeedback();
    resetAnswerArea();

    // scroll to top of main
    document.querySelector('.interview-main').scrollTo({ top: 0, behavior: 'smooth' });
}

function updateMeters(analysis) {
    const conf = analysis.confidence_score || 0;
    const clar = analysis.clarity_score || 0;
    const relev = analysis.relevance_score || 0;

    document.querySelector('.confidence-fill').style.width = `${conf * 10}%`;
    document.querySelector('.clarity-fill').style.width = `${clar * 10}%`;
    document.querySelector('.relevance-fill').style.width = `${relev * 10}%`;

    document.getElementById('conf-val').textContent = conf;
    document.getElementById('clar-val').textContent = clar;
    document.getElementById('relev-val').textContent = relev;
}

function updateFillers(fillerCounts, total) {
    document.getElementById('filler-total').textContent = total;
    const list = document.getElementById('filler-list');
    list.innerHTML = '';
    Object.entries(fillerCounts).forEach(([word, count]) => {
        const tag = document.createElement('div');
        tag.className = 'filler-tag';
        tag.textContent = `"${word}" ×${count}`;
        list.appendChild(tag);
    });
}

function updateTips(tips) {
    if (!tips || tips.length === 0) return;
    const bar = document.getElementById('tips-bar');
    const content = document.getElementById('tips-content');
    content.innerHTML = '';
    tips.forEach(tip => {
        const tag = document.createElement('div');
        tag.className = 'tip-tag';
        tag.textContent = tip;
        content.appendChild(tag);
    });
    bar.style.display = 'flex';
}

function showFeedback(analysis, qNum) {
    document.getElementById('overall-badge').textContent = `${analysis.overall_score}/10`;

    const sl = document.getElementById('strengths-list');
    sl.innerHTML = '';
    (analysis.strengths || []).forEach(s => {
        const li = document.createElement('li');
        li.textContent = s;
        sl.appendChild(li);
    });

    const il = document.getElementById('improvements-list');
    il.innerHTML = '';
    (analysis.improvements || []).forEach(i => {
        const li = document.createElement('li');
        li.textContent = i;
        il.appendChild(li);
    });

    document.getElementById('brief-feedback').textContent = analysis.brief_feedback || '';

    const card = document.getElementById('feedback-card');
    card.style.display = 'block';
    card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function hideFeedback() {
    document.getElementById('feedback-card').style.display = 'none';
    document.getElementById('tips-bar').style.display = 'none';
}

function resetAnswerArea() {
    document.getElementById('answer-input').value = '';
    document.getElementById('word-count').textContent = '0 words';
    document.getElementById('submit-btn').disabled = false;
}

function markQuestionDone(num) {
    const dots = document.querySelectorAll('.q-dot');
    dots.forEach((dot, i) => {
        if (i < num - 1) dot.classList.add('done');
    });
}

function addQuestionDot(num) {
    const dots = document.getElementById('q-dots');
    // mark all previous as done
    dots.querySelectorAll('.q-dot').forEach(d => {
        d.classList.remove('active');
        d.classList.add('done');
    });
    const newDot = document.createElement('div');
    newDot.className = 'q-dot active';
    dots.appendChild(newDot);
}

// ─── SPEECH RECOGNITION ──────────────────────────────────────────────
function toggleSpeech() {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
        alert('Speech recognition is not supported in your browser. Please use Chrome or Edge.');
        return;
    }

    if (isListening) {
        stopListening();
    } else {
        startListening();
    }
}

function startListening() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-IN';

    const textarea = document.getElementById('answer-input');
    const existing = textarea.value;
    let interimText = '';

    recognition.onresult = (e) => {
        let final = '';
        let interim = '';
        for (let i = e.resultIndex; i < e.results.length; i++) {
            if (e.results[i].isFinal) {
                final += e.results[i][0].transcript + ' ';
            } else {
                interim += e.results[i][0].transcript;
            }
        }
        if (final) {
            textarea.value = (existing + ' ' + textarea.value.replace(existing, '').trim() + ' ' + final).trim();
        }
        interimText = interim;
        const words = textarea.value.trim() ? textarea.value.trim().split(/\s+/).length : 0;
        document.getElementById('word-count').textContent = `${words} words`;
    };

    recognition.onerror = () => stopListening();
    recognition.onend = () => { if (isListening) recognition.start(); };

    recognition.start();
    isListening = true;

    document.getElementById('mic-btn').classList.add('listening');
    document.getElementById('mic-label').textContent = 'Stop';
    document.getElementById('rec-dot').classList.add('listening');
}

function stopListening() {
    if (recognition) recognition.stop();
    isListening = false;
    document.getElementById('mic-btn').classList.remove('listening');
    document.getElementById('mic-label').textContent = 'Speak';
    document.getElementById('rec-dot').classList.remove('listening');
}

// ─── END INTERVIEW / REPORT ───────────────────────────────────────────
async function endInterview() {
    if (scores.length === 0) {
        alert('Please answer at least one question before ending the interview.');
        return;
    }

    if (!confirm('End the interview and see your full report?')) return;

    if (isListening) stopListening();
    showLoading('Generating your performance report...');

    try {
        const res = await fetch('/api/end', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({})
        });
        const data = await res.json();

        if (data.success) {
            renderReport(data);
            switchScreen('report');
        }
    } catch (e) {
        alert('Error generating report: ' + e.message);
    } finally {
        hideLoading();
    }
}

function renderReport(data) {
    const { summary, stats, candidate_name, interview_type, job_role } = data;

    document.getElementById('report-title').textContent = `${candidate_name}'s Interview Report`;
    document.getElementById('report-subtitle').textContent = `${interview_type} Interview · ${job_role}`;

    // Score ring animation
    const score = stats.avg_score;
    const circumference = 314;
    const offset = circumference - (score / 10) * circumference;
    setTimeout(() => {
        document.getElementById('score-circle').style.strokeDashoffset = offset;
    }, 300);
    document.getElementById('score-big').textContent = score.toFixed(1);

    // Recommendation color
    const recBadge = document.getElementById('rec-badge');
    recBadge.textContent = summary.hiring_recommendation;
    if (summary.hiring_recommendation?.includes('Highly')) {
        recBadge.style.background = 'rgba(16,185,129,0.12)';
        recBadge.style.borderColor = 'rgba(16,185,129,0.3)';
        recBadge.style.color = '#10b981';
    } else if (summary.hiring_recommendation?.includes('Needs')) {
        recBadge.style.background = 'rgba(239,68,68,0.1)';
        recBadge.style.borderColor = 'rgba(239,68,68,0.3)';
        recBadge.style.color = '#f87171';
    }

    // Stats
    document.getElementById('stat-questions').textContent = stats.total_questions;
    document.getElementById('stat-words').textContent = stats.total_words;
    document.getElementById('stat-avg-words').textContent = stats.avg_words_per_answer;
    document.getElementById('stat-fillers').textContent = stats.total_fillers;

    // Assessment
    document.getElementById('overall-assessment').textContent = summary.overall_assessment;
    document.getElementById('top-strength').textContent = summary.top_strength;
    document.getElementById('top-priority').textContent = summary.top_priority;

    // Filler chart
    const fillerArea = document.getElementById('filler-chart-area');
    fillerArea.innerHTML = '';
    const fillers = stats.filler_breakdown || {};
    const maxFiller = Math.max(...Object.values(fillers), 1);
    if (Object.keys(fillers).length === 0) {
        fillerArea.innerHTML = '<div style="color:var(--green);font-size:13px;">🎉 No filler words detected!</div>';
    } else {
        Object.entries(fillers).sort((a,b) => b[1]-a[1]).forEach(([word, count]) => {
            const row = document.createElement('div');
            row.className = 'filler-bar-row';
            row.innerHTML = `
                <span>"${word}"</span>
                <div class="filler-bar-bg">
                    <div class="filler-bar-fill" style="width:0%" data-target="${(count/maxFiller)*100}%"></div>
                </div>
                <span>${count}</span>`;
            fillerArea.appendChild(row);
        });
        setTimeout(() => {
            document.querySelectorAll('.filler-bar-fill').forEach(el => {
                el.style.width = el.dataset.target;
            });
        }, 400);
    }

    // Scores per question
    const scoreBars = document.getElementById('score-bars');
    scoreBars.innerHTML = '';
    stats.scores.forEach((s, i) => {
        const color = s >= 8 ? '#10b981' : s >= 6 ? '#00e5ff' : s >= 4 ? '#f59e0b' : '#ef4444';
        const row = document.createElement('div');
        row.className = 'score-bar-row';
        row.innerHTML = `
            <span>Q${i+1}</span>
            <div class="score-bar-bg">
                <div class="score-bar-fill" style="width:0%;background:${color}" data-target="${s*10}%"></div>
            </div>
            <span>${s}/10</span>`;
        scoreBars.appendChild(row);
    });
    setTimeout(() => {
        document.querySelectorAll('.score-bar-fill').forEach(el => {
            el.style.width = el.dataset.target;
        });
    }, 400);

    // Next steps
    const stepsList = document.getElementById('next-steps-list');
    stepsList.innerHTML = '';
    (summary.next_steps || []).forEach(step => {
        const li = document.createElement('li');
        li.textContent = step;
        stepsList.appendChild(li);
    });
}

// ─── UTILITIES ───────────────────────────────────────────────────────
function switchScreen(name) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(`screen-${name}`).classList.add('active');
    window.scrollTo(0, 0);
}

function showLoading(text) {
    document.getElementById('loading-text').textContent = text || 'Loading...';
    document.getElementById('loading-overlay').style.display = 'flex';
}

function hideLoading() {
    document.getElementById('loading-overlay').style.display = 'none';
}

function restartApp() {
    scores = [];
    questionCount = 0;
    currentQuestion = '';
    nextQuestion = '';
    resetAnswerArea();
    document.getElementById('filler-total').textContent = '0';
    document.getElementById('filler-list').innerHTML = '';
    document.querySelectorAll('.meter-fill').forEach(m => m.style.width = '0%');
    document.getElementById('conf-val').textContent = '—';
    document.getElementById('clar-val').textContent = '—';
    document.getElementById('relev-val').textContent = '—';
    switchScreen('setup');
}
