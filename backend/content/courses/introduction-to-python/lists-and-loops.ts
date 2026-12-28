import type { Lesson } from "../course.ts";

export const listsAndLoops: Lesson = {
  slug: "lists-and-loops",
  title: "Lists and loops",
  summary: "Keep many values in one list, and do something with each of them.",
  sections: [
    {
      title: "Many values, one name",
      content: [
        "A **list** holds values in a fixed order. It stands between square brackets, with commas in between.",
        {
          language: "python",
          code: `fruits = ["mango", "banana", "lychee"]
print(fruits[0])
print(fruits[2])
print(fruits[-1])
print(len(fruits))`,
          prints: `mango
lychee
lychee
3`,
        },
        "The number in the brackets is the **index**, the position in the list. Python starts to count at 0. So the first value has the index 0, and in a list with 3 values the last one has the index 2.",
        "`-1` always means the last value, however long the list is. `len` tells you how many values there are.",
      ],
    },
    {
      title: "Change a list",
      content: [
        "You can put a new value at a position, add one at the end with `append`, and ask with `in` whether something is there.",
        {
          language: "python",
          code: `tasks = ["read", "write"]
tasks.append("test")
tasks[0] = "plan"
print(tasks)
print("write" in tasks)
print("sleep" in tasks)`,
          prints: `['plan', 'write', 'test']
True
False`,
        },
        "An index that does not exist is a mistake, and Python says so.",
        {
          language: "python",
          code: `tasks = ["read", "write"]
print(tasks[2])`,
          fails: "IndexError: list index out of range",
        },
      ],
    },
    {
      title: "Do something with each value",
      content: [
        "A `for` loop takes one value after the other and runs the indented lines for each of them. You choose the name for the value.",
        {
          language: "python",
          code: `prices = [120, 80, 200]
total = 0

for price in prices:
    total = total + price
    print(f"Added {price}, now {total}")

print(f"Together: {total}")`,
          prints: `Added 120, now 120
Added 80, now 200
Added 200, now 400
Together: 400`,
        },
        "This pattern is worth remembering. Start with an empty result, change it a little for each value, and use it after the loop. The variable `total` stands before the loop, because it must start at 0 only once.",
        "`total += price` is a short way to write `total = total + price`.",
      ],
    },
    {
      title: "Loops with numbers",
      content: [
        "`range` gives you numbers. It starts at 0 and stops **before** the number that you write. With two numbers you choose the start too.",
        {
          language: "python",
          code: `for number in range(3):
    print(number)

for number in range(5, 8):
    print(number * 10)`,
          prints: `0
1
2
50
60
70`,
        },
        "A loop and an `if` work well together. This one collects only the even numbers. `%` is the rest of a division, and a number is even when dividing it by 2 leaves nothing.",
        {
          language: "python",
          code: `even = []
for number in range(1, 9):
    if number % 2 == 0:
        even.append(number)
print(even)`,
          prints: "[2, 4, 6, 8]",
        },
      ],
    },
  ],
  practice: ["longest-common-start"],
  watch: ["bubble-sort"],
  quiz: [
    {
      prompt: "What does this program print?",
      code: {
        language: "python",
        text: `rivers = ["Padma", "Jamuna", "Meghna"]
print(rivers[1])`,
      },
      options: [
        { text: "Padma", why: "Padma has the index 0, because Python starts to count there." },
        { text: "Meghna", why: "Meghna has the index 2, or -1." },
        { text: "Jamuna", isRight: true, why: "The index 1 is the second place, because the first one is 0." },
      ],
    },
    {
      prompt: "What does this program print?",
      code: {
        language: "python",
        text: `count = 0
for number in range(4):
    count += number
print(count)`,
      },
      options: [
        { text: "6", isRight: true, why: "`range(4)` gives 0, 1, 2 and 3. Their sum is 6." },
        { text: "10", why: "That would be the sum up to 4. `range(4)` stops before 4." },
        { text: "4", why: "That is how often the loop runs. The program adds the numbers and does not count them." },
      ],
    },
    {
      prompt: "A list has 5 values. What happens with `values[5]`?",
      options: [
        { text: "It gives the last value", why: "The last value has the index 4, because the first one has 0." },
        { text: "Python stops with an IndexError", isRight: true, why: "The indexes go from 0 to 4, so there is nothing at 5." },
        { text: "It adds an empty value at the end", why: "Reading never changes a list. `append` adds a value." },
      ],
    },
  ],
};
