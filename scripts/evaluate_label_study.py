"""Summarize paired, independently recorded label-review decisions; no OCR or models run."""
import argparse
import csv
import json
import re
from collections import Counter
from decimal import Decimal, InvalidOperation
from pathlib import Path

ARM = ("no_review", "verified_review")
SPLIT = ("pilot", "holdout")
CONDITION = ("clear", "crop")
OUTCOME = ("forwarded", "withheld", "error")
CASE = ("case_id", "product_group", "pack_id", "split", "condition", "layout",
        "nutrition_photo", "ingredients_photo", "supplied_input_ids", "crop_region",
        "basis", "eligible", "gold_reason", "gold_record_id", "rights_note")
OBS = ("case_id", "arm", "input_sha256", "outcome", "evidence_match",
       "expected_portion_g", "observed_portion_g", "corrections", "seconds")


def read_rows(path, fields):
    with path.open(newline="", encoding="utf-8-sig") as file:
        reader = csv.DictReader(file)
        if reader.fieldnames != list(fields):
            raise ValueError(f"{path.name}: expected these columns in order: {', '.join(fields)}")
        rows = []
        for row in reader:
            if None in row or None in row.values():
                raise ValueError(f"{path.name}:{reader.line_num}: wrong number of columns")
            rows.append({key: value.strip() for key, value in row.items()})
        return rows


def nonnegative(raw):
    if not raw:
        return None
    try:
        n = Decimal(raw)
    except InvalidOperation as err:
        raise ValueError("invalid numeric value") from err
    if not n.is_finite() or n < 0 or n > Decimal("1000000"):
        raise ValueError("number outside allowed range")
    return n


def ratio(numerator, denominator):
    return {"n": numerator, "of": denominator,
            "rate": numerator / denominator if denominator else None}


def load_study(folder):
    cases, groups, packs = {}, {}, {}
    for row in read_rows(folder / "cases.csv", CASE):
        cid = row["case_id"]
        group = row["product_group"]
        pack = row["pack_id"]
        condition = row["condition"]
        split = row["split"]
        required = set(CASE) - {"crop_region"}
        if any(not row[k] for k in required) or cid in cases:
            raise ValueError(f"{cid}: missing required metadata or repeated case")
        if split not in SPLIT or condition not in CONDITION or row["eligible"] not in ("yes", "no"):
            raise ValueError(f"{cid}: unexpected split, condition, or eligibility")
        if bool(row["crop_region"]) != (condition == "crop"):
            raise ValueError(f"{cid}: only cropped cases must list the crop region")
        if groups.setdefault(group, split) != split:
            raise ValueError(f"{group}: product group leaks across splits")
        group_key = (group, pack)
        pack_row = packs.setdefault(pack, (group_key, set(), row["nutrition_photo"], row["ingredients_photo"]))
        if pack_row[0] != group_key or pack_row[2:] != (row["nutrition_photo"], row["ingredients_photo"]) or condition in pack_row[1]:
            raise ValueError(f"{cid}: mismatched physical pack/photo pair or duplicate condition")
        pack_row[1].add(condition)
        cases[cid] = row
    if any(row[1] != set(CONDITION) for row in packs.values()):
        raise ValueError("every physical pack needs one clear and one cropped case")

    results = {}
    for row in read_rows(folder / "observations.csv", OBS):
        cid, arm = row["case_id"], row["arm"]
        if cid not in cases or arm not in ARM or (cid, arm) in results:
            raise ValueError(f"{cid}: unknown case/arm or duplicate decision")
        if row["outcome"] not in OUTCOME or not re.fullmatch("[0-9a-f]{64}", row["input_sha256"]):
            raise ValueError(f"{cid}: invalid outcome or missing frozen-input SHA-256")
        if row["evidence_match"] not in ("", "yes", "no"):
            raise ValueError(f"{cid}: invalid evidence flag")
        expected, observed, corrections, duration = (
            nonnegative(row[k]) for k in ("expected_portion_g","observed_portion_g","corrections","seconds"))
        if observed is not None and expected is None:
            raise ValueError(f"{cid}: observed portion without an independent expected amount")
        if corrections is not None and corrections != corrections.to_integral_value():
            raise ValueError(f"{cid}: corrections must be an integer")
        if row["outcome"] != "forwarded" and (observed is not None or row["evidence_match"]):
            raise ValueError(f"{cid}: an unforwarded result cannot claim emitted evidence")
        results[cid, arm] = (row, expected, observed, corrections, duration)
    for cid in cases:
        left, right = (results.get((cid, arm)) for arm in ARM)
        if left is None or right is None:
            raise ValueError(f"{cid}: both arms must be recorded, using error where applicable")
        if left[0]["input_sha256"] != right[0]["input_sha256"] or left[1] != right[1]:
            raise ValueError(f"{cid}: arms must share the same frozen input and independent reference amount")
    return cases, results


