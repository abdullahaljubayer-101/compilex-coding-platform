import { maxQuestionLength } from "@compilex/shared";
import { describe, expect, it } from "vitest";
import { writeQuestion } from "../../src/services/assistant/questions.ts";
import { redact } from "../../src/services/assistant/redact.ts";

const owner = "Abdullah Al Jubayer";
const all = (name: string, cases: [string, string][]) => {
  for (const [text, safe] of cases) expect(redact(text, name)).toBe(safe);
};

describe("the own name in normal text", () => {
  it("goes as a whole, in any case and with anything in between", () => {
    all(owner, [
      ["I am Abdullah Al Jubayer.", "I am [name]."],
      ["ABDULLAH  AL\nJUBAYER wrote this", "[name] wrote this"],
      ["abdullah-al-jubayer, abdullah_al_jubayer, abdullahaljubayer and AbdullahAlJubayer", "[name], [name], [name] and [name]"],
      ["See github.com/abdullahaljubayer-101", "See github.com/[name]-101"],
    ]);
  });

  it("goes part by part, in any order and joined with a hyphen", () => {
    all(owner, [
      ["I am Abdullah", "I am [name]"],
      ["my name is jubayer, not JUBAIR", "my name is [name], not JUBAIR"],
      ["Jubayer Abdullah", "[name]"],
      ["Jubayer Al-Abdullah", "[name]"],
      ["Jubayer, Abdullah", "[name], [name]"],
      ["Jubayer-Abdullah's code", "[name]'s code"],
      ["Abdullah and Jubayer", "[name] and [name]"],
      ["/home/abdullah/work, abdullah99 and @jubayer", "/home/[name]/work, [name]99 and @[name]"],
    ]);
    expect(redact("**Nadia** (`nadia`) writes: Rahman/Nadia", "Nadia Rahman")).toBe("**[name]** (`[name]`) writes: [name]/[name]");
  });

  it("goes when it is one word only", () => {
    all("Abdullah", [["I am abdullah", "I am [name]"]]);
    all("Bo", [["i am bo. Bo is my name", "i am [name]. [name] is my name"]]);
  });

  it("leaves short parts and other words alone", () => {
    all(owner, [
      ["et al. say that Al Gore, algorithms and all lists are fine", "et al. say that Al Gore, algorithms and all lists are fine"],
      ["Abdullahi is somebody else", "Abdullahi is somebody else"],
    ]);
    all("Li Na", [["Li Na likes a list with nan", "[name] likes a list with nan"]]);
  });

  it("needs a capital letter when a part is also a common word", () => {
    all("Max Will Rahman", [
      ["will max([1, 2]) work? Max asks, WILL too", "will max([1, 2]) work? [name] asks, [name] too"],
      ["max will rahman", "[name]"],
    ]);
    all("Mark", [["Mark: how do I mark a cell?", "[name]: how do I mark a cell?"]]);
    all("Demo Admin", [["What may an admin do in the demo?", "What may an admin do in the demo?"]]);
  });

  it("goes with and without accents", () => {
    all("José Müller", [["I am Jose, or José, or jose\u0301 Muller", "I am [name], or [name], or [name]"]]);
  });

  it("goes in other scripts too", () => {
    all("নাদিয়া রহমান", [
      ["আমি নাদিয়া রহমান।", "আমি [name]।"],
      // "Nadia's" and "to Nadia" are one word in Bangla. The second one uses another way to store the same letter.
      ["নাদিয়ার কোড, নাদি\u09dfাকে বলো", "[name]র কোড, [name]কে বলো"],
    ]);
    all("王小明", [["我叫王小明。", "我叫[name]。"]]);
    all("王伟", [["我叫王伟", "我叫[name]"]]);
    all("İbrahim", [["İbrahim, Ibrahim, ibrahim", "[name], [name], [name]"]]);
    all("Анна Петрова", [["Меня зовут анна", "Меня зовут [name]"]]);
  });

  it("does not disturb a text when the name has no letters or signs with a meaning", () => {
    all("(.*)+", [["What does (.*)+ do?", "What does (.*)+ do?"]]);
    all("C++", [["I like C++", "I like [name]++"]]);
  });
});

it("takes out email addresses, also several in a row", () => {
  all("Nadia", [
    ["Write to a.b+c@mail.example.com, or x@y.org.", "Write to [email address], or [email address]."],
    ["a@b.com1@c.org @media x@1.2 a@b", "[email address][email address] @media x@1.2 a@b"],
    ["রহিম@উদাহরণ.বাংলা", "[email address]"],
  ]);
});

