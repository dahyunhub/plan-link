"""Shared AI output and browser input contracts."""
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator


class Model(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Evidence(Model):
    document: str
    version: int
    quote: str


class ReviewedDocument(Model):
    document: str
    version: int
    sha256: str


class Summary(Model):
    text: str
    evidence: list[Evidence]


class Finding(Model):
    key: str
    kind: Literal["conflict", "possible_conflict", "missing", "unreflected", "needs_definition"]
    severity: Literal["high", "medium", "low"]
    title: str
    detail: str
    action: str
    roles: list[str]
    evidence: list[Evidence]


class Resolution(Model):
    issue_id: str
    reason: str
    evidence: list[Evidence]


class ReviewResult(Model):
    review_id: str
    bundle_sha256: str
    coverage: Literal["complete", "partial"]
    limitations: list[str]
    reviewed_documents: list[ReviewedDocument]
    changes: list[Summary]
    standards: list[Summary]
    findings: list[Finding]
    resolutions: list[Resolution]


class RecheckInput(Model):
    plan: str = Field(min_length=8, max_length=30000)


class ReviewInput(RecheckInput):
    minutes: str = Field(min_length=8, max_length=30000)


class ReviewDocument(Model):
    id: str = Field(pattern=r"^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$")
    role: Literal["base", "target"]
    name: str = Field(min_length=1, max_length=120)
    text: str = Field(min_length=8, max_length=30000)


class DocumentSet(Model):
    documents: list[ReviewDocument] = Field(min_length=2, max_length=5)

    @model_validator(mode="after")
    def validate_documents(self):
        if sum(doc.role == "base" for doc in self.documents) != 1:
            raise ValueError("기준 문서 1개가 필요합니다.")
        if len({doc.id for doc in self.documents}) != len(self.documents):
            raise ValueError("문서 ID가 중복됩니다.")
        if any(not doc.name.strip() or len(doc.text.strip()) < 8 for doc in self.documents):
            raise ValueError("문서 이름과 내용이 필요합니다.")
        return self
