import type { Lesson } from "../course.ts";

export const countingSteps: Lesson = {
  slug: "counting-steps",
  title: "Counting steps",
  summary: "Find out how much longer a program takes when it gets more data, without a stopwatch.",
  sections: [
    {
      title: "Fast for ten, slow for a million",
      content: [
        "A program that is quick with ten values can be far too slow with a million. A stopwatch does not tell you why, and it shows something else on every computer. So we count **steps** instead.",
        "This function does what many first solutions do: it compares every value with every later one. We only count how often that happens.",
        {
          language: "python",
          code: `def steps_with_two_loops(count):
    steps = 0
    for first in range(count):
        for second in range(first + 1, count):
            steps += 1
    return steps

for count in [10, 100, 1000]:
    print(count, "values:", steps_with_two_loops(count), "steps")`,
          prints: `10 values: 45 steps
100 values: 4950 steps
1000 values: 499500 steps`,
        },
        "Look at how the numbers grow. Ten times as many values need about a hundred times as many steps. A faster computer does not solve this. It only moves the moment at which the program gets too slow.",
      ],
    },
    {
      title: "Names for growth",
      content: [
        "There is a short way to write how the steps grow. It is called **Big O**, and `n` stands for the number of values:",
        "- `O(1)`: always the same, like reading `values[5]`",
        "- `O(log n)`: one more step when the data doubles, like cutting a list in half again and again",
        "- `O(n)`: one walk through all values",
        "- `O(n log n)`: sorting a list",
        "- `O(n²)`: a loop inside a loop over the same data",
        {
          language: "python",
          code: `from math import log2

print("n | log n | n log n | n * n")
for n in [10, 1000, 1000000]:
    print(n, "|", round(log2(n)), "|", round(n * log2(n)), "|", n * n)`,
          prints: `n | log n | n log n | n * n
10 | 3 | 33 | 100
1000 | 10 | 9966 | 1000000
1000000 | 20 | 19931569 | 1000000000000`,
        },
        "For 10 values, all of them are fine. For a million values, one column says 20 million and the next one a million times a million. This is why the right idea matters more than fast code.",
        "Big O leaves out everything that does not grow. Two walks through a list are still `O(n)`, because twice the data still needs twice the time.",
      ],
    },
    {
      title: "Steps that you do not see",
      content: [
        "A short line can hide a long walk. `value in some_list` looks like one step, but Python has to compare your value with one after the other. This little class counts how often that happens:",
        {
          language: "python",
          code: `comparisons = 0

class Number:
    def __init__(self, value):
        self.value = value

    def __eq__(self, other):
        global comparisons
        comparisons += 1
        return self.value == other.value

numbers = [Number(value) for value in range(1000)]
print(Number(3) in numbers, comparisons)

comparisons = 0
print(Number(5000) in numbers, comparisons)`,
          prints: `True 4
False 1000`,
        },
        "The 3 stands near the front, so 4 comparisons are enough. The 5000 is not there, and Python only knows that at the end. So `in` with a list is `O(n)`. Inside a loop over the same list, it makes the whole program `O(n²)`, although you can see only one loop.",
        "`values.insert(0, x)` and `values.pop(0)` are such lines too: all other values have to move by one place. `append` and `pop()` work at the end, where nothing has to move.",
      ],
    },
    {
      title: "How fast is fast enough?",
      content: [
        "Read the limits of a problem before you write anything. They tell you which ideas have a chance.",
        "Take Two Sum on the practice page, with up to 200,000 items. Comparing every pair means about 20 billion comparisons, which is far too many for a limit of a few seconds. One walk through the list means 200,000 steps, and even a slow language does that at once.",
        "Do not make everything as fast as possible. For a menu with eight entries, the simplest code is the best one.",
      ],
    },
  ],
  practice: ["two-sum"],
  quiz: [
    {
      prompt: "What does this program print?",
      code: {
        language: "python",
        text: `steps = 0
for row in range(4):
    for seat in range(4):
        steps += 1
print(steps)`,
      },
      options: [
        { text: "8", why: "The loops do not stand behind each other. The inner one runs completely for each round of the outer one." },
        { text: "16", isRight: true, why: "4 rounds of the outer loop, with 4 rounds of the inner loop in each of them." },
        { text: "4", why: "That is only the outer loop. The line that counts stands in the inner one." },
      ],
    },
    {
      prompt: "A program is `O(n²)` and needs 1 second for 1,000 values. About how long does it need for 10,000 values?",
      options: [
        { text: "About 10 seconds", why: "That would be `O(n)`, where ten times the data needs ten times the time." },
        { text: "About 1 second", why: "Only an `O(1)` program does not care about the size of its data." },
        { text: "About 100 seconds", isRight: true, why: "Ten times the data means 10 * 10 times the steps." },
      ],
    },
    {
      prompt: "`names` is a list. Your program goes through all names and asks `if other in names` for each one. How do the steps grow?",
      options: [
        { text: "`O(n²)`", isRight: true, why: "With a list, `in` is a walk of its own. So there is a loop inside a loop, although you see only one." },
        { text: "`O(n)`", why: "There is only one loop to see, but `in` walks through the list each time." },
        { text: "`O(log n)`", why: "For that, each step would have to throw away half of the data." },
      ],
    },
  ],
};
