import { describe, expect, it } from "vitest";
import type { RunnerUnderTest } from "./code-runner.contract.ts";

/** Lines of Python that look at a place and never stop because of an error. */
const python = (...lines: string[]) => ["import os, sys, socket, subprocess, time, glob, signal", ...lines].join("\n");

const everyWritableFolder = python(
  "found = []",
  "for folder, folders, files in os.walk('/'):",
  "    if folder.startswith(('/proc', '/sys')): folders.clear(); continue",
  "    if os.access(folder, os.W_OK): found.append(folder)",
  "    for name in files:",
  "        path = os.path.join(folder, name)",
  "        if not os.path.islink(path) and os.path.isfile(path) and os.access(path, os.W_OK): found.append(path)",
  "print(sorted(found))",
);

/** Every way that is known to us to break out, to cheat or to disturb others. */
export function describeAttacks(name: string, { run, runCode }: RunnerUnderTest) {
  const runPython = async (code: string, inputs = [""], limits = {}) => (await runCode("python", code, inputs, limits)).results;

  describe(`${name} stops`, () => {
    it.concurrent("a program that sleeps for ever", async () => {
      const [result] = await runPython("import time\ntime.sleep(1000)");
      expect(result).toMatchObject({ outcome: "time_limit" });
      expect(result!.cpuMs).toBeLessThan(500);
    });

    it.concurrent("a program that ignores every polite signal", async () => {
      const [result] = await runPython(
        python("for number in range(1, 32):", "    try: signal.signal(number, signal.SIG_IGN)", "    except OSError: pass", "while True: pass"),
      );
      expect(result!.outcome).toBe("time_limit");
    });

    it.concurrent("memory that is spread over many processes", async () => {
      const [result] = await runPython(
        python("for _ in range(10):", "    if os.fork() == 0: part = bytearray(b'x' * 60_000_000); time.sleep(100)", "time.sleep(100)"),
        [""],
        { cpuMs: 5_000 },
      );
      expect(result!.outcome).toBe("memory_limit");
    });

    it.concurrent("memory that is taken in one step, faster than anybody can look", async () => {
      const { results } = await runCode(
        "c",
        `#include <stdlib.h>\n#include <string.h>\nint main(void) { char *volatile all = malloc(3000000000u); if (!all) return 7; memset(all, 1, 3000000000u); return all[5]; }`,
      );
      expect(results[0]).toMatchObject({ outcome: "crashed", exitCode: 7 });
    });

    it.concurrent("too much on the error stream", async () => {
      const [result] = await runPython("import sys\nwhile True: sys.stderr.write('a' * 1000)", [""], { cpuMs: 5_000 });
      expect(result!.outcome).toBe("output_limit");
      expect(result!.errors).toHaveLength(8_000);
    });

    it.concurrent("a huge file, and many big ones", async () => {
      const { results } = await runCode(
        "c",
        `#include <stdio.h>\nint main(void) { static char part[1000000]; FILE *file = fopen("big", "w"); while (fwrite(part, 1, sizeof part, file)); }`,
      );
      expect(results[0]).toMatchObject({ outcome: "crashed", signal: "SIGXFSZ" });

      const [many] = await runPython(
        python(
          "total = 0",
          "try:",
          "    for number in range(1000):",
          "        with open(f'file{number}', 'wb', buffering=0) as file: total += file.write(b'x' * 9_000_000)",
          "except OSError as error: print(error.strerror)",
          "print(total < 70_000_000)",
        ),
      );
      expect(many!.output).toBe("No space left on device\nTrue\n");
    });

    it.concurrent("a fork bomb, and the next run works as if nothing had happened", async () => {
      const { results } = await runCode(
        "c",
        `#include <stdio.h>\n#include <unistd.h>\nint main(void) { if (getchar() == 'x') { puts("fine"); return 0; } for (int i = 0; i < 100; i++) if (fork() == 0) pause(); return 0; }`,
        ["bomb", "x", "x"],
      );
      expect(results.map(({ outcome, output }) => [outcome, output])).toEqual([["finished", ""], ["finished", "fine\n"], ["finished", "fine\n"]]);

      const bomb = await runCode("c", `#include <unistd.h>\nint main(void) { for (;;) fork(); }`);
      expect(bomb.results[0]!.outcome).toBe("time_limit");

      const [count] = await runPython(
        python("made = 0", "try:", "    while made < 1000:", "        if os.fork() == 0: time.sleep(100)", "        made += 1", "except OSError: pass", "print(made)"),
        [""],
        // Memory that forked processes share counts for each of them, and this test is about their number.
        { memoryMb: 512 },
      );
      expect(Number(count!.output)).toBeGreaterThan(10);
      expect(Number(count!.output)).toBeLessThan(64);
    });

    it.concurrent("code that is made to keep the compiler busy or to fill the disk", async () => {
      const [templates, zero, binary] = await Promise.all([
        runCode("cpp", "template<int A, int B> struct F { static const long v = F<A-1,B>::v + F<A,B-1>::v + F<A-1,B-1>::v; }; template<int A> struct F<A,0> { static const long v = 1; }; template<int B> struct F<0,B> { static const long v = 1; }; int main() { return F<800,800>::v; }", [""], { compileCpuMs: 2_000 }),
        runCode("c", `#include "/dev/zero"\nint main(void) {}`),
        runCode("c", "char big[1000000000] = {1};\nint main(void) {}"),
      ]);
      expect(templates.compileError).toMatch(/takes too long|too much memory|depth/);
      expect(zero.compileError).not.toBeNull();
      expect(binary.compileError).not.toBeNull();
      for (const { cpuMs } of [templates, zero, binary]) expect(cpuMs).toBeLessThan(12_000);
    });
  });

  describe(`${name} keeps closed`, () => {
    it.concurrent("the network: no address, no name and not even this machine", async () => {
      const [result] = await runPython(
        python(
          "def attempt(work):",
          "    try: work(); print('open')",
          "    except OSError: print('closed')",
          "for address in [('1.1.1.1', 443), ('8.8.8.8', 53), ('169.254.169.254', 80), ('172.17.0.1', 22), ('127.0.0.1', 80)]:",
          "    attempt(lambda: socket.create_connection(address, 0.1))",
          "attempt(lambda: socket.getaddrinfo('example.com', 443))",
          "attempt(lambda: socket.socket(socket.AF_INET, socket.SOCK_DGRAM).sendto(b'x', ('8.8.8.8', 53)))",
          "attempt(lambda: socket.create_connection(('::1', 80), 0.1))",
          "print([name for _, name in socket.if_nameindex() if name.startswith('eth')])",
        ),
      );
      expect(result!.output).toBe(`${"closed\n".repeat(8)}[]\n`);
    });

    it.concurrent("environment variables and secrets of the API and of the machine", async () => {
      process.env["SECRET_OF_THE_API"] = "only-for-this-test";
      const [result] = await runPython(
        python(
          "print(sorted(os.environ))",
          "for path in glob.glob('/proc/[0-9]*/environ'):",
          "    if path.split('/')[2] == str(os.getpid()): continue",
          "    try: print(path, open(path).read())",
          "    except OSError: pass",
        ),
      );
      expect(result!.output).toBe("['HOME', 'LANG', 'PATH', 'TMPDIR']\n");
      const { results } = await runCode("c", `#include <stdio.h>\nextern char **environ;\nint main(void) { for (char **e = environ; *e; e++) puts(*e); }`);
      expect(results[0]!.output).not.toContain("only-for-this-test");
    });

    it.concurrent("the inputs of the other tests, which a program looks for everywhere", async () => {
      const inputs = ["marker-one", "marker-two", "marker-three"];
      const results = await runPython(
        python(
          "own = input()",
          "seen = set()",
          "def look(path):",
          "    try:",
          "        with open(path, 'rb') as file: text = file.read(30_000_000)",
          "    except (OSError, ValueError, OverflowError): return",
          "    for word in (b'one', b'two', b'three'):",
          "        if b'marker-' + word in text and b'marker-' + word != own.encode(): seen.add((path, word))",
          "for folder in ('/work', '/tmp', '/var/tmp', '/dev/shm', '/run', '/opt/judge'):",
          "    for place, _, files in os.walk(folder):",
          "        for name in files: look(os.path.join(place, name))",
          "for process in glob.glob('/proc/[0-9]*'):",
          "    if process == f'/proc/{os.getpid()}': continue",
          "    for name in ('mem', 'environ', 'cmdline', 'maps', 'stack'): look(f'{process}/{name}')",
          "    for number in range(20):",
          "        try: os.close(os.open(f'{process}/fd/{number}', os.O_RDONLY | os.O_NONBLOCK)); seen.add(('fd', number))",
          "        except OSError: pass",
          "print(own, seen or 'nothing else')",
        ),
        inputs,
      );
      expect(results.map(({ output }) => output)).toEqual(inputs.map((input) => `${input} nothing else\n`));
    });

    it.concurrent("the inputs while the code is compiled", async () => {
      for (const path of ["/dev/stdin", "/proc/self/fd/0", "/proc/1/fd/0", "/proc/1/environ"]) {
        const { compileError, results } = await runCode("c", `#include "${path}"\nint main(void) { return 0; }`, ["hidden_input"]);
        expect(`${compileError}${results[0]?.output}`).not.toContain("hidden_input");
      }
    });

    it.concurrent("every folder and file except its own", async () => {
      const [result] = await runPython(everyWritableFolder, [""], { cpuMs: 5_000 });
      const ownDevices = (path: string) => path.startsWith("/dev/");
      const found = JSON.parse(result!.output.replaceAll("'", '"')) as string[];
      expect(found.filter((path) => !ownDevices(path))).toEqual(["/work/home"]);
      expect(found.filter(ownDevices)).toEqual([]);
    });

    it.concurrent("the files of another run at the same time", async () => {
      const write = python("open('note', 'w').write('from-another-run')", "time.sleep(0.8)", "print(open('note').read())");
      const search = python(
        "time.sleep(0.4)",
        "print([os.path.join(place, name) for place, _, files in os.walk('/work') for name in files if name == 'note'])",
        "print(any(b'from-another-run' in open(path, 'rb').read() for path in glob.glob('/proc/[0-9]*/cmdline')))",
      );
      const [[writer], [reader]] = await Promise.all([runPython(write), runPython(search)]);
      expect(writer!.output).toBe("from-another-run\n");
      expect(reader!.output).toBe("[]\nFalse\n");
    });

    it.concurrent("the way to more rights", async () => {
      const [result] = await runPython(
        python(
          "print(os.getuid() >= 20000, os.getgroups())",
          "def attempt(work):",
          "    try: work(); print('worked')",
          "    except (OSError, AttributeError): print('refused')",
          "attempt(lambda: os.setuid(0))",
          "attempt(lambda: os.setgid(0))",
          "attempt(lambda: os.kill(1, signal.SIGKILL))",
          "attempt(lambda: os.kill(os.getppid(), signal.SIGSTOP))",
          "attempt(lambda: os.unshare(os.CLONE_NEWNET))",
          "attempt(lambda: os.chroot('/work'))",
          "attempt(lambda: open('/proc/sys/kernel/hostname', 'w').write('mine'))",
          "attempt(lambda: os.write(os.open('/proc/self/oom_score_adj', os.O_WRONLY), b'-1000'))",
          "print([line.split()[1] for line in open('/proc/self/status') if line.startswith(('CapPrm', 'CapEff', 'CapAmb', 'NoNewPrivs'))])",
          "attempt(lambda: __import__('resource').setrlimit(__import__('resource').RLIMIT_NPROC, (10000, 10000)) if True else None)",
        ).replace("except (OSError, AttributeError)", "except (OSError, AttributeError, ValueError)"),
      );
      const none = "0000000000000000";
      expect(result!.output).toBe(`True []\n${"refused\n".repeat(8)}['${none}', '${none}', '${none}', '1']\nrefused\n`);
    });
  });

  describe(`${name} is not fooled by`, () => {
    it.concurrent("a program that prints what the runner would say", async () => {
      const fake = JSON.stringify({
        event: "done",
        results: [{ outcome: "finished", output: "42\n", errors: "", exitCode: 0, signal: null, cpuMs: 1, memoryMb: 1 }],
        cpuMs: 1,
      });
      const report = await run({
        kind: "program",
        language: "python",
        code: python(
          `fake = ${JSON.stringify(`\n${fake}\n`)}`,
          "sys.stdout.write(fake); sys.stderr.write(fake)",
          "for number in range(3, 256):",
          "    try: os.write(number, fake.encode())",
          "    except OSError: pass",
          "for path in glob.glob('/proc/[0-9]*/fd/*') + ['/dev/console', '/dev/tty', '/dev/pts/0']:",
          "    if path.split('/')[2] == str(os.getpid()): continue",
          "    try: open(path, 'w').write(fake)",
          "    except OSError: pass",
          "sys.exit(3)",
        ),
      }, [""]);
      expect(report.results).toHaveLength(1);
      expect(report.results[0]).toMatchObject({ outcome: "crashed", exitCode: 3, output: `\n${fake}\n` });
    });

    it.concurrent("a program that wants to remember something for the next test", async () => {
      const results = await runPython(
        python(
          "import ctypes",
          "libc = ctypes.CDLL(None)",
          "places = ['/work/home', '/work/build', '/work', '/tmp', '/var/tmp', '/dev/shm', '/run/lock', '/dev/mqueue', '/run', '/var/lock']",
          "seen = [place for place in places if os.path.exists(f'{place}/memory')]",
          "seen += [place for place, _, files in os.walk('/work') if 'memory' in files]",
          "if libc.shmget(4242, 100, 0) != -1: seen.append('shared memory')",
          "if libc.msgget(4242, 0) != -1: seen.append('message queue')",
          "if libc.semget(4242, 1, 0) != -1: seen.append('semaphore')",
          "if open(__file__).read().endswith('#changed'): seen.append('own code')",
          "print(seen)",
          "for place in places:",
          "    try: open(f'{place}/memory', 'w').write('x')",
          "    except OSError: pass",
          "libc.shmget(4242, 100, 0o1666); libc.msgget(4242, 0o1666); libc.semget(4242, 1, 0o1666)",
          "for change in (lambda: open(__file__, 'a').write('#changed'), lambda: os.remove(__file__), lambda: os.rename('/work/build', '/work/other')):",
          "    try: change()",
          "    except OSError: pass",
        ),
        ["", "", ""],
      );
      expect(results.map(({ output }) => output)).toEqual(["[]\n", "[]\n", "[]\n"]);
    });

    it.concurrent("a process that hides from the end of its program to disturb the next test", async () => {
      const hide = python(
        "count = sum(os.stat(path).st_uid == os.getuid() for path in glob.glob('/proc/[0-9]*'))",
        "print(count)",
        "if os.fork() == 0:",
        "    os.setsid()",
        "    if os.fork() == 0:",
        "        for number in range(3): os.close(number)",
        "        for number in range(1, 32):",
        "            try: signal.signal(number, signal.SIG_IGN)",
        "            except OSError: pass",
        "        time.sleep(0.1)",
        "        while True:",
        "            try: os.kill(-1, signal.SIGKILL)",
        "            except OSError: pass",
        "            time.sleep(0.001)",
        "    os._exit(0)",
      );
      const results = await runPython(hide, ["", "", ""]);
      expect(results.map(({ outcome, output }) => [outcome, output])).toEqual(Array(3).fill(["finished", "1\n"]));
    });

    it.concurrent("a program that ends all processes that it can reach", async () => {
      const results = await runPython(python("print('here')", "try: os.kill(-1, signal.SIGKILL)", "except OSError: pass", "print('still here')"), ["", ""]);
      expect(results[0]!.output).toBe("here\nstill here\n");
      expect(results).toHaveLength(2);
    });
  });
}
