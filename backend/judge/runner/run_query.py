"""Runs one query of a learner on tables that were made for one test, and prints the rows as JSON."""

import json
import sqlite3
import sys

ALLOWED = {sqlite3.SQLITE_SELECT, sqlite3.SQLITE_READ, sqlite3.SQLITE_FUNCTION, sqlite3.SQLITE_RECURSIVE}


def only_reading(action: int, first: str | None, second: str | None, *_: object) -> int:
    if action not in ALLOWED or "load_extension" in (first, second):
        return sqlite3.SQLITE_DENY
    return sqlite3.SQLITE_OK


job = json.load(sys.stdin)
database = sqlite3.connect(":memory:")
database.executescript(job["setup"])
database.commit()
database.execute("PRAGMA query_only = ON")
database.set_authorizer(only_reading)

try:
    # `execute` refuses more than one statement.
    cursor = database.execute(job["query"])
    if cursor.description is None:
        sys.exit("Write a query that returns rows, for example one that starts with SELECT.")
    print(json.dumps([column[0] for column in cursor.description]))
    for row in cursor:
        print(json.dumps([value.hex() if isinstance(value, bytes) else value for value in row], ensure_ascii=False))
except sqlite3.DatabaseError as error:
    # The words of SQLite for everything that `only_reading` refuses.
    reason = "Only reading is allowed here." if "authoriz" in str(error) else str(error)
    sys.exit(f"SQL error: {reason}")
except sqlite3.Warning as error:
    sys.exit(f"SQL error: {error}")
