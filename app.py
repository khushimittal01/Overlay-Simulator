from flask import Flask, render_template, request, jsonify, session
import anthropic
import json
import re
import os

app = Flask(__name__)
app.secret_key = "interview_simulator_secret_2024"

client = anthropic.Anthropic(api_key=os.environ.get("ANTHROPIC_API_KEY"))

FILLER_WORDS = [
    "um", "uh", "like", "you know", "basically", "actually",
    "literally", "right", "so", "okay", "well", "kind of",
    "sort of", "i mean", "honestly", "obviously"
]

def count_fillers(text):
    text_lower = text.lower()
    counts = {}
    total = 0
    for word in FILLER_WORDS:
        pattern = r'\b' + re.escape(word) + r'\b'
        count = len(re.findall(pattern, text_lower))
        if count > 0:
            counts[word] = count
            total += count
    return counts, total

def analyze_answer_with_claude(question, answer, interview_type, conversation_history):
    filler_counts, total_fillers = count_fillers(answer)
    word_count = len(answer.split())
    
    system_prompt = """You are an expert AI interview coach analyzing a candidate's answer.
    
    Return ONLY a valid JSON object with exactly this structure (no markdown, no extra text):
    {
        "confidence_score": <number 1-10>,
        "clarity_score": <number 1-10>,
        "relevance_score": <number 1-10>,
        "overall_score": <number 1-10>,
        "strengths": ["<strength 1>", "<strength 2>"],
        "improvements": ["<improvement 1>", "<improvement 2>"],
        "live_tips": ["<tip 1>", "<tip 2>", "<tip 3>"],
        "follow_up_question": "<next interview question>",
        "brief_feedback": "<2-3 sentence coaching summary>"
    }
    
    Base scores on: answer quality, structure (STAR method for behavioral), specificity, confidence of language used.
    Keep feedback constructive and encouraging.
    The follow_up_question should naturally continue the interview based on their answer."""

    user_message = f"""Interview Type: {interview_type}
Question Asked: {question}
Candidate's Answer: {answer}
Word Count: {word_count}
Filler Words Detected: {json.dumps(filler_counts)} (Total: {total_fillers})

Analyze this answer and provide coaching feedback."""

    response = client.messages.create(
        model="claude-sonnet-4-20250514",
        max_tokens=1000,
        system=system_prompt,
        messages=[{"role": "user", "content": user_message}]
    )
    
    response_text = response.content[0].text.strip()
    # Clean any markdown if present
    response_text = re.sub(r'```json\s*|\s*```', '', response_text).strip()
    
    result = json.loads(response_text)
    result["filler_counts"] = filler_counts
    result["total_fillers"] = total_fillers
    result["word_count"] = word_count
    return result

def get_opening_question(interview_type):
    questions = {
        "HR": "Tell me about yourself and what motivated you to apply for this position.",
        "Technical": "Can you walk me through your technical background and the most complex project you've worked on?",
        "Behavioral": "Describe a time when you faced a significant challenge at work or in a project. How did you handle it?",
        "Mixed": "Let's start with you telling me about yourself — your background, skills, and what you're looking for in your next role."
    }
    return questions.get(interview_type, questions["Mixed"])

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/start', methods=['POST'])
def start_interview():
    data = request.json
    interview_type = data.get('interview_type', 'Mixed')
    candidate_name = data.get('candidate_name', 'Candidate')
    job_role = data.get('job_role', 'Software Engineer')
    
    session['interview_type'] = interview_type
    session['candidate_name'] = candidate_name
    session['job_role'] = job_role
    session['conversation_history'] = []
    session['scores'] = []
    session['question_number'] = 1
    session['questions_asked'] = []
    
    opening_question = get_opening_question(interview_type)
    session['current_question'] = opening_question
    session['questions_asked'] = [opening_question]
    
    return jsonify({
        "success": True,
        "question": opening_question,
        "question_number": 1,
        "message": f"Welcome {candidate_name}! Starting your {interview_type} interview for {job_role}."
    })

