"""Starts one program with few rights and strict limits, watches it and cleans up after it."""

import dataclasses
import os
import resource
import selectors
import shutil
import signal
import time

from machine import BUILD, BUILD_USER, HOME, PROGRAM_USER, forbid_new_rights

ENVIRONMENT = {"PATH": "/usr/bin:/bin", "LANG": "C.UTF-8", "HOME": HOME, "TMPDIR": HOME}
MB = 1024 * 1024
PAGE = os.sysconf("SC_PAGE_SIZE")
TICK_MS = 1000 / os.sysconf("SC_CLK_TCK")
# How often the runner looks at time and memory. Shorter would cost more than it helps.
LOOK_EVERY = 0.02
OUT_OF_MEMORY = ["heap out of memory", "java.lang.OutOfMemoryError", "MemoryError", "std::bad_alloc"]


@dataclasses.dataclass(frozen=True)
class Limits:
    cpu_ms: int
    total_cpu_ms: int
    memory_mb: int
    output_bytes: int
    file_mb: int
    processes: int
    compile_cpu_ms: int
    compile_memory_mb: int

    def within(self, cpu_left: int) -> "Limits":
        return dataclasses.replace(self, cpu_ms=min(self.cpu_ms, cpu_left))

    def for_compiler(self) -> "Limits":
        return dataclasses.replace(self, cpu_ms=self.compile_cpu_ms, memory_mb=self.compile_memory_mb)


def run_compiler(command: list[str], limits: Limits) -> dict:
    return _run(command, b"", limits.for_compiler(), BUILD_USER, BUILD, {**ENVIRONMENT, "TMPDIR": BUILD})


def run_program(command: list[str], text: bytes, limits: Limits, stack_mb: int) -> dict:
    """Each run starts with an empty folder, and nothing of it is left for the next one."""
    os.mkdir(HOME, 0o700)
    os.chown(HOME, PROGRAM_USER, PROGRAM_USER)
    try:
        return _run(command, text, limits, PROGRAM_USER, HOME, ENVIRONMENT, stack_mb)
    finally:
        shutil.rmtree(HOME)


def _run(
    command: list[str], text: bytes, limits: Limits, user: int, folder: str, environment: dict, stack_mb: int = 8
) -> dict:
    # The input is a file in memory, so a program that never reads it cannot make the runner wait.
    source = os.memfd_create("input")
    os.write(source, text)
    os.lseek(source, 0, os.SEEK_SET)
    outputs = [os.pipe(), os.pipe()]

    used_before = _finished_cpu_ms()
    pid = os.fork()
    if pid == 0:
        try:
            files = [source, outputs[0][1], outputs[1][1]]
            _become_program(command, limits, user, folder, environment, files, stack_mb)
        finally:
            os._exit(127)

    os.close(source)
    for _, write_end in outputs:
        os.close(write_end)
    watcher = _Watcher(pid, user, limits, [read_end for read_end, _ in outputs], used_before)
    try:
        status = watcher.wait()
    finally:
        _end_all(user)
        for read_end, _ in outputs:
            os.close(read_end)

    code = os.waitstatus_to_exitcode(status)
    return {
        "outcome": watcher.stopped_for or ("finished" if code == 0 else watcher.why_crashed()),
        "output": watcher.text(0),
        "errors": watcher.text(1)[:8_000],
        "exitCode": code if code >= 0 else None,
        "signal": signal.Signals(-code).name if code < 0 and -code in signal.valid_signals() else None,
        "cpuMs": round(_finished_cpu_ms() - used_before),
        # Some programs end before there is much to see. An invented small number would be worse than none.
        "memoryMb": round(watcher.most_memory / MB) if watcher.looks > 2 else None,
    }


def _become_program(command, limits, user, folder, environment, files, stack_mb) -> None:
    """Runs in the new process, up to the moment in which it turns into the program."""
    os.setsid()
    # Shared memory and message queues of its own, which disappear with it.
    os.unshare(os.CLONE_NEWIPC)
    with open("/proc/self/oom_score_adj", "w") as file:
        file.write("1000")

    seconds = limits.cpu_ms // 1000 + 2
    # Twice the allowed memory, because the runner counts what is really used and gives a better message.
    # This one only stops a program that is faster than the runner.
    data = 2 * limits.memory_mb * MB
    for what, most in [
        (resource.RLIMIT_CPU, seconds),
        (resource.RLIMIT_DATA, data),
        (resource.RLIMIT_FSIZE, limits.file_mb * MB),
        (resource.RLIMIT_NPROC, limits.processes),
        (resource.RLIMIT_NOFILE, 256),
        (resource.RLIMIT_STACK, stack_mb * MB),
        (resource.RLIMIT_CORE, 0),
        (resource.RLIMIT_MSGQUEUE, 0),
        (resource.RLIMIT_MEMLOCK, 0),
    ]:
        resource.setrlimit(what, (most, most))

    os.chdir(folder)
    for number, file in enumerate(files):
        os.dup2(file, number)
    os.closerange(3, 256)
    os.setgroups([])
    os.setgid(user)
    os.setuid(user)
    os.umask(0o022)
    forbid_new_rights()
    # Python ignores these two, and a new program would inherit that.
    signal.signal(signal.SIGPIPE, signal.SIG_DFL)
    signal.signal(signal.SIGXFSZ, signal.SIG_DFL)
    os.execve(command[0], command, environment)


