import csv
import shutil
import tempfile
import unittest
from pathlib import Path
from evaluate_label_study import analyze

ROOT = Path(__file__).resolve().parent.parent / "evaluation/label-study"

class StudyTests(unittest.TestCase):
    def setUp(self):
        self.work = tempfile.TemporaryDirectory()
        self.addCleanup(self.work.cleanup)
        self.folder = Path(self.work.name)
        for f in (ROOT / "synthetic").glob("*.csv"):
            shutil.copyfile(f, self.folder / f.name)

    def edit(self, name, index, key, value):
        file = self.folder / name
        with file.open(newline="") as stream:
            rows = list(csv.DictReader(stream))
        rows[index][key] = value
        with file.open("w", newline="") as stream:
            wr = csv.DictWriter(stream, rows[0].keys())
            wr.writeheader()
            wr.writerows(rows)

    def test_expected_sample_and_denominators(self):
        s = analyze(self.folder, "synthetic")
        self.assertFalse(s["is_physical_result"])
        h = s["splits"]["holdout"]["all"]
        self.assertEqual(h["no_review"]["ineligible_forwarded"], {"n": 1, "of": 1, "rate": 1.0})
        self.assertEqual(h["verified_review"]["ineligible_forwarded"], {"n": 0, "of": 1, "rate": 0.0})
        self.assertEqual(h["verified_review"]["portion_correct_among_displayed"]["n"], 1)
        self.assertIsNone(h["verified_review"]["mean_seconds_among_reported"])
        self.assertIsNone(s["splits"]["pilot"]["all"]["verified_review"]["eligible_forwarded"]["rate"])

    def test_frozen_input_mismatch(self):
        self.edit("observations.csv", 1, "input_sha256", "c" * 64)
        with self.assertRaisesRegex(ValueError, "same frozen input"):
            analyze(self.folder, "synthetic")

    def test_product_group_leakage(self):
        self.edit("cases.csv", 0, "split", "pilot")
        with self.assertRaisesRegex(ValueError, "leaks across splits"):
            analyze(self.folder, "synthetic")

    def test_missing_pair_and_missing_outcome(self):
        self.edit("cases.csv", 1, "condition", "clear")
        with self.assertRaises(ValueError):
            analyze(self.folder, "synthetic")
        self.setUp()
        p = self.folder / "observations.csv"
        p.write_text("\n".join(p.read_text().splitlines()[:-1]) + "\n")
        with self.assertRaisesRegex(ValueError, "both arms"):
            analyze(self.folder, "synthetic")

    def test_error_remains_in_denominators(self):
        for k in ("evidence_match", "observed_portion_g"):
            self.edit("observations.csv", 1, k, "")
        self.edit("observations.csv", 1, "outcome", "error")
        h = analyze(self.folder, "synthetic")["splits"]["holdout"]["all"]["verified_review"]
        self.assertEqual(h["eligible_forwarded"], {"n": 0, "of": 1, "rate": 0.0})
        self.assertEqual(h["outcomes"]["error"], 1)
        self.assertEqual(h["portion_displayed"]["of"], 1)

    def test_empty_template_is_not_a_study(self):
        self.assertEqual(analyze(ROOT / "templates", "template")["splits"]["holdout"]["all"]["case_count"], 0)
        with self.assertRaisesRegex(ValueError, "no cases recorded"):
            analyze(ROOT / "templates", "physical")

if __name__ == "__main__":
    unittest.main()
