import json
import sqlite3

path = r"C:\Users\23232\AppData\Roaming\lingmaocloud\lingmaocloud\database.sqlite"
con = sqlite3.connect(f"file:{path}?mode=ro", uri=True)
con.row_factory = sqlite3.Row

for row in con.execute(
    "select id, label, url, subscription_info, last_update_date, "
    "auto_update, auto_update_duration_millis, overwrite_type "
    "from profiles order by id"
):
    item = dict(row)
    info = item.get("subscription_info")
    if info:
        try:
            item["subscription_info"] = json.loads(info)
        except Exception:
            item["subscription_info"] = info
    print(json.dumps(item, ensure_ascii=False, indent=2))

con.close()
