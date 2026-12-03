import re
import sqlite3
import urllib.request

db_path = r"C:\Users\23232\AppData\Roaming\lingmaocloud\lingmaocloud\database.sqlite"
con = sqlite3.connect(f"file:{db_path}?mode=ro", uri=True)
url = con.execute("select url from profiles order by id limit 1").fetchone()[0]
con.close()

request = urllib.request.Request(
    url,
    headers={"User-Agent": "clash.meta/1.19.0", "Accept": "*/*"},
)

with urllib.request.urlopen(request, timeout=30) as response:
    lines = response.read().decode("utf-8", errors="replace").splitlines()

for index, line in enumerate(lines[20:76], start=21):
    redacted = re.sub(
        r"(?i)(name|server|password|uuid|cipher|auth|path|host|sni|ws-opts):\s*.*",
        r"\1: <redacted>",
        line,
    )
    print(f"{index:03d} {redacted[:160]}")
