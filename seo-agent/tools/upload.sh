#!/usr/bin/env bash
# Uploads one file from the agent's state folder to the CMS, with the agent's API key.
# Usage:
#   upload.sh videos <file.mp4> "<what the video shows>"     → Library > Videos (field: title)
#   upload.sh media  <file.jpg> "<alt text: what the photo shows>" → Library > Media (field: alt)
# Prints the new document as JSON; its "doc.id" goes into an article as "::video <id>" / "::image <id>".
set -euo pipefail
KIT="$(cd "$(dirname "$(readlink -f "$0")")/.." && pwd)"
# shellcheck disable=SC1091
source "$KIT/site.conf"
HOME_DIR="${SEO_AGENT_HOME:-$DEFAULT_HOME}"
# shellcheck disable=SC1091
source "$HOME_DIR/env"
collection="${1:?collection: videos or media}"
file="${2:?file}"
label="${3:?title or alt text}"
case "$collection" in videos) field=title ;; media) field=alt ;; *) echo "Only videos or media." >&2; exit 2 ;; esac
real="$(readlink -f "$file")"
[[ -f "$real" && "$real" == "$(readlink -f "$HOME_DIR/state")"/* ]] || { echo "File must be inside $HOME_DIR/state" >&2; exit 2; }
[ -n "${PAYLOAD_API_KEY:-}" ] || { echo "PAYLOAD_API_KEY is not set; uploads are disabled." >&2; exit 3; }
# curl sends unknown extensions as application/octet-stream, which the CMS rejects (400): name the type.
case "${real,,}" in
  *.mp4) mime=video/mp4 ;; *.webm) mime=video/webm ;; *.mov) mime=video/quicktime ;;
  *.jpg | *.jpeg) mime=image/jpeg ;; *.png) mime=image/png ;; *.webp) mime=image/webp ;; *.gif) mime=image/gif ;;
  *) echo "Unknown file type: $real" >&2; exit 2 ;;
esac
payload="$(node -e 'process.stdout.write(JSON.stringify({[process.argv[1]]: process.argv[2]}))' "$field" "$label")"
curl -sS --fail-with-body -X POST \
  -H "Authorization: ${PAYLOAD_AUTH_COLLECTION:-users} API-Key $PAYLOAD_API_KEY" \
  -F "file=@$real;type=$mime" --form-string "_payload=$payload" \
  "${PAYLOAD_URL%/}/api/$collection"
echo
