import os
import re
from typing import List, Set

SKILL_TAXONOMY = {
    # Languages
    "python", "javascript", "typescript", "java", "c++", "c#", "go", "golang", "rust", "ruby", "php", "swift", "kotlin", "scala", "r", "sql", "html", "css", "bash", "shell",
    # Frameworks & Libraries
    "fastapi", "django", "flask", "react", "next.js", "vue", "angular", "node.js", "express", "spring", "spring boot", "asp.net", "laravel", "rails", "tailwind", "bootstrap",
    # AI & ML
    "machine learning", "deep learning", "nlp", "llm", "transformers", "pytorch", "tensorflow", "scikit-learn", "huggingface", "pandas", "numpy", "opencv", "computer vision", "langchain",
    # Cloud & DevOps
    "docker", "kubernetes", "aws", "azure", "gcp", "terraform", "ansible", "ci/cd", "jenkins", "github actions", "linux", "git", "prometheus", "grafana",
    # Databases & Queues
    "postgresql", "postgres", "mysql", "sqlite", "mongodb", "redis", "elasticsearch", "kafka", "rabbitmq", "cassandra", "graphql", "rest api", "microservices",
    # Methodologies & Tools
    "agile", "scrum", "jira", "tdd", "unit testing", "system design", "distributed systems"
}

def extract_text_from_pdf(pdf_path: str) -> str:
    """Extract clean text from an uploaded PDF file with optional pypdf support."""
    if not os.path.exists(pdf_path):
        return ""
    text_content = []
    try:
        from pypdf import PdfReader
        reader = PdfReader(pdf_path)
        for page in reader.pages:
            t = page.extract_text()
            if t:
                text_content.append(t)
        return "\n".join(text_content)
    except Exception:
        # Fallback reading raw string or binary preview
        try:
            with open(pdf_path, "rb") as f:
                raw_data = f.read(50000).decode("latin-1", errors="ignore")
                printable = re.sub(r'[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\xff]', ' ', raw_data)
                return printable
        except Exception:
            return ""

def extract_skills_from_text(text: str) -> List[str]:
    """Scan arbitrary text (resume or job description) and detect known skills."""
    if not text:
        return []
    
    clean_text = " " + text.lower() + " "
    cleaned = re.sub(r'[,/|;()\[\]\n\r]', ' ', clean_text)
    
    found_skills: Set[str] = set()
    for skill in SKILL_TAXONOMY:
        pattern = r'(?<![a-zA-Z0-9_\-])' + re.escape(skill) + r'(?![a-zA-Z0-9_\-])'
        if re.search(pattern, cleaned):
            found_skills.add(skill.title() if len(skill) > 3 and not skill.isupper() else skill.upper() if len(skill) <= 3 else skill)

    return sorted(list(found_skills))
