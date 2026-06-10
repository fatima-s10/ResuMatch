# modules/exporter.py
# CSV export functionality for recruiter mode results

import pandas as pd
import io
from datetime import datetime


def build_recruiter_dataframe(results: list) -> pd.DataFrame:
    """
    Build a pandas DataFrame from recruiter mode results.
    results: list of dicts with keys:
      - name, score_pct, label, matched_skills, missing_skills
    """
    rows = []
    for rank, r in enumerate(results, start=1):
        matched_all = []
        for skills in r.get("matched", {}).values():
            matched_all.extend(skills)

        missing_all = []
        for skills in r.get("missing", {}).values():
            missing_all.extend(skills)

        rows.append({
            "Rank": rank,
            "Candidate Name": r["name"],
            "Match Score (%)": r["score_pct"],
            "Match Label": r["label"],
            "Matched Skills": ", ".join(matched_all) if matched_all else "—",
            "Missing Skills": ", ".join(missing_all) if missing_all else "—",
            "Matched Count": len(matched_all),
            "Missing Count": len(missing_all),
        })

    df = pd.DataFrame(rows)
    return df


def dataframe_to_csv_bytes(df: pd.DataFrame) -> bytes:
    """Convert DataFrame to CSV bytes for Streamlit download."""
    buffer = io.BytesIO()
    df.to_csv(buffer, index=False, encoding="utf-8")
    return buffer.getvalue()


def get_export_filename() -> str:
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    return f"ResuMatch_Report_{timestamp}.csv"
