import type { Lesson } from "../course.ts";

export const valuesAndVariables: Lesson = {
  slug: "values-and-variables",
  title: "Values and variables",
  summary: "Print something, give a value a name, and put text and numbers together.",
  sections: [
    {
      title: "Your first line",
      content: [
        "A Python program is a list of instructions. Python reads them from top to bottom and does one after the other. The instruction `print` shows something on the screen.",
        {
          language: "python",
          code: `print("Hello, Dhaka!")
print(7)
print(2 + 3 * 4)`,
          prints: `Hello, Dhaka!
7
14`,
        },
        "Text stands between quotation marks. Numbers have none. In the last line Python calculates first and prints the result. It follows the same order as in math, so `3 * 4` comes before the plus.",
      ],
    },
    {
      title: "Names for values",
      content: [
        "A **variable** is a name for a value. You choose the name, write `=`, and then the value. Afterwards you can use the name wherever you need the value.",
        {
          language: "python",
          code: `price = 40
pieces = 3
total = price * pieces
print(total)

pieces = 5
print(price * pieces)
print(total)`,
          prints: `120
200
120`,
        },
        "Read `=` as \"gets the value\", not as \"is equal to\". The line `pieces = 5` gives the name a new value, and the old one is forgotten.",
        "Look at the last line of the output. `total` is still 120, although `pieces` has changed. Python calculated it once, at the moment when it read that line. It does not calculate it again by itself.",
        "Good names say what is inside. `total` is better than `t`. A name can have letters, digits and underscores, but it cannot start with a digit and it has no spaces: `unit_price`.",
      ],
    },
    {
      title: "Text and numbers are different",
      content: [
        "Every value has a **type**. These are the first ones that you meet:",
        "- `int` is a whole number, like `12`",
        "- `float` is a number with a decimal point, like `3.5`",
        "- `str` is text, like `\"tea\"`. The name is short for string",
        "The type decides what an operation does. With numbers, `+` adds. With text, it puts one behind the other.",
        {
          language: "python",
          code: `print(10 + 5)
print("10" + "5")
print(7 / 2)
print(7 // 2)
print(-7 // 2)`,
          prints: `15
105
3.5
3
-4`,
        },
        "`/` always gives a number with a decimal point. `//` divides too, but rounds the result down to a whole number. So 3.5 becomes 3, and -3.5 becomes -4, because -4 is the next whole number below it.",
        "Python does not guess when you mix text and numbers. It stops and tells you what is wrong. Read the last line of such a message first, because it names the reason.",
        {
          language: "python",
          code: `age = 20
print("Age: " + age)`,
          fails: `TypeError: can only concatenate str (not "int") to str`,
        },
      ],
    },
    {
      title: "Put values into a text",
      content: [
        "The easiest way to mix them is an **f-string**. Write an `f` before the first quotation mark. Everything between curly brackets is calculated and becomes part of the text.",
        {
          language: "python",
          code: `name = "Nadia"
age = 20
print(f"{name} is {age} years old.")
print(f"Next year she is {age + 1}.")`,
          prints: `Nadia is 20 years old.
Next year she is 21.`,
        },
        "Sometimes a number arrives as text, for example when somebody types it. `int(\"20\")` turns such a text into a number, and `str(20)` goes the other way.",
      ],
    },
  ],
  quiz: [
    {
      prompt: "What does this program print?",
      code: {
        language: "python",
        text: `apples = 4
apples = apples + 2
print(apples)`,
      },
      options: [
        { text: "4", why: "That was the value before the second line. The second line gives the name a new value." },
        { text: "6", isRight: true, why: "Python calculates the right side first, 4 + 2, and then gives the result the name `apples`." },
        { text: "42", why: "That would happen with text. Both values are numbers here, so `+` adds them." },
      ],
    },
    {
      prompt: "What does this program print?",
      code: { language: "python", text: `print("2" + "3")` },
      options: [
        { text: "23", isRight: true, why: "Both values are text, so `+` puts them behind each other." },
        { text: "5", why: "The quotation marks make them text. Without them, the answer would be 5." },
        { text: "2 + 3", why: "The plus stands outside of the quotation marks, so Python uses it and does not print it." },
      ],
    },
    {
      prompt: "You want to print the text \"Total: 120\", and the number is in the variable `total`. Which line works?",
      options: [
        { text: "`print(\"Total: \" + total)`", why: "This puts text and a number together with `+`, and Python stops with a TypeError." },
        { text: "`print(\"Total: {total}\")`", why: "The `f` before the text is missing, so Python prints the curly brackets as they are." },
        { text: "`print(f\"Total: {total}\")`", isRight: true, why: "The `f` tells Python to replace what stands between the curly brackets with its value." },
      ],
    },
  ],
};
