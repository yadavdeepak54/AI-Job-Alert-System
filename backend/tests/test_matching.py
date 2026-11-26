import unittest
from app.utils.resume_parser import extract_skills_from_text
from app.ai.matcher import compute_hybrid_match, calculate_role_match_score

class TestMatching(unittest.TestCase):
    def test_resume_parser_skills_extraction(self):
        text = "Candidate with 5 years of Python, FastAPI, Docker, and AWS experience. Built REST APIs."
        skills = extract_skills_from_text(text)
        upper_skills = [s.upper() for s in skills]
        self.assertIn("Python", skills)
        self.assertTrue("FASTAPI" in upper_skills or "Fastapi" in skills)
        self.assertIn("Docker", skills)
        self.assertTrue("AWS" in upper_skills or "Aws" in skills)

    def test_role_match_score(self):
        score = calculate_role_match_score(
            preferred_roles="Backend Engineer, Python Developer",
            candidate_title="Senior Python Backend Developer",
            job_title="Senior Python Backend Engineer"
        )
        self.assertGreaterEqual(score, 0.8)

    def test_hybrid_match_scoring(self):
        res = compute_hybrid_match(
            candidate_profile_text="Senior Python Backend Engineer building FastAPI, Docker, Redis",
            candidate_skills=["Python", "FastAPI", "Docker", "PostgreSQL"],
            preferred_roles="Backend Engineer",
            candidate_title="Senior Python Engineer",
            preferred_locations="Remote",
            candidate_employment_type="Full-time",
            job_title="Senior Python Backend Engineer",
            job_description="Looking for Python and FastAPI expert with Docker and PostgreSQL knowledge.",
            job_skills=["Python", "FastAPI", "Docker", "PostgreSQL"],
            job_location="Remote"
        )
        self.assertGreaterEqual(res["score"], 50.0)
        self.assertIn("semantic_score", res)
        self.assertIn("explanation", res)

if __name__ == "__main__":
    unittest.main()
