import hashlib
import json
import os
import re
import requests
from typing import List, Dict, Any, Optional
from app.utils.resume_parser import extract_skills_from_text

def compute_dedup_hash(title: str, company: str, url: str) -> str:
    """Create a unique deterministic hash to prevent duplicate job insertion."""
    normalized = f"{title.strip().lower()}_{company.strip().lower()}_{url.strip().lower()}"
    return hashlib.sha256(normalized.encode("utf-8")).hexdigest()

def clean_html(raw_html: str) -> str:
    """Strip HTML tags and convert to clean text."""
    if not raw_html:
        return ""
    try:
        from bs4 import BeautifulSoup
        soup = BeautifulSoup(raw_html, "html.parser")
        return soup.get_text(separator=" ", strip=True)
    except Exception:
        # Fast regex tag stripper
        clean = re.sub(r'<[^<]+?>', ' ', raw_html)
        return ' '.join(clean.split())

class BaseJobAdapter:
    source_name = "base"

    def fetch_jobs(self) -> List[Dict[str, Any]]:
        raise NotImplementedError

class SampleJobAdapter(BaseJobAdapter):
    """Loads realistic curated job data so system is 100% functional out of the box."""
    source_name = "sample_data"

    def fetch_jobs(self) -> List[Dict[str, Any]]:
        sample_path = os.path.join(os.path.dirname(__file__), "..", "..", "sample_data", "jobs.json")
        sample_path = os.path.abspath(sample_path)
        if not os.path.exists(sample_path):
            return []
        
        try:
            with open(sample_path, "r", encoding="utf-8") as f:
                jobs = json.load(f)
            
            normalized_jobs = []
            for item in jobs:
                title = item.get("title", "Software Engineer")
                company = item.get("company", "Company")
                url = item.get("url", f"https://example.com/jobs/{hashlib.md5(title.encode()).hexdigest()[:8]}")
                desc = item.get("description", "")
                skills = item.get("skills") or extract_skills_from_text(f"{title} {desc}")
                
                normalized_jobs.append({
                    "source": self.source_name,
                    "source_id": hashlib.md5(url.encode()).hexdigest()[:12],
                    "title": title,
                    "company": company,
                    "location": item.get("location", "Remote"),
                    "description": desc,
                    "salary_range": item.get("salary_range", "$100k - $140k"),
                    "experience_level": item.get("experience_level", "Mid-Senior"),
                    "employment_type": item.get("employment_type", "Full-time"),
                    "url": url,
                    "dedup_hash": compute_dedup_hash(title, company, url),
                    "skills": skills
                })
            return normalized_jobs
        except Exception as e:
            print(f"Error loading sample jobs: {e}")
            return []

class RemoteOKJobAdapter(BaseJobAdapter):
    source_name = "remoteok"
    URL = "https://remoteok.com/api"

    def fetch_jobs(self) -> List[Dict[str, Any]]:
        headers = {"User-Agent": "JobAlertAgent/1.0 (Mozilla/5.0 Windows NT 10.0)"}
        try:
            response = requests.get(self.URL, headers=headers, timeout=5)
            if response.status_code != 200:
                return []
            
            data = response.json()
            jobs = []
            items = data[1:] if len(data) > 1 and isinstance(data[0], dict) and "legal" in data[0] else data

            for item in items[:20]:
                if not isinstance(item, dict):
                    continue
                title = item.get("position") or item.get("title")
                company = item.get("company")
                url = item.get("url") or item.get("apply_url")
                if not title or not company or not url:
                    continue

                description = clean_html(item.get("description", ""))
                tags = item.get("tags") or []
                skills = tags + extract_skills_from_text(f"{title} {description}")

                jobs.append({
                    "source": self.source_name,
                    "source_id": str(item.get("id")),
                    "title": title,
                    "company": company,
                    "location": item.get("location") or "Remote",
                    "description": description[:3000],
                    "salary_range": f"${item.get('salary_min', 80000)} - ${item.get('salary_max', 150000)}" if item.get("salary_min") else None,
                    "experience_level": "Mid-Senior",
                    "employment_type": "Full-time",
                    "url": url,
                    "dedup_hash": compute_dedup_hash(title, company, url),
                    "skills": list(set(skills))
                })
            return jobs
        except Exception:
            return []

class ArbeitnowJobAdapter(BaseJobAdapter):
    source_name = "arbeitnow"
    URL = "https://www.arbeitnow.com/api/job-board-api"

    def fetch_jobs(self) -> List[Dict[str, Any]]:
        try:
            response = requests.get(self.URL, timeout=5)
            if response.status_code != 200:
                return []
            data = response.json().get("data", [])
            jobs = []
            for item in data[:20]:
                title = item.get("title")
                company = item.get("company_name")
                url = item.get("url")
                if not title or not company or not url:
                    continue
                desc = clean_html(item.get("description", ""))
                tags = item.get("tags", [])
                skills = tags + extract_skills_from_text(f"{title} {desc}")
                
                jobs.append({
                    "source": self.source_name,
                    "source_id": item.get("slug") or url,
                    "title": title,
                    "company": company,
                    "location": item.get("location", "Remote"),
                    "description": desc[:3000],
                    "salary_range": None,
                    "experience_level": "Mid",
                    "employment_type": "Full-time" if not item.get("remote") else "Remote",
                    "url": url,
                    "dedup_hash": compute_dedup_hash(title, company, url),
                    "skills": list(set(skills))
                })
            return jobs
        except Exception:
            return []

class JobCollectionManager:
    def __init__(self):
        self.adapters = [
            SampleJobAdapter(),
            RemoteOKJobAdapter(),
            ArbeitnowJobAdapter()
        ]

    def collect_all_jobs(self, db_session) -> Dict[str, int]:
        from app.models import Job, Skill

        new_count = 0
        total_fetched = 0

        for adapter in self.adapters:
            try:
                jobs_data = adapter.fetch_jobs()
                total_fetched += len(jobs_data)
                for item in jobs_data:
                    existing = db_session.query(Job).filter(
                        (Job.dedup_hash == item["dedup_hash"]) | (Job.url == item["url"])
                    ).first()
                    
                    if existing:
                        continue
                    
                    job = Job(
                        source=item["source"],
                        source_id=item.get("source_id"),
                        title=item["title"],
                        company=item["company"],
                        location=item.get("location", "Remote"),
                        description=item["description"],
                        salary_range=item.get("salary_range"),
                        experience_level=item.get("experience_level"),
                        employment_type=item.get("employment_type", "Full-time"),
                        url=item["url"],
                        dedup_hash=item["dedup_hash"]
                    )
                    
                    for skill_name in item.get("skills", []):
                        if not skill_name or len(skill_name) < 2:
                            continue
                        normalized_skill = skill_name.strip().title()
                        skill_obj = db_session.query(Skill).filter(Skill.name.ilike(normalized_skill)).first()
                        if not skill_obj:
                            skill_obj = Skill(name=normalized_skill)
                            db_session.add(skill_obj)
                            db_session.flush()
                        job.skills.append(skill_obj)

                    db_session.add(job)
                    new_count += 1
                
                db_session.commit()
            except Exception as e:
                db_session.rollback()
                print(f"Error in adapter {adapter.source_name}: {e}")

        return {"fetched": total_fetched, "inserted": new_count}