class _Watcher:
    """Reads what a program prints and stops it when it goes over a limit."""

    def __init__(self, pid: int, user: int, limits: Limits, outputs: list[int], used_before: float):
        self.pid, self.user, self.limits, self.used_before = pid, user, limits, used_before
        self.printed = [bytearray() for _ in outputs]
        self.stopped_for: str | None = None
        self.most_memory = 0
        self.looks = 0
        self.selector = selectors.DefaultSelector()
        for index, output in enumerate(outputs):
            os.set_blocking(output, False)
            self.selector.register(output, selectors.EVENT_READ, index)

    def wait(self) -> int:
        # Somebody who sleeps uses no processor time, so the clock on the wall counts too.
        end = time.monotonic() + self.limits.cpu_ms * 2 / 1000 + 1
        next_look = 0.0
        while True:
            self._read(LOOK_EVERY)
            pid, status = os.waitpid(self.pid, os.WNOHANG)
            if pid:
                self._read(0)
                return status
            now = time.monotonic()
            if now >= next_look:
                next_look = now + LOOK_EVERY
                self._look()
            if now > end:
                self.stopped_for = self.stopped_for or "time_limit"
            if self.stopped_for:
                _end_all(self.user, keep=self.pid)
                return os.waitpid(self.pid, 0)[1]

    def _read(self, seconds: float) -> None:
        if not self.selector.get_map():
            time.sleep(seconds / 4)
            return
        for key, _ in self.selector.select(seconds):
            printed = self.printed[key.data]
            chunk = os.read(key.fd, 65_536)
            if not chunk:
                self.selector.unregister(key.fd)
            printed += chunk
            if len(printed) > self.limits.output_bytes:
                self.stopped_for = self.stopped_for or "output_limit"
                del printed[self.limits.output_bytes :]

    def _look(self) -> None:
        memory, cpu_ms = _usage(self.user)
        self.looks += 1
        self.most_memory = max(self.most_memory, memory)
        if memory > self.limits.memory_mb * MB:
            self.stopped_for = self.stopped_for or "memory_limit"
        if cpu_ms + _finished_cpu_ms() - self.used_before > self.limits.cpu_ms:
            self.stopped_for = self.stopped_for or "time_limit"

    def why_crashed(self) -> str:
        """Some languages have a limit of their own and stop before the runner sees too much memory."""
        last_words = self.text(1) + self.text(0)[-200:]
        return "memory_limit" if any(words in last_words for words in OUT_OF_MEMORY) else "crashed"

    def text(self, index: int) -> str:
        return self.printed[index].decode("utf-8", errors="replace")


def _finished_cpu_ms() -> float:
    usage = resource.getrusage(resource.RUSAGE_CHILDREN)
    return (usage.ru_utime + usage.ru_stime) * 1000


def _usage(user: int) -> tuple[int, float]:
    """Memory and processor time of all processes of a user that are running now."""
    memory, ticks = 0, 0
    for pid in _processes_of(user):
        try:
            with open(f"/proc/{pid}/statm") as file:
                _, resident, from_files, *_ = map(int, file.read().split())
            with open(f"/proc/{pid}/stat") as file:
                fields = file.read().rpartition(")")[2].split()
        except OSError:
            continue  # It has just ended.
        memory += (resident - from_files) * PAGE
        # Without the first two fields: user and system time, then the same of its finished children.
        ticks += sum(map(int, fields[11:15]))
    return memory, ticks * TICK_MS


def _processes_of(user: int) -> list[int]:
    found = []
    for name in os.listdir("/proc"):
        if name.isdigit():
            try:
                if os.stat(f"/proc/{name}").st_uid == user:
                    found.append(int(name))
            except OSError:
                pass
    return found


def _end_all(user: int, keep: int | None = None) -> None:
    """Ends every process of a user at once. Only that user may ask for it, so a short helper becomes that user.

    `keep` is a process that the caller still wants to ask about.
    """
    for _ in range(100):
        helper = os.fork()
        if helper == 0:
            try:
                os.setuid(user)
                os.kill(-1, signal.SIGKILL)
            finally:
                os._exit(0)
        os.waitpid(helper, 0)
        if all([_is_gone(pid) for pid in _processes_of(user) if pid != keep]):
            return
        time.sleep(0.005)
    raise SystemExit("A program could not be stopped")


def _is_gone(pid: int) -> bool:
    """An ended process stays in the list until its parent asks for it. Without a parent, that is the runner."""
    try:
        return os.waitpid(pid, os.WNOHANG)[0] == pid
    except ChildProcessError:
        return False
