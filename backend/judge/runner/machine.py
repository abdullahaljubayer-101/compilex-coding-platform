"""Closes everything that a program of a visitor must not reach. Runs as root."""

import ctypes
import os
import random
import resource
import subprocess

WORK = "/work"
BUILD = f"{WORK}/build"
HOME = f"{WORK}/home"

# Other users than root, one for the compiler and one for the program, so the program cannot change what was compiled.
# They are random because containers on the same computer share the count of processes for each user.
BUILD_USER = random.randrange(20_000, 40_000)
PROGRAM_USER = BUILD_USER + 20_000

_PR_SET_NO_NEW_PRIVS = 38
_PR_SET_CHILD_SUBREAPER = 36
_libc = ctypes.CDLL(None, use_errno=True)


def prctl(option: int) -> None:
    if _libc.prctl(option, 1, 0, 0, 0) != 0:
        raise OSError(ctypes.get_errno(), "prctl")


def lock_down() -> None:
    """Every step must work. Otherwise the runner stops here, and nothing of a visitor runs."""
    if os.getuid() != 0:
        raise SystemExit("The runner needs root to give its rights away")
    # A new and empty network, so not even other programs in this machine can be called.
    os.unshare(os.CLONE_NEWNET)
    # Processes that a program leaves behind come to the runner, which ends them and counts their time.
    prctl(_PR_SET_CHILD_SUBREAPER)

    if not os.path.ismount(WORK):
        os.makedirs(WORK, exist_ok=True)
        options = "size=64m,nr_inodes=4096,mode=755"
        subprocess.run(["mount", "-t", "tmpfs", "-o", options, "tmpfs", WORK], check=True, stdout=2)
    for folder in ["/tmp", "/var/tmp", "/dev/shm", "/run/lock", "/dev/mqueue"]:
        if os.path.isdir(folder):
            os.chmod(folder, 0o755)
    os.mkdir(BUILD)
    os.chown(BUILD, BUILD_USER, BUILD_USER)


def forbid_new_rights() -> None:
    """After this, starting a file like `sudo` gives no more rights."""
    prctl(_PR_SET_NO_NEW_PRIVS)


def total_cpu_ms() -> int:
    parts = [resource.getrusage(who) for who in (resource.RUSAGE_SELF, resource.RUSAGE_CHILDREN)]
    return round(sum(part.ru_utime + part.ru_stime for part in parts) * 1000)
