"""How a program in each language is checked, compiled and started."""

import dataclasses
import json
import os
from typing import Callable

from machine import BUILD
from programs import Limits, run_compiler

HERE = os.path.dirname(os.path.abspath(__file__))
CPP_HEADERS = "/opt/judge/include"


@dataclasses.dataclass(frozen=True)
class Prepared:
    command: list[str]
    # What is wrong with the code, or None when it can run.
    problem: str | None = None
    # Turns the input of a test into what the program reads.
    give: Callable[[str], bytes] = lambda text: text.encode()
    # C and C++ keep deep recursion on this stack. Others make threads, and each thread would get one of this size.
    stack_mb: int = 8


def prepare(job: dict, limits: Limits) -> Prepared:
    if job["kind"] == "sql":
        return _query(job["code"])
    if job["kind"] == "function":
        return _function(job["code"], job["name"], limits)
    return _program(job["language"], job["code"], limits)


def _program(language: str, code: str, limits: Limits) -> Prepared:
    file, compiler, command = _languages(limits)[language]
    _write(file, code)
    return Prepared(command, _compile(compiler, limits), stack_mb=64 if language in ("c", "cpp") else 8)


def _languages(limits: Limits) -> dict[str, tuple[str, list[str], list[str]]]:
    node = ["/usr/bin/node", f"--max-old-space-size={limits.memory_mb}"]
    # Without the last one, Java mixes notes about itself into what the program prints.
    java = ["-XX:+UseSerialGC", "-XX:TieredStopAtLevel=1", "-XX:-UsePerfData", "-Xshare:auto", "-Xlog:disable"]
    c = ["-O2", "-fdiagnostics-color=never", "-fmax-errors=20", "-o", "main"]
    return {
        "javascript": ("main.js", ["/usr/bin/node", "--check", "main.js"], [*node, f"{BUILD}/main.js"]),
        "python": (
            "main.py",
            ["/usr/bin/python3", "-I", f"{HERE}/check_python.py", "main.py"],
            ["/usr/bin/python3", "-I", "-B", f"{BUILD}/main.py"],
        ),
        "java": (
            "Main.java",
            [
                "/usr/bin/javac",
                *[f"-J{option}" for option in ["-XX:SharedArchiveFile=/opt/judge/javac.jsa", "-Xmx256m", *java]],
                *["-proc:none", "-Xmaxerrs", "20", "-encoding", "UTF-8", "Main.java"],
            ],
            [
                "/usr/bin/java",
                *["-XX:SharedArchiveFile=/opt/judge/java.jsa", f"-Xmx{limits.memory_mb - 128}m", "-Xss16m", *java],
                *["-XX:+ExitOnOutOfMemoryError", "-Djava.io.tmpdir=/work/home", "-cp", BUILD, "Main"],
            ],
        ),
        "c": ("main.c", ["/usr/bin/gcc", "-std=gnu17", *c, "main.c", "-lm"], [f"{BUILD}/main"]),
        "cpp": (
            "main.cpp",
            ["/usr/bin/g++", "-std=gnu++20", f"-I{CPP_HEADERS}", *c, "main.cpp"],
            [f"{BUILD}/main"],
        ),
    }


def _function(code: str, name: str, limits: Limits) -> Prepared:
    """The learner writes only a function. Our program calls it with the arguments of a test and prints the result."""
    _write("solution.js", f"{code}\n;module.exports = {{ {name} }};\n")
    problem = _compile(["/usr/bin/node", "--check", "solution.js"], limits)
    program = f"{HERE}/call_function.js"
    return Prepared(["/usr/bin/node", f"--max-old-space-size={limits.memory_mb}", program, name], problem)


def _query(code: str) -> Prepared:
    """The input of a test creates the tables. The query is only text for our program, never a program itself."""
    return Prepared(
        ["/usr/bin/python3", "-I", "-B", f"{HERE}/run_query.py"],
        give=lambda setup: json.dumps({"setup": setup, "query": code}).encode(),
    )


def _write(name: str, code: str) -> None:
    with open(f"{BUILD}/{name}", "w", encoding="utf-8", newline="") as file:
        file.write(code)


def _compile(command: list[str], limits: Limits) -> str | None:
    result = run_compiler(command, limits)
    if result["outcome"] == "finished":
        return None
    if result["outcome"] == "time_limit":
        return "Compiling this code takes too long."
    if result["outcome"] == "memory_limit":
        return "Compiling this code needs too much memory."
    message = (result["errors"] + result["output"]).replace(f"{BUILD}/", "").strip()
    return message or "This code could not be compiled."
