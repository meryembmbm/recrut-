from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

class JobCreate(BaseModel):
    title: str
    company: Optional[str] = None
    description: str
    department: Optional[str] = None
    contract: Optional[str] = None
    location: Optional[str] = None
    status: Optional[str] = "ouvert"
    deadline: Optional[str] = None
    salary_min: Optional[float] = None
    salary_max: Optional[float] = None
    experience_level: Optional[str] = None
    required_skills: List[str] = []
    preferred_skills: List[str] = []
    min_experience_years: int = 0
    education_level: Optional[str] = None

class JobUpdate(BaseModel):
    title: Optional[str] = None
    company: Optional[str] = None
    description: Optional[str] = None
    department: Optional[str] = None
    contract: Optional[str] = None
    location: Optional[str] = None
    status: Optional[str] = None
    deadline: Optional[str] = None
    salary_min: Optional[float] = None
    salary_max: Optional[float] = None
    experience_level: Optional[str] = None
    required_skills: Optional[List[str]] = None
    preferred_skills: Optional[List[str]] = None
    is_active: Optional[bool] = None
    education_level: Optional[str] = None

class JobOut(BaseModel):
    id: int
    title: str
    company: Optional[str]
    description: str
    department: Optional[str]
    contract: Optional[str]
    location: Optional[str]
    status: Optional[str]
    deadline: Optional[str]
    salary_min: Optional[float]
    salary_max: Optional[float]
    experience_level: Optional[str]
    required_skills: List[str]
    preferred_skills: List[str]
    min_experience_years: int
    education_level: Optional[str]
    is_active: bool
    created_at: datetime
    created_by: Optional[int] = None
    candidates_count: Optional[int] = 0

    class Config:
        from_attributes = True