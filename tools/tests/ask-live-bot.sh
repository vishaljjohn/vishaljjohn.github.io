W=https://vishal-chat.vishaljjohn.workers.dev; O='Origin: https://www.vishaljohn.com'
ask(){ curl -s -H "$O" -H 'Content-Type: application/json' -X POST $W -d "$(python3 -c 'import json,sys;print(json.dumps({"message":sys.argv[1],"history":[]}))' "$1")" | python3 -c 'import sys,json;print(json.load(sys.stdin).get("reply"))'; }
while IFS= read -r q; do [ -z "$q" ] && continue; echo "Q: $q"; echo "A: $(ask "$q")"; echo; done
