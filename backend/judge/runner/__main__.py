"""Runs one program of a visitor inside a machine that is thrown away afterwards.

It talks to the API in lines of JSON, through its own standard input and output:

  1. runner: {"event": "ready", "version": ...}
  2. API:    {"kind", "language" or "name", "code", "limits"}
  3. runner: {"event": "compiled", "message": null or what the compiler says, "cpuMs"}
  4. API:    {"inputs": [...]}          only now, so a compiler never runs beside the tests
  5. runner: {"event": "done", "results": [...], "cpuMs": ...}

It does not know the expected answers, and it never gets them. The API compares.
"""

import json
import sys

from languages import prepare
from machine import lock_down, total_cpu_ms
from programs import Limits, run_program

# Raise it together with `runnerVersion` in the API when the messages change.
VERSION = 1


def main() -> None:
    lock_down()
    send({"event": "ready", "version": VERSION})

    job = json.loads(sys.stdin.readline())
    limits = Limits(**job["limits"])
    prepared = prepare(job, limits)
    send({"event": "compiled", "message": prepared.problem, "cpuMs": total_cpu_ms()})
    if prepared.problem is not None:
        return

    tests = json.loads(sys.stdin.readline())
    results = []
    cpu_left = limits.total_cpu_ms
    for text in tests["inputs"]:
        result = run_program(prepared.command, prepared.give(text), limits.within(cpu_left), prepared.stack_mb)
        results.append(result)
        cpu_left -= result["cpuMs"]
        # A program that crashed or did not stop has failed. More tests would only cost time.
        if result["outcome"] != "finished" or cpu_left <= 0:
            break
    send({"event": "done", "results": results, "cpuMs": total_cpu_ms()})


def send(message: dict) -> None:
    sys.stdout.write(json.dumps(message) + "\n")
    sys.stdout.flush()


main()
