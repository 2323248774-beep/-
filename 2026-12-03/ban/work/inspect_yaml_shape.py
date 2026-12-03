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

for index, line in enumerate(lines[:160], start=1):
    if re.search(
        r"^(proxies|proxy-groups|rules|mixed-port|port|socks-port|"
        r"allow-lan|mode|log-level|external-controller):",
        line,
    ):
        print(f"{index}: {line}")
    elif re.match(r"^\s*-\s+(name|type|server|port|password|uuid|cipher):", line):
        key = line.split(":", 1)[0].strip()
        print(f"{index}: {key}: <redacted>")
