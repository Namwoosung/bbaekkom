"""
DB에서 프로필/대화 데이터를 읽어 cases/basic_cases.json 으로 저장한다.
eval runner 실행 전에 한 번 실행하면 된다.

Usage:
    python -m evals.report_service.generate_sample
"""
import json
import sys
from pathlib import Path
from typing import Any, Dict, List

import pymysql
import pymysql.cursors

AI_ROOT = Path(__file__).resolve().parents[2]
if str(AI_ROOT) not in sys.path:
    sys.path.insert(0, str(AI_ROOT))

from evals.core.config import db_settings


CASES_PATH = Path(__file__).resolve().parent / "cases" / "basic_cases.json"

_SQL = """
SELECT
    p.profile_id,
    p.name,
    p.birth_date,
    p.gender,
    p.development_level,
    cs.chat_session_id,
    cs.started_at AS start_at,
    cs.ended_at   AS end_at,
    c.character_id,
    per.personality_name,
    hp.prompt     AS hidden_prompt,
    cm.chat_message_id,
    cm.sender_type,
    cm.content
FROM profiles p
JOIN characters c         ON c.profile_id        = p.profile_id
JOIN face_styles fs        ON fs.face_style_id   = c.face_style_id
JOIN personalities per    ON per.personality_id  = fs.personality_id
JOIN chat_sessions cs     ON cs.character_id     = c.character_id
JOIN chat_messages cm     ON cm.chat_session_id  = cs.chat_session_id
LEFT JOIN (
    SELECT character_id, MIN(hidden_prompt_id) AS first_id
    FROM hidden_prompts
    GROUP BY character_id
) hp_min ON hp_min.character_id = c.character_id
LEFT JOIN hidden_prompts hp ON hp.hidden_prompt_id = hp_min.first_id
ORDER BY p.profile_id, cs.chat_session_id, cm.chat_message_id
"""


def _connect_db() -> pymysql.Connection:
    return pymysql.connect(
        host=db_settings.mysql_host,
        port=db_settings.mysql_port,
        user=db_settings.mysql_username,
        password=db_settings.mysql_root_password,
        database=db_settings.mysql_database,
        charset="utf8mb4",
        cursorclass=pymysql.cursors.DictCursor,
    )


def load_cases_from_db() -> List[Dict[str, Any]]:
    conn = _connect_db()
    try:
        with conn.cursor() as cur:
            cur.execute(_SQL)
            rows = cur.fetchall()
    finally:
        conn.close()

    profiles: Dict[int, Dict[str, Any]] = {}
    sessions: Dict[int, Dict[str, Any]] = {}

    for row in rows:
        pid = row["profile_id"]
        sid = row["chat_session_id"]

        if pid not in profiles:
            profiles[pid] = {
                "profile_id": pid,
                "name": row["name"],
                "birth_date": row["birth_date"].isoformat() if hasattr(row["birth_date"], "isoformat") else row["birth_date"],
                "gender": row["gender"],
                "development_level": row["development_level"],
                "chat_history": [],
                "_session_ids": [],
            }

        if sid not in sessions:
            sessions[sid] = {
                "character_info": {
                    "character_id": row["character_id"],
                    "personality_name": row["personality_name"] or "",
                    "hidden_prompt": row["hidden_prompt"] or "",
                },
                "chat_session_id": sid,
                "start_at": row["start_at"].isoformat() if row["start_at"] else None,
                "end_at": row["end_at"].isoformat() if row["end_at"] else None,
                "messages": [],
            }
            profiles[pid]["_session_ids"].append(sid)

        sessions[sid]["messages"].append({
            "chat_message_id": row["chat_message_id"],
            "sender_type": row["sender_type"],
            "content": row["content"],
        })

    for profile in profiles.values():
        profile["chat_history"] = [sessions[sid] for sid in profile.pop("_session_ids")]

    return [{"request": profile} for profile in profiles.values()]


def main() -> None:
    CASES_PATH.parent.mkdir(parents=True, exist_ok=True)
    cases = load_cases_from_db()
    with CASES_PATH.open("w", encoding="utf-8") as f:
        json.dump(cases, f, ensure_ascii=False, indent=2, default=str)
    print(f"Saved {len(cases)} cases → {CASES_PATH}")


if __name__ == "__main__":
    main()
