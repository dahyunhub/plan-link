"""State/validation tests use synthetic answers; they do not measure AI accuracy."""
import copy
import json
from pathlib import Path
import sys
import tempfile
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from sync import Project, SyncError, json_text


class SyncTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.project = Project(self.root / "project")
        self.project.init("가상 테스트")
        self.auth = "REQ: 비활성 계정은 데이터 조회를 차단한다.\n"
        self.ai = "REQ: 비활성 계정도 데이터 조회를 허용한다.\n"
        self.add("auth", self.auth)
        self.add("ai", self.ai)

    def add(self, doc, text):
        source = self.root / f"{doc}.md"
        source.write_text(text, encoding="utf-8")
        return self.project.add(doc, source, doc, doc)

    def review(self, findings=True):
        info = self.project.review()
        bundle = json.loads(Path(info["bundle"]).read_text())
        result = json.loads((Path(info["bundle"]).parent / "result-template.json").read_text())
        result.update(coverage="complete", limitations=["가상 단위 테스트 응답; AI 정확도 평가 아님"],
                      reviewed_documents=[{"document": d["id"], "version": d["current"],
                        "sha256": d["versions"][str(d["current"])]["sha256"]} for d in bundle["documents"]])
        if findings:
            result["findings"] = [{"key": "account-active-check", "kind": "conflict", "severity": "high",
                "title": "계정 상태 기준 불일치", "detail": "같은 계정의 조회 기준이 다릅니다.",
                "action": "조회 조건을 맞추세요.", "roles": ["auth", "ai"],
                "evidence": [{"document": d["id"], "version": d["current"],
                    "quote": d["versions"][str(d["current"])]["text"].strip()} for d in bundle["documents"]]}]
        return info, bundle, result

    def apply(self, info, result):
        path = Path(info["result_path"])
        path.write_text(json_text(result))
        return self.project.apply(path)

    def open_issue(self):
        info, _, result = self.review()
        self.apply(info, result)
        return "ISSUE-0001"

    def state(self):
        return json.loads((self.project.path / "state.json").read_text())

    def resolution(self, bundle):
        return {"issue_id": "ISSUE-0001", "reason": "현재 두 문서의 계정 상태 기준이 일치합니다.",
                "evidence": [{"document": d["id"], "version": d["current"],
                              "quote": d["versions"][str(d["current"])]["text"].strip()}
                             for d in bundle["documents"]]}

    def test_source_preserved_and_versions_immutable(self):
        before = (self.root / "auth.md").read_bytes()
        stored = self.state()["documents"]["auth"]["versions"]["1"]["path"]
        self.project.approve("auth", 1, "가상 사용자", "가상 결정")
        self.add("auth", self.auth + "추가 정책입니다.\n")
        state = self.state()
        self.assertEqual(state["documents"]["auth"]["current"], 2)
        self.assertEqual(state["documents"]["auth"]["approved"], 1)
        self.assertEqual((self.project.path / stored).read_bytes(), before)
        self.assertEqual((self.root / "auth.md").read_text(), self.auth + "추가 정책입니다.\n")

    def test_duplicate_does_not_create_version_or_invalidate_review(self):
        info, _, result = self.review()
        before = self.state()["revision"]
        self.assertTrue(self.add("auth", self.auth)["duplicate"])
        self.assertEqual(self.state()["revision"], before)
        self.apply(info, result)

    def test_missing_candidate_requires_current_related_scope(self):
        info, bundle, result = self.review()
        result["findings"][0]["kind"] = "missing"
        self.apply(info, result)
        self.add("auth", "REQ: 계정 상태 검사를 포함한 조회 정책을 갱신한다.")
        info, bundle, result = self.review()
        result["findings"][0]["kind"] = "missing"
        result["findings"][0]["evidence"][0].update(version=1, quote="REQ: 비활성 계정은 데이터 조회를 차단한다.")
        with self.assertRaises(SyncError):
            self.apply(info, result)

    def test_requires_two_active_documents(self):
        self.project.activity("ai", False, "검토에서 제외")
        with self.assertRaises(SyncError):
            self.project.review()
        self.project.activity("ai", True, "복원")
        self.assertEqual(len(self.review()[1]["documents"]), 2)

    def test_new_document_is_automatically_included(self):
        self.add("frontend", "프론트는 사용자 식별자 문자열을 전달한다.")
        self.assertEqual({d["id"] for d in self.review(False)[1]["documents"]}, {"auth", "ai", "frontend"})

    def test_document_change_rejects_stale_result_without_state_mutation(self):
        info, _, result = self.review()
        self.add("auth", self.auth + "새로운 문장 추가\n")
        before = copy.deepcopy(self.state())
        with self.assertRaisesRegex(SyncError, "바뀌었습니다"):
            self.apply(info, result)
        self.assertEqual(self.state(), before)

    def test_approval_change_rejects_stale_result(self):
        info, _, result = self.review()
        self.project.approve("auth", 1, "사용자", "결정 기록")
        with self.assertRaises(SyncError):
            self.apply(info, result)

    def test_missing_findings_do_not_resolve_and_defer_is_preserved(self):
        self.open_issue()
        self.project.defer("ISSUE-0001", "담당자 논의 필요")
        info, _, result = self.review(False)
        self.apply(info, result)
        issue = self.state()["issues"]["ISSUE-0001"]
        self.assertEqual(issue["status"], "deferred")
        self.assertTrue(issue["needs_recheck"])

    def test_same_key_reuses_issue_id(self):
        self.open_issue()
        info, _, result = self.review()
        self.apply(info, result)
        self.assertEqual(list(self.state()["issues"]), ["ISSUE-0001"])
        self.assertEqual(len(self.state()["issues"]["ISSUE-0001"]["history"]), 2)

    def test_changed_documents_can_resolve_and_reopen(self):
        self.open_issue()
        self.add("ai", self.auth)
        info, bundle, result = self.review(False)
        result["resolutions"] = [self.resolution(bundle)]
        self.apply(info, result)
        self.assertEqual(self.state()["issues"]["ISSUE-0001"]["status"], "resolved")
        self.add("ai", self.ai)
        info, _, result = self.review()
        self.apply(info, result)
        self.assertEqual(self.state()["issues"]["ISSUE-0001"]["status"], "open")
        self.assertEqual(len(self.state()["issues"]), 1)

    def test_unchanged_documents_cannot_be_marked_resolved(self):
        self.open_issue()
        info, bundle, result = self.review(False)
        result["resolutions"] = [self.resolution(bundle)]
        with self.assertRaisesRegex(SyncError, "그대로"):
            self.apply(info, result)

    def test_partial_review_cannot_resolve(self):
        self.open_issue()
        self.add("ai", self.auth)
        info, bundle, result = self.review(False)
        result["coverage"] = "partial"
        result["resolutions"] = [self.resolution(bundle)]
        with self.assertRaises(SyncError):
            self.apply(info, result)

    def test_partial_review_reports_unknown_total(self):
        info, _, result = self.review(False)
        result.update(coverage="partial", reviewed_documents=[], limitations=["입력 읽기 실패"])
        out = self.apply(info, result)
        self.assertIn("전체 충돌 건수 판정 불가", Path(out["briefing"]).read_text())

    def test_fabricated_quote_rejected(self):
        info, _, result = self.review()
        result["findings"][0]["evidence"][0]["quote"] = "이 문장은 원문에 존재하지 않습니다."
        with self.assertRaisesRegex(SyncError, "원문"):
            self.apply(info, result)
        self.assertFalse(self.state()["issues"])

    def test_old_version_cannot_be_used_for_current_conflict(self):
        self.add("auth", self.auth + "새로운 추가 조건입니다.\n")
        info, _, result = self.review()
        result["findings"][0]["evidence"][0]["version"] = 1
        result["findings"][0]["evidence"][0]["quote"] = self.auth.strip()
        with self.assertRaises(SyncError):
            self.apply(info, result)

    def test_unapproved_summary_rejected_and_approved_summary_allowed(self):
        info, _, result = self.review(False)
        result["standards"] = [{"text": "승인된 조회 기준", "evidence": [
            {"document": "auth", "version": 1, "quote": self.auth.strip()}]}]
        with self.assertRaisesRegex(SyncError, "승인된"):
            self.apply(info, result)
        self.project.approve("auth", 1, "가상 작성자", "가상 근거")
        info2, _, result2 = self.review(False)
        result2["standards"] = result["standards"]
        self.apply(info2, result2)

    def test_bundle_tampering_rejected(self):
        info, _, result = self.review()
        path = Path(info["bundle"])
        path.write_text(path.read_text() + " ")
        with self.assertRaisesRegex(SyncError, "해시"):
            self.apply(info, result)

    def test_stored_document_tampering_rejected(self):
        info, _, result = self.review()
        rel = self.state()["documents"]["auth"]["versions"]["1"]["path"]
        (self.project.path / rel).write_text("외부에서 바뀐 원문")
        with self.assertRaisesRegex(SyncError, "외부"):
            self.apply(info, result)

    def test_complete_requires_exact_read_manifest(self):
        info, _, result = self.review()
        result["reviewed_documents"].pop()
        with self.assertRaises(SyncError):
            self.apply(info, result)

    def test_duplicate_issue_keys_rejected(self):
        info, _, result = self.review()
        result["findings"].append(copy.deepcopy(result["findings"][0]))
        with self.assertRaises(SyncError):
            self.apply(info, result)

    def test_review_can_only_be_applied_once(self):
        info, _, result = self.review()
        self.apply(info, result)
        with self.assertRaises(SyncError):
            self.apply(info, result)

    def test_status_marks_previous_report_stale(self):
        self.open_issue()
        self.assertTrue(self.project.status()["review_is_current"])
        self.add("auth", self.auth + "변경된 내용입니다.\n")
        self.assertFalse(self.project.status()["review_is_current"])

    def test_diff_uses_last_reviewed_version_across_multiple_updates(self):
        self.open_issue()
        self.add("auth", self.auth + "중간 내용 추가\n")
        self.add("auth", self.auth + "최종 내용 추가\n")
        _, bundle, _ = self.review()
        auth = next(d for d in bundle["documents"] if d["id"] == "auth")
        ai = next(d for d in bundle["documents"] if d["id"] == "ai")
        self.assertEqual(auth["previous_review"], 1)
        self.assertIn("auth@v1", auth["diff"])
        self.assertIn("auth@v3", auth["diff"])
        self.assertEqual(ai["diff"], "")

    def test_invalid_id_cannot_escape_project(self):
        with self.assertRaises(SyncError):
            self.project.add("../escape", self.root / "auth.md", "제목", "역할")

    def test_init_never_overwrites_existing_project(self):
        before = self.state()
        with self.assertRaises(SyncError):
            self.project.init("다른 이름")
        self.assertEqual(before, self.state())

    def test_metadata_mismatch_requires_explicit_document_identity(self):
        with self.assertRaises(SyncError):
            self.project.add("auth", self.root / "auth.md", "다른 문서", "다른 역할")


if __name__ == "__main__":
    unittest.main()
