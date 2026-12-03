import sqlite3
import sys

path = r"C:\Users\23232\AppData\Roaming\lingmaocloud\lingmaocloud\database.sqlite"
con = sqlite3.connect(f"file:{path}?mode=ro", uri=True)
cur = con.cursor()

tables = [
    row[0]
    for row in cur.execute(
        "select name from sqlite_master where type='table' order by name"
    )
]
print("TABLES:", ", ".join(tables))

for table in tables:
    quoted = '"' + table.replace('"', '""') + '"'
    columns = list(cur.execute(f"pragma table_info({quoted})"))
    count = cur.execute(f"select count(*) from {quoted}").fetchone()[0]
    print(f"\nTABLE {table} ({count} rows)")
    for column in columns:
        print(f"  {column[1]} {column[2]}")

con.close()
