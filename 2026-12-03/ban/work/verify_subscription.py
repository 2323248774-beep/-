import re
import sqlite3
import urllib.request

db_path = r"C:\Users\23232\AppData\Roaming\lingmaocloud\lingmaocloud\database.sqlite"
con = sqlite3.connect(f"file:{db_path}?mode=ro", uri=True)
url = con.execute("select url from profiles order by id limit 1").fetchone()[0]
con.close()

request = urllib.request.Request(
    url,
    headers={
        "User-Agent": "clash.meta/1.19.0",
        "Accept": "*/*",
    },
)

with urllib.request.urlopen(request, timeout=30) as response:
    body = response.read()
    text = body.decode("utf-8", errors="replace")
    print("HTTP:", response.status)
    print("CONTENT-TYPE:", response.headers.get("Content-Type"))
    print("SUBSCRIPTION-USERINFO:", response.headers.get("subscription-userinfo"))
    print("PROFILE-UPDATE-INTERVAL:", response.headers.get("profile-update-interval"))
    print("BYTES:", len(body))
    print("FIRST-LINE:", text.splitlines()[0] if text.splitlines() else "")
    print("PROXY-COUNT:", len(re.findall(r"(?m)^\\s*-\\s*\\{?name:", text)))
    print("HAS-PROXIES:", bool(re.search(r"(?m)^proxies:", text)))
    print("HAS-PROXY-GROUPS:", bool(re.search(r"(?m)^proxy-groups:", text)))
    print("HAS-RULES:", bool(re.search(r"(?m)^rules:", text)))
    print("LOOKS-BASE64:", bool(re.fullmatch(r"[A-Za-z0-9+/=\\s]+", text[:2000])))