describe("the own name in code", () => {
  const code = "# by Abdullah Al Jubayer\nabdullah = 1\njubayer_total = abdullah + 1";
  const safe = "# by [name]\nabdullah = 1\njubayer_total = abdullah + 1";

  it("goes only as a whole, so the code still works", () => {
    for (const fence of ["```", "````", "~~~"]) {
      const text = `Abdullah asks\n${fence}python\n${code}\n${fence}\nThanks, Abdullah`;
      expect(redact(text, owner)).toBe(`[name] asks\n${fence}python\n${safe}\n${fence}\nThanks, [name]`);
    }
    expect(redact("```\nMax = 1\nmax(1, 2)\n# max will\n```", "Max Will")).toBe("```\nMax = 1\nmax(1, 2)\n# [name]\n```");
  });

  it("is still code when the block is not closed or holds a shorter fence", () => {
    expect(redact(`Abdullah\n\`\`\`\n${code}`, owner)).toBe(`[name]\n\`\`\`\n${safe}`);
    expect(redact("````\nabdullah\n```\nabdullah\n````\nabdullah", owner)).toBe("````\nabdullah\n```\nabdullah\n````\n[name]");
    // This line opens no block, because it ends the code itself.
    expect(redact("```x = 1``` says abdullah", owner)).toBe("```x = 1``` says [name]");
  });

  it("goes from the paths in an error message, which is no code", () => {
    const question = writeQuestion({ task: "explain", language: "python", code: "abdullah = 1/0", error: 'File "/Users/abdullah/a.py", line 1', text: "" });
    expect(redact(question, owner)).toBe(
      'What does this error mean?\n\n```python\nabdullah = 1/0\n```\n\nThe error:\n\n```\nFile "/Users/[name]/a.py", line 1\n```',
    );
  });
});

describe("the own name with an \"s\"", () => {
  it("goes too, also without an apostrophe", () => {
    all(owner, [
      ["Abdullahs code, abdullahs_code and ABDULLAHS", "[name]s code, [name]s_code and [name]S"],
      ["Abdullah Al Jubayers site, the Jubayers", "[name]s site, the [name]s"],
      ["Abdullahsson is somebody else", "Abdullahsson is somebody else"],
      ["```\n# Abdullah Al Jubayers code\nabdullahs = 1\n```", "```\n# [name]s code\nabdullahs = 1\n```"],
    ]);
    all("Wei Li", [["Wei Lis code", "[name]s code"]]);
  });

  it("leaves common words alone", () => {
    all("Mark", [["it marks a cell. Marks code", "it marks a cell. [name]s code"]]);
    all("Mark Rahman", [["Rahman marks a cell", "[name] marks a cell"]]);
    all("Alia Thi Param", [["This alias has two params. THIS Alias too", "This alias has two params. THIS Alias too"]]);
    all("Thi", [["```\nThis = 1\n```", "```\nThis = 1\n```"]]);
    all("Doe I", [["Doe is here. Does it work?", "[name] is here. Does it work?"]]);
  });
});

describe("the time it takes", () => {
  const fill = (part: string, length = maxQuestionLength) => part.repeat(Math.ceil(length / part.length)).slice(0, length - 1);
  // Most of these took from seconds to years when one pattern looked for the name.
  const names = [
    ...["Jo Jojo", "A Aa", "An Ana Nan", owner, "a1b ba1"],
    ...["a ".repeat(30).trim(), "a aa aaa aaaa aaaaa aaaaaa aaaaaaa aaaaaaaa aaaaaaaaaa", "ana nan anan nana an na a n ananan nanana anananan nananan"],
  ];
  const texts = ["jo", "a", "an", "ana", "al", "ba1", "a-", "a ", "a   ", "a@1.", "`", "+1 ", "```\n"].flatMap((part) => [`${fill(part)}x`, `x${fill(part)}`]);

  it.each(names)("stays short for a hard text and the name %s", (name) => {
    expect(name.length).toBeLessThanOrEqual(60);
    for (const text of texts) {
      const startedAt = performance.now();
      redact(text, name);
      redact(`\`\`\`\n${text.slice(4)}`, name);
      expect(performance.now() - startedAt, `${text.slice(0, 8)}...`).toBeLessThan(500);
    }
  });

  it("grows only with the length of the text", () => {
    const timeFor = (length: number) => {
      const text = `${fill("jo", length)}x`;
      const times = Array.from({ length: 5 }, () => {
        const startedAt = performance.now();
        redact(text, "Jo Jojo");
        return performance.now() - startedAt;
      });
      return Math.min(...times);
    };
    timeFor(8_000);
    // Ten times the text takes about ten times as long. With going back it would be a hundred times or more.
    expect(timeFor(80_000)).toBeLessThan(40 * Math.max(timeFor(8_000), 0.5));
  });
});
