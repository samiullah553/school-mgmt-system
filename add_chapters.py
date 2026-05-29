import json
import os

# Chapter mapping: topic -> chapter name
chapter_mapping = {
    # Physics chapters
    "Kinematics": "Ch 1: Motion & Forces",
    "Forces": "Ch 1: Motion & Forces",
    "Motion": "Ch 1: Motion & Forces",
    "Mechanics": "Ch 1: Motion & Forces",
    
    "Energy": "Ch 2: Energy & Work",
    "Work": "Ch 2: Energy & Work",
    "Pressure": "Ch 2: Energy & Work",
    
    "Waves": "Ch 3: Waves & Light",
    "Light": "Ch 3: Waves & Light",
    "Optics": "Ch 3: Waves & Light",
    
    "Thermodynamics": "Ch 4: Heat & Thermodynamics",
    
    "Electromagnetism": "Ch 5: Electromagnetism",
    
    "Relativity": "Ch 6: Modern Physics",
    "Quantum Mechanics": "Ch 6: Modern Physics",
    "Simple Harmonic Motion": "Ch 6: Modern Physics",
    "Wave-Particle Duality": "Ch 6: Modern Physics",
    
    # Mathematics chapters
    "Algebra": "Ch 1: Algebra",
    
    "Geometry": "Ch 2: Geometry",
    "Coordinate Geometry": "Ch 2: Geometry",
    
    "Trigonometry": "Ch 3: Trigonometry",
    
    "Series": "Ch 4: Series & Sequences",
    
    "Logarithm": "Ch 5: Logarithm",
    
    "Calculus": "Ch 6: Calculus",
    "Integration": "Ch 6: Calculus",
    "Calculus Applications": "Ch 6: Calculus",
    "Quadratic": "Ch 1: Algebra",
    
    # English chapters
    "Grammar": "Ch 1: Grammar & Writing",
    "Writing": "Ch 1: Grammar & Writing",
    
    "Literature": "Ch 2: Literature",
    "Comprehension": "Ch 2: Literature",
    "Analysis": "Ch 2: Literature",
    
    "Essay": "Ch 3: Essay Writing",
    
    "Literary Criticism": "Ch 4: Literary Criticism",
    "Interpretation": "Ch 4: Literary Criticism",
    "Critique": "Ch 4: Literary Criticism",
}

json_files = ["Grade9-A.json", "Grade10-A.json", "Grade10-B.json", "Grade11-A.json", "Grade12-A.json"]

for filename in json_files:
    filepath = f"C:\\Users\\SAMIULLAH\\Desktop\\schol-mgmt\\school-mgmt-system\\{filename}"
    
    if not os.path.exists(filepath):
        print(f"Skipping {filename} - not found")
        continue
    
    with open(filepath, 'r', encoding='utf-8') as f:
        data = json.load(f)
    
    # Add chapters to all questions
    for subject, levels in data['subjects'].items():
        for level, question_types in levels.items():
            for qtype, questions in question_types.items():
                for question in questions:
                    topic = question.get('topic', '')
                    # Map topic to chapter
                    chapter = chapter_mapping.get(topic, f"Ch: {topic}")
                    question['chapter'] = chapter
    
    # Save updated file
    with open(filepath, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    
    print(f"Updated {filename}")

print("All files updated with chapters!")
