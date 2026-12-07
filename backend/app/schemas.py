from typing import Literal

from pydantic import BaseModel, Field


class AnalyseRequest(BaseModel):
    text: str = Field(min_length=10, max_length=50000)


class EvidenceItem(BaseModel):
    title: str
    explanation: str
    quote: str


class UnclearItem(BaseModel):
    original_wording: str
    why_unclear: str
    needs_clarification: str


class MissingItem(BaseModel):
    title: str
    explanation: str
    priority: Literal["high", "medium", "low"] = "medium"


class Deliverable(BaseModel):
    id: str
    text: str
    completed: bool = False
    status: Literal["confirmed", "unclear", "suggested"] = "suggested"


class Question(BaseModel):
    id: str
    text: str
    priority: Literal["high", "medium", "low"] = "medium"


class ProjectBrief(BaseModel):
    project_overview: str = "To be confirmed"
    objectives: list[str] = Field(default_factory=list)
    confirmed_scope: list[str] = Field(default_factory=list)
    features_deliverables: list[str] = Field(default_factory=list)
    design_requirements: list[str] = Field(default_factory=list)
    technical_constraints: list[str] = Field(default_factory=list)
    timeline_deadlines: str = "To be confirmed"
    responsibilities: list[str] = Field(default_factory=list)
    unresolved_decisions: list[str] = Field(default_factory=list)
    client_clarification_requirements: list[str] = Field(default_factory=list)
    definition_of_done: list[str] = Field(default_factory=list)


class AnalysisResponse(BaseModel):
    original_request: str
    confirmed: list[EvidenceItem]
    unclear: list[UnclearItem]
    missing: list[MissingItem]
    deliverables: list[Deliverable]
    questions: list[Question]
    brief: ProjectBrief
    ai_processed: bool
