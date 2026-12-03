import collections
import re
import sqlite3
import urllib.request

db_path = r"C:\Users\23232\AppData\Roaming\lingmaocloud\lingmaocloud\database.sqlite"
con = sqlite3.connect(f"file:{db_path}?mode=ro", uri=True)
url = con.execute("select url from profiles order by id limit 1").fetchone()[0]
con.close()

if "flag=" not in url:
    url += ("&" if "?" in url else "?") + "flag=clash"

request = urllib.request.Request(
    url,
    headers={"User-Agent": "clash.meta/1.19.0", "Accept": "*/*"},
)

with urllib.request.urlopen(request, timeout=30) as response:
    text = response.read().decode("utf-8", errors="replace")
    print("HTTP:", response.status)
    print("SUBSCRIPTION-USERINFO:", response.headers.get("subscription-userinfo"))
    print("PROFILE-UPDATE-INTERVAL:", response.headers.get("profile-update-interval"))

lines = text.splitlines()
section = None
proxy_types = collections.Counter()
proxy_names = []
group_names = []
rule_count = 0

for line in lines:
    if re.match(r"^[A-Za-z0-9_-]+:\s*$", line):
        section = line.split(":", 1)[0]
        continue
    if section == "proxies":
        if re.match(r"^\s*-\s+", line):
            proxy_names.append(line)
        match = re.match(r"^\s+type:\s*([A-Za-z0-9_-]+)", line)
        if match:
            proxy_types[match.group(1).lower()] += 1
    elif section == "proxy-groups":
        if re.match(r"^\s*-\s+", line):
            group_names.append(line)
    elif section == "rules":
        if re.match(r"^\s*-\s+", line):
            rule_count += 1

print("FIRST-LINE:", lines[0] if lines else "")
print("PROXY-COUNT:", len(proxy_names))
print("PROXY-TYPES:", dict(sorted(proxy_types.items())))
print("GROUP-COUNT:", len(group_names))
print("RULE-COUNT:", rule_count)
print("HAS-CLASH-KEYS:", all(k in text for k in ("proxies:", "proxy-groups:", "rules:")))
