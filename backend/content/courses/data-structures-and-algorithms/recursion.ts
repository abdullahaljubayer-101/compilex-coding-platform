import type { Lesson } from "../course.ts";

export const recursion: Lesson = {
  slug: "recursion",
  title: "Recursion and remembered results",
  summary: "Solve a big question with smaller ones of the same kind, and never answer the same one twice.",
  sections: [
    {
      title: "A function that calls itself",
      content: [
        "Some data contains smaller data of the same kind. A folder holds files and other folders. For this, a function may call itself. This is called **recursion**.",
        {
          language: "python",
          code: `photos = {
    "beach.jpg": 40,
    "family": {"mom.jpg": 25, "old": {"wedding.jpg": 90}},
    "cat.jpg": 15,
}

def size_of(folder):
    total = 0
    for content in folder.values():
        if isinstance(content, dict):
            total += size_of(content)
        else:
            total += content
    return total

print(size_of(photos))
print(size_of(photos["family"]))`,
          prints: `170
115`,
        },
        "Write such a function in two steps. First the simple case, which needs no other call: here, a file. Then the big case, in which you trust the function to do the smaller part right.",
        "A **tree** is data of this kind: each place has some smaller trees below it. That is why most programs for trees are recursive and short.",
      ],
    },
    {
      title: "It needs an end",
      content: [
        "Every call must work on something smaller, until the simple case is reached. If not, the calls pile up, and Python stops them.",
        {
          language: "python",
          code: `def sum_down_from(number):
    return number + sum_down_from(number - 1)

print(sum_down_from(3))`,
          fails: "RecursionError: maximum recursion depth exceeded",
        },
        "Here, the simple case is missing. After 3, 2 and 1 comes 0, then -1, and so on. The line `if number == 0: return 0` at the beginning would end it. By default, Python allows about 1,000 calls inside each other. For a very long chain, a loop with a stack of your own is the better way.",
      ],
    },
    {
      title: "The same question again and again",
      content: [
        "You climb stairs, one or two steps at a time. In how many ways can you reach step 20? Your last move came from step 19 or from step 18. So the answer is the sum of the answers for these two.",
        "That is true, but look at how often the function is called:",
        {
          language: "python",
          code: `calls = 0

def ways(step):
    global calls
    calls += 1
    if step <= 1:
        return 1
    return ways(step - 1) + ways(step - 2)

print(ways(20), "ways,", calls, "calls")`,
          prints: "10946 ways, 21891 calls",
        },
        "There are only 21 different questions, one for each step. All other calls ask something that was answered before. So we write the answers down:",
        {
          language: "python",
          code: `calls = 0
known = {}

def ways(step):
    global calls
    if step in known:
        return known[step]
    calls += 1
    known[step] = 1 if step <= 1 else ways(step - 1) + ways(step - 2)
    return known[step]

print(ways(20), "ways,", calls, "calculated")
print(ways(80), "ways,", calls, "calculated")`,
          prints: `10946 ways, 21 calculated
37889062373143906 ways, 81 calculated`,
        },
        "This is called **memoization**. Python can also do it for you: write `@cache` from the module `functools` above the function.",
      ],
    },
    {
      title: "From small to big",
      content: [
        "You can also begin with the smallest question and fill a list, step by step. Then you need no recursion at all. Both ways have the same name, **dynamic programming**.",
        "Now each step has a price, and you want to reach the top as cheaply as possible. You may start on the first or on the second step.",
        {
          language: "python",
          code: `prices = [4, 1, 7, 2, 3, 9, 2]

cheapest = prices[:2]
for step in range(2, len(prices)):
    cheapest.append(prices[step] + min(cheapest[step - 1], cheapest[step - 2]))

print(cheapest)
print("to the top:", min(cheapest[-1], cheapest[-2]))`,
          prints: `[4, 1, 8, 3, 6, 12, 8]
to the top: 8`,
        },
        "`cheapest[3]` is 3: the price of this step is 2, and the best step before it costs 1. Always taking the cheapest next step does not work in general, because a cheap step can lead to an expensive one. The list compares all ways without walking each of them.",
        "To find such a solution, ask three questions. What is the smaller question? How do I get the big answer from the smaller ones? And which answers do I know without calculating?",
      ],
    },
  ],
  practice: ["binary-search-tree", "coin-change", "text-edit-distance"],
  quiz: [
    {
      prompt: "What does this program print?",
      code: {
        language: "python",
        text: `def depth(box):
    if box == []:
        return 1
    return 1 + max(depth(inner) for inner in box)

print(depth([[], [[]]]))`,
      },
      options: [
        { text: "2", why: "One of the inner boxes is not empty. It has another box inside, and that counts too." },
        { text: "4", why: "That is the number of all boxes. The function asks how deep they are inside each other." },
        { text: "3", isRight: true, why: "The outer box, the second box in it, and the empty box inside of that one." },
      ],
    },
    {
      prompt: "Why did `ways(20)` need 21,891 calls before we wrote the answers down?",
      options: [
        { text: "There are that many different steps", why: "There are only 21 different steps, from 0 to 20." },
        { text: "It calculated the same steps again and again", isRight: true, why: "`ways(18)` is needed by `ways(20)` and by `ways(19)`, and each time everything below it runs again." },
        { text: "Python repeats calls to check the result", why: "Python does exactly what the function says, and never checks anything by calling twice." },
      ],
    },
    {
      prompt: "What must every recursive function have?",
      options: [
        { text: "A case that needs no further call", isRight: true, why: "Without it, the calls never end, and Python stops the program with a RecursionError." },
        { text: "A dictionary with all answers", why: "That only helps when the same question comes again. The folder example does not need it." },
        { text: "A loop", why: "The function for the stairs has none and still works." },
      ],
    },
  ],
};
