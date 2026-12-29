import type { Lesson } from "../course.ts";

export const dictionaries: Lesson = {
  slug: "dictionaries",
  title: "Dictionaries",
  summary: "Find a value by its name and not by its position, and count things.",
  sections: [
    {
      title: "Look something up",
      content: [
        "In a list you find a value by its position. Often you would like to find it by a name. That is what a **dictionary** is for. It holds pairs: a **key** and the value that belongs to it.",
        {
          language: "python",
          code: `stock = {"tea": 12, "rice": 5}
print(stock["tea"])

stock["rice"] = 4
stock["salt"] = 9
print(stock)
print(len(stock))`,
          prints: `12
{'tea': 12, 'rice': 4, 'salt': 9}
3`,
        },
        "A dictionary stands between curly brackets, with a colon between key and value. Each key is there only once. When you write to a key that exists, the old value is replaced. When it does not exist, a new pair is added.",
      ],
    },
    {
      title: "When a key is missing",
      content: [
        "Reading a key that is not there stops the program with an error:",
        {
          language: "python",
          code: `stock = {"tea": 12}
print(stock["sugar"])`,
          fails: "KeyError: 'sugar'",
        },
        "You have two good ways to avoid this. Ask first with `in`, or read with `get`, which takes a second value for the case that the key is missing.",
        {
          language: "python",
          code: `stock = {"tea": 12}

if "sugar" in stock:
    print(stock["sugar"])
else:
    print("We have no sugar.")

print(stock.get("sugar", 0))
print(stock.get("tea", 0))`,
          prints: `We have no sugar.
0
12`,
        },
        "`in` looks at the keys, not at the values.",
      ],
    },
    {
      title: "Go through all pairs",
      content: [
        "A loop over `items()` gives you the key and the value together, in the order in which they were added.",
        {
          language: "python",
          code: `ages = {"Hana": 24, "Imran": 31, "Chloe": 19}

for name, age in ages.items():
    if age >= 21:
        print(f"{name} is {age}")`,
          prints: `Hana is 24
Imran is 31`,
        },
        "A loop directly over the dictionary, `for name in ages:`, gives you only the keys.",
      ],
    },
    {
      title: "Count with a dictionary",
      content: [
        "Now everything from this course comes together: a list, a loop, a function and a dictionary. The function counts how often each word appears.",
        {
          language: "python",
          code: `def count_words(text):
    counts = {}
    for word in text.split():
        counts[word] = counts.get(word, 0) + 1
    return counts

print(count_words("tea milk tea sugar tea"))`,
          prints: "{'tea': 3, 'milk': 1, 'sugar': 1}",
        },
        "`split` cuts a text at its spaces and gives you a list of words. For each word, `get` reads how often it was there so far, and 0 for a new one. Then the program writes the number back, one higher.",
        "You will use this idea again and again. Many problems on the practice page become easy as soon as you know what to count or what to remember in a dictionary.",
      ],
    },
  ],
  practice: ["two-sum"],
  quiz: [
    {
      prompt: "What does this program print?",
      code: {
        language: "python",
        text: `votes = {"red": 2, "blue": 3}
votes["red"] = votes["red"] + 5
print(votes["red"])`,
      },
      options: [
        { text: "2", why: "That was the value at the start. The second line replaces it." },
        { text: "5", why: "The second line adds 5 to what was there and does not start at zero." },
        { text: "7", isRight: true, why: "The program reads 2, adds 5 and writes the result back to the same key." },
      ],
    },
    {
      prompt: "What does this program print?",
      code: {
        language: "python",
        text: `counts = {}
for letter in "noon":
    counts[letter] = counts.get(letter, 0) + 1
print(counts["o"])`,
      },
      options: [
        { text: "2", isRight: true, why: "The loop meets the letter o twice. The first time `get` gives 0, the second time 1." },
        { text: "4", why: "That is the number of all letters. Each letter has a count of its own." },
        { text: "1", why: "`get` gives 0 only the first time. After that it reads the number that is there." },
      ],
    },
    {
      prompt: "You want the price of \"pen\" from the dictionary `prices`, or 0 when it is not there. Which one works?",
      options: [
        { text: "`prices[\"pen\"]`", why: "It stops with a KeyError when the key is missing." },
        { text: "`prices.get(\"pen\", 0)`", isRight: true, why: "`get` gives back the second value when it cannot find the key." },
        { text: "`\"pen\" in prices`", why: "This only tells you whether the key is there, with `True` or `False`." },
      ],
    },
  ],
};
