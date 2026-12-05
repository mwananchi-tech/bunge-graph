#!/usr/bin/env bash
# Export the tables the graph needs from the Bunge Hub database into build/csv.
# Read-only: every statement runs in a session forced to READ ONLY.
#
#   DATABASE_URL=postgres://... scripts/export.sh
set -euo pipefail
: "${DATABASE_URL:?set DATABASE_URL to the Bunge Hub Postgres connection string}"

OUT="${1:-build/csv}"
mkdir -p "$OUT"

copy() { # name, query
  echo "export $1"
  psql "$DATABASE_URL" -X -q -v ON_ERROR_STOP=1 \
    -c "SET SESSION CHARACTERISTICS AS TRANSACTION READ ONLY" \
    -c "\\copy ($2) TO '$OUT/$1.csv' CSV HEADER"
}

copy members        "SELECT id,name,slug,house,party,constituency,county,status,role,url,committees,positions,speeches_total,bills_total,photo_url,standing_end,standing_ended_on FROM members"
copy speakers       "SELECT id,member_id FROM speakers WHERE member_id IS NOT NULL"
copy sittings       "SELECT id,date,url,house FROM sittings"
copy topics         "SELECT id,sitting_id,section_type,title,summary FROM topics WHERE active"
copy topic_speakers "SELECT topic_id,speaker_id,speech_count,summary FROM topic_speakers WHERE active"
copy bills          "SELECT id,name,bill_number,year,stage,stage_kind,sponsor_id,sponsor,summary FROM bills"
copy bill_mentions  "SELECT id,bill_id,sitting_id,date,stage FROM bill_mentions WHERE active"
copy bms            "SELECT bill_mention_id,speaker_id,speech_count,summary FROM bill_mention_speakers WHERE active"
