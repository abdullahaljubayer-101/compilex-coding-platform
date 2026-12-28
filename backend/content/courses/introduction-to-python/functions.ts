import type { Lesson } from "../course.ts";

export const functions: Lesson = {
  slug: "functions",
  title: "Functions",
  summary: "Give a piece of code a name, hand values to it and get a result back.",
  sections: [
    {
      title: "Code with a name",
      content: [
        "When you need the same lines in several places, put them into a **function**. You write them once and use them by their name. `print` and `len` are functions too, only that somebody else wrote them.",
        {
          language: "python",
          code: `def greet(name):
    print(f"Hello, {name}!")

greet("Rafi")
greet("Elena")`,
          prints: `Hello, Rafi!
Hello, Elena!`,
        },
        "`def` makes the function. At this moment nothing is printed. The indented lines run only when you **call** the function, which means that you write its name with round brackets.",
        "`name` is a **parameter**. It is a variable that gets its value from the call. In the first call it is \"Rafi\", in the second \"Elena\".",
      ],
    },
    {
      title: "Get a result back",
      content: [
        "Most functions calculate something and give it back with `return`. The call then stands for this value, and you can use it like any other one.",
        {
          language: "python",
          code: `def area(width, height):
    return width * height

room = area(4, 5)
print(room)
print(area(2, 3) + area(1, 1))`,
          prints: `20
7`,
        },
        "`return` also ends the function. Lines after it do not run. That is useful for special cases at the beginning:",
        {
          language: "python",
          code: `def average(numbers):
    if len(numbers) == 0:
        return 0
    return sum(numbers) / len(numbers)

print(average([4, 8, 6]))
print(average([]))`,
          prints: `6.0
0`,
        },
        "Without the first two lines, the empty list would lead to a division by zero, and the program would stop.",
      ],
    },
    {
      title: "print is not return",
      content: [
        "This is the most common mistake with functions. `print` shows a value to a person. `return` gives a value back to the program. A function without `return` gives back `None`, which means \"nothing\".",
        {
          language: "python",
          code: `def double(number):
    print(number * 2)

result = double(5)
print(result)`,
          prints: `10
None`,
        },
        "The 10 appears on the screen, but the program cannot use it any more. With `return number * 2` it would be in `result`.",
        "On the practice page this makes a difference: tests look at what your program prints or returns, and at nothing else.",
      ],
    },
    {
      title: "Values that you can leave out",
      content: [
        "A parameter can have a default value. It is used when the call does not say anything else. You can also name a parameter in the call, so everybody sees what the value is for.",
        {
          language: "python",
          code: `def price_with_tax(price, tax=15):
    return price + price * tax / 100

print(price_with_tax(200))
print(price_with_tax(200, 5))
print(price_with_tax(200, tax=0))`,
          prints: `230.0
210.0
200.0`,
        },
        "Variables that you make inside a function live only there. The rest of the program does not see them. So you can use simple names in a function without breaking anything outside.",
      ],
    },
  ],
  quiz: [
    {
      prompt: "What does this program print?",
      code: {
        language: "python",
        text: `def half(number):
    return number / 2
    print("done")

print(half(8))`,
      },
      options: [
        { text: "4.0", isRight: true, why: "`return` gives back 4.0 and ends the function, so the line after it never runs." },
        { text: "done, and then 4.0", why: "The line with \"done\" stands after `return`, and nothing after it runs." },
        { text: "4", why: "Almost. `/` always gives a number with a decimal point in Python." },
      ],
    },
    {
      prompt: "What does this program print?",
      code: {
        language: "python",
        text: `def add(a, b=10):
    return a + b

print(add(1) + add(1, 2))`,
      },
      options: [
        { text: "13", why: "The first call uses the default value and gives 11, and the second one gives 3. Together that is more than 13." },
        { text: "14", isRight: true, why: "`add(1)` uses the default value and gives 11. `add(1, 2)` gives 3. Together that is 14." },
        { text: "22", why: "The second call brings its own value for `b`, so the default value does not count there." },
      ],
    },
    {
      prompt: "A function shows its result with `print` and has no `return`. What is in `x` after `x = f()`?",
      options: [
        { text: "The value that was printed", why: "`print` only shows a value on the screen. The program does not get it." },
        { text: "Nothing happens, because the call is an error", why: "The call works. A function does not need a `return`." },
        { text: "`None`", isRight: true, why: "A function that returns nothing gives back `None`." },
      ],
    },
  ],
};