def summarize(cases, results, split, condition=None):
    selected = [cid for cid, row in cases.items() if row["split"] == split and
                (condition is None or row["condition"] == condition)]
    eligible = [cid for cid in selected if cases[cid]["eligible"] == "yes"]
    ineligible = [cid for cid in selected if cases[cid]["eligible"] == "no"]
    report = {"case_count": len(selected), "product_groups": len({cases[c]["product_group"] for c in selected})}
    for arm in ARM:
        rows = [results[cid, arm] for cid in selected]
        forwarded = lambda cid: results[cid, arm][0]["outcome"] == "forwarded"
        matched = [row[0]["evidence_match"] for row in rows if row[0]["evidence_match"]]
        known = [row for row in rows if row[1] is not None]
        displayed = [row for row in known if row[2] is not None]
        corrections = [row[3] for row in rows if row[3] is not None]
        durations = [row[4] for row in rows if row[4] is not None]
        report[arm] = {
            "eligible_forwarded": ratio(sum(map(forwarded, eligible)), len(eligible)),
            "ineligible_forwarded": ratio(sum(map(forwarded, ineligible)), len(ineligible)),
            "outcomes": {k: sum(r[0]["outcome"] == k for r in rows) for k in OUTCOME},
            "evidence_match_among_assessed": ratio(matched.count("yes"), len(matched)),
            "evidence_assessed_among_forwarded": ratio(len(matched), sum(map(forwarded, selected))),
            "portion_displayed": ratio(len(displayed), len(known)),
            "portion_correct_among_displayed": ratio(
                sum(abs(row[1] - row[2]) <= Decimal("0.01") for row in displayed), len(displayed)),
            "reported_correction_count": len(corrections),
            "mean_corrections_among_reported": float(sum(corrections) / len(corrections)) if corrections else None,
            "reported_timing_count": len(durations),
            "mean_seconds_among_reported": float(sum(durations) / len(durations)) if durations else None,
        }
    pairs = Counter((cases[cid]["eligible"], results[cid, ARM[0]][0]["outcome"], results[cid, ARM[1]][0]["outcome"]) for cid in selected)
    report["paired_outcomes"] = [{"eligible": k[0], "no_review": k[1], "verified_review": k[2], "n": n}
                                 for k, n in sorted(pairs.items())]
    return report


def analyze(folder, kind):
    cases, results = load_study(folder)
    if not cases and kind != "template":
        raise ValueError("no cases recorded; do not report empty results as a study")
    return {"input_type": kind, "is_physical_result": False if kind != "physical" else
            "operator-declared; runner cannot verify provenance",
            "notes": "Descriptive counts only. Neither OCR accuracy, grade correctness nor clinical outcomes are calculated.",
            "splits": {split: {name: summarize(cases, results, split, condition)
                               for name, condition in (("all", None), ("clear", "clear"), ("crop", "crop"))}
                       for split in SPLIT}}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--kind", choices=("template", "synthetic", "physical"), required=True)
    args = parser.parse_args()
    if args.kind == "physical" and args.folder.name in ("templates", "synthetic"):
        parser.error("do not relabel bundled templates or synthetic samples as a physical study")
    try:
        print(json.dumps(analyze(args.folder, args.kind), indent=2, allow_nan=False))
    except (OSError, ValueError, csv.Error) as err:
        parser.error(str(err))


if __name__ == "__main__":
    main()