@app.route('/api/answer', methods=['POST'])
def submit_answer():
    data = request.json
    answer = data.get('answer', '').strip()
    
    if not answer:
        return jsonify({"error": "Please provide an answer"}), 400
    
    current_question = session.get('current_question', '')
    interview_type = session.get('interview_type', 'Mixed')
    conversation_history = session.get('conversation_history', [])
    scores = session.get('scores', [])
    question_number = session.get('question_number', 1)
    
    try:
        analysis = analyze_answer_with_claude(
            current_question, answer, interview_type, conversation_history
        )
        
        conversation_history.append({
            "question": current_question,
            "answer": answer,
            "analysis": analysis
        })
        scores.append(analysis['overall_score'])
        
        session['conversation_history'] = conversation_history
        session['scores'] = scores
        session['question_number'] = question_number + 1
        session['current_question'] = analysis.get('follow_up_question', '')
        
        questions_asked = session.get('questions_asked', [])
        if analysis.get('follow_up_question'):
            questions_asked.append(analysis['follow_up_question'])
        session['questions_asked'] = questions_asked
        
        return jsonify({
            "success": True,
            "analysis": analysis,
            "question_number": question_number,
            "next_question": analysis.get('follow_up_question', ''),
            "next_question_number": question_number + 1
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/end', methods=['POST'])
def end_interview():
    conversation_history = session.get('conversation_history', [])
    scores = session.get('scores', [])
    candidate_name = session.get('candidate_name', 'Candidate')
    interview_type = session.get('interview_type', 'Mixed')
    job_role = session.get('job_role', 'Software Engineer')
    
    if not scores:
        return jsonify({"error": "No answers recorded"}), 400
    
    avg_score = sum(scores) / len(scores)
    
    all_fillers = {}
    total_words = 0
    for entry in conversation_history:
        analysis = entry.get('analysis', {})
        for word, count in analysis.get('filler_counts', {}).items():
            all_fillers[word] = all_fillers.get(word, 0) + count
        total_words += analysis.get('word_count', 0)
    
    all_strengths = []
    all_improvements = []
    for entry in conversation_history:
        analysis = entry.get('analysis', {})
        all_strengths.extend(analysis.get('strengths', []))
        all_improvements.extend(analysis.get('improvements', []))
    
    summary_prompt = f"""Based on this interview performance for {candidate_name} applying for {job_role} ({interview_type} interview):
    - Overall Score: {avg_score:.1f}/10
    - Questions answered: {len(scores)}
    - Key strengths observed: {all_strengths[:4]}
    - Areas for improvement: {all_improvements[:4]}
    
    Return ONLY a JSON object with this structure:
    {{
        "overall_assessment": "<2-3 sentence overall assessment>",
        "top_strength": "<their single biggest strength>",
        "top_priority": "<single most important thing to improve>",
        "hiring_recommendation": "<Highly Recommended / Recommended / Needs Improvement>",
        "next_steps": ["<action 1>", "<action 2>", "<action 3>"]
    }}"""
    
    response = client.messages.create(
        model="claude-sonnet-4-20250514",
        max_tokens=600,
        messages=[{"role": "user", "content": summary_prompt}]
    )
    
    response_text = response.content[0].text.strip()
    response_text = re.sub(r'```json\s*|\s*```', '', response_text).strip()
    summary = json.loads(response_text)
    
    return jsonify({
        "success": True,
        "summary": summary,
        "stats": {
            "avg_score": round(avg_score, 1),
            "total_questions": len(scores),
            "scores": scores,
            "total_fillers": sum(all_fillers.values()),
            "filler_breakdown": all_fillers,
            "total_words": total_words,
            "avg_words_per_answer": round(total_words / len(scores)) if scores else 0
        },
        "candidate_name": candidate_name,
        "interview_type": interview_type,
        "job_role": job_role
    })

if __name__ == '__main__':
    app.run(debug=True, port=5000)
