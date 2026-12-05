"""Shared AI output and browser input contracts."""
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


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
