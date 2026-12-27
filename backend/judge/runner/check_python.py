"""Finds mistakes in the grammar of a Python file without running it."""

import sys
import traceback

name = sys.argv[1]
try:
    with open(name, encoding="utf-8") as file:
        compile(file.read(), name, "exec")
except (SyntaxError, ValueError) as error:
    sys.exit("".join(traceback.format_exception_only(error)))
