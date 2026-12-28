import type { Lesson } from "../course.ts";

export const makingDecisions: Lesson = {
  slug: "making-decisions",
  title: "Making decisions",
  summary: "Compare values and let the program choose what to do with if, elif and else.",
  sections: [
    {
      title: "Questions with two answers",
      content: [
        "Programs decide by asking questions that can only be answered with yes or no. In Python these answers are the values `True` and `False`. A comparison gives you one of them.",
        {
          language: "python",
          code: `temperature = 31
print(temperature > 30)
print(temperature == 30)
print(temperature != 30)`,
          prints: `True
False
True`,
        },
        "The signs are:",
        "- `==` is equal, `!=` is not equal",
        "- `<` is smaller, `>` is bigger",
        "- `<=` is smaller or equal, `>=` is bigger or equal",
        "Do not mix up `=` and `==`. One equals sign gives a value a name. Two of them ask a question.",
      ],
    },
    {
      title: "if and else",
      content: [
        "`if` runs some lines only when the answer is `True`. `else` is for all other cases. You can leave it out when there is nothing else to do.",
        {
          language: "python",
          code: `seats = 0

if seats > 0:
    print("Welcome!")
    print("Please take a seat.")
else:
    print("Sorry, we are full.")

print("Have a nice day.")`,
          prints: `Sorry, we are full.
Have a nice day.`,
        },
        "Two things are important here. The line with the question ends with a colon. And the lines that belong to it are **indented**: they start with four spaces.",
        "The spaces are not decoration. They tell Python where the block ends. The last line has none, so it runs in every case.",
      ],
    },
    {
      title: "More than two ways",
      content: [
        "With `elif`, which is short for \"else if\", you add more questions. Python asks them from top to bottom and stops at the first `True`. All others are skipped.",
        {
          language: "python",
          code: `points = 72

if points >= 80:
    print("Very good")
elif points >= 60:
    print("Good")
elif points >= 40:
    print("Passed")
else:
    print("Try again")`,
          prints: `Good`,
        },
        "72 is also bigger than 40, but Python never asks that question, because the one before was `True` already. So the order matters. If the question with 40 came first, everybody with 72 or even 95 points would read \"Passed\".",
      ],
    },
    {
      title: "Several conditions at once",
      content: [
        "`and` needs both sides to be `True`. `or` needs at least one. `not` turns the answer around.",
        {
          language: "python",
          code: `age = 16
has_ticket = True

if age >= 18 and has_ticket:
    print("You can go in alone.")

if age < 18 or not has_ticket:
    print("Please ask at the desk.")`,
          prints: `Please ask at the desk.`,
        },
        "A variable like `has_ticket` holds `True` or `False` already. So you can write `if has_ticket:` and do not need `== True`.",
      ],
    },
  ],
  quiz: [
    {
      prompt: "What does this program print?",
      code: {
        language: "python",
        text: `speed = 50

if speed > 50:
    print("too fast")
else:
    print("fine")`,
      },
      options: [
        { text: "fine", isRight: true, why: "50 is not bigger than 50, so the question is answered with `False` and `else` runs." },
        { text: "too fast", why: "That would need a speed of more than 50. With `>=` in place of `>` it would be right." },
        { text: "Nothing", why: "One of the two blocks always runs when there is an `else`." },
      ],
    },
    {
      prompt: "What does this program print?",
      code: {
        language: "python",
        text: `score = 95

if score >= 50:
    print("passed")
elif score >= 90:
    print("excellent")`,
      },
      options: [
        { text: "excellent", why: "The question fits, but Python never gets there. It stops at the first one that is `True`." },
        { text: "passed, and then excellent", why: "Only one block of an `if` with `elif` ever runs." },
        { text: "passed", isRight: true, why: "95 is at least 50, so the first block runs and the rest is skipped. The harder question should come first." },
      ],
    },
    {
      prompt: "Which line asks whether the variable `city` holds the text \"Sylhet\"?",
      options: [
        { text: "`if city = \"Sylhet\":`", why: "One equals sign gives a value a name. Python stops with a SyntaxError here." },
        { text: "`if city == \"Sylhet\":`", isRight: true, why: "Two equals signs compare, and the colon opens the block." },
        { text: "`if city == Sylhet:`", why: "Without quotation marks, Python looks for a variable with the name `Sylhet`." },
      ],
    },
  ],
};
