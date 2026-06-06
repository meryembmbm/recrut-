from sqlalchemy import Column, Integer, String, Boolean, DateTime
from sqlalchemy.sql import func
from app.database import Base


class User(Base):
    __tablename__ = "users"

    id            = Column(Integer, primary_key=True, index=True)
    email         = Column(String(200), unique=True, index=True, nullable=False)
    full_name     = Column(String(200), nullable=True)
    hashed_password = Column(String(300), nullable=False)
    role          = Column(String(50), default="recruiter")  # "admin", "recruiter"
    is_active     = Column(Boolean, default=True)
    created_at    = Column(DateTime(timezone=True), server_default=func.now())
