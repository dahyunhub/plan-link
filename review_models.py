"""Shared AI output and browser input contracts."""
from typing import Generic, Literal, TypeVar

from pydantic import BaseModel, ConfigDict, Field, model_validator


class Model(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Evidence(Model):
    document: str
    version: int
    quote: str
    start_line: int | None = None
    end_line: int | None = None


class LineEvidence(Model):
    document: str
    version: int
    start_line: int
    end_line: int


class ReviewedVersion(Model):
    document: str
    version: int


class ReviewedDocument(ReviewedVersion):
    sha256: str


Reference = TypeVar("Reference", Evidence, LineEvidence)


class Summary(Model, Generic[Reference]):
    text: str
    evidence: list[Reference]


class Finding(Model, Generic[Reference]):
    key: str
    kind: Literal["conflict", "possible_conflict", "missing", "unreflected", "needs_definition"]
    severity: Literal["high", "medium", "low"]
    title: str
    detail: str
    action: str
    roles: list[str]
    evidence: list[Reference]


class Resolution(Model, Generic[Reference]):
    issue_id: str
    reason: str
    evidence: list[Reference]


class ReviewContent(Model, Generic[Reference]):
    coverage: Literal["complete", "partial"]
    limitations: list[str]
    changes: list[Summary[Reference]]
    findings: list[Finding[Reference]]
    resolutions: list[Resolution[Reference]]


class ReviewAnalysis(ReviewContent[LineEvidence]):
    reviewed_documents: list[ReviewedVersion]


class ReviewResult(ReviewContent[Evidence]):
    review_id: str
    bundle_sha256: str
    reviewed_documents: list[ReviewedDocument]
    standards: list[Summary[Evidence]]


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
