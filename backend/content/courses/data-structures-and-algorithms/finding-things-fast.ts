import type { Lesson } from "../course.ts";

export const findingThingsFast: Lesson = {
  slug: "finding-things-fast",
  title: "Finding things fast",
  summary: "See why dictionaries and sets find a value at once, and use them to get rid of a loop.",
  sections: [
    {
      title: "A place that you can calculate",
      content: [
        "In a list, you have to search. A dictionary calculates where a key belongs, and looks only there. The calculation is called a **hash**. Here is a very simple one: add up the numbers of all letters and keep the rest after dividing by the number of places.",
        {
          language: "python",
          code: `def place_of(word, places):
    return sum(ord(letter) for letter in word) % places

for word in ["tea", "milk", "eat"]:
    print(word, "belongs to place", place_of(word, 8))`,
          prints: `tea belongs to place 2
milk belongs to place 5
eat belongs to place 2`,
        },
        "Two words want the same place here. This is called a collision. A dictionary knows what to do then: it looks a little further. With a good hash, that happens rarely. The one of Python also cares about the order of the letters, so \"tea\" and \"eat\" get different numbers.",
        "So reading, writing and `in` are `O(1)` on average for dictionaries and sets, however many keys they have. In the worst case, when all keys want the same place, it is a walk through all of them.",
      ],
    },
    {
      title: "Remember what you have seen",
      content: [
        "A **set** is like a dictionary with keys only. It answers one question very fast: is this value there already? With it, one walk through the data is often enough.",
        {
          language: "python",
          code: `def first_repeat(words):
    seen = set()
    for word in words:
        if word in seen:
            return word
        seen.add(word)
    return None

print(first_repeat(["bus", "train", "boat", "train", "bus"]))
print(first_repeat(["bus", "train"]))`,
          prints: `train
None`,
        },
        "Without the set, each word would have to be compared with all words before it. That is a loop inside a loop, `O(n²)`. With the set it is `O(n)`. You pay for it with memory, because every word is kept a second time.",
        "The order of the lines matters. Ask first and add afterwards. Otherwise each word would find itself.",
      ],
    },
    {
      title: "Choose a key that groups",
      content: [
        "Often the hard part is to find a good key. You want to put words together that have the same letters, like \"listen\" and \"silent\". Comparing each word with all others is slow. But if you sort the letters of a word, all words of a group get the same key.",
        {
          language: "python",
          code: `groups = {}
for word in ["listen", "bread", "silent", "beard", "enlist"]:
    key = "".join(sorted(word))
    groups.setdefault(key, []).append(word)

for key, words in groups.items():
    print(key, words)`,
          prints: `eilnst ['listen', 'silent', 'enlist']
abder ['bread', 'beard']`,
        },
        "`setdefault` gives back the list of this key. If there is none yet, it puts an empty one there first.",
        "Ask yourself the same question for other data: what do all members of a group have in common, and can I calculate it from one of them alone?",
      ],
    },
    {
      title: "What can be a key",
      content: [
        "The place follows from the key. So a key must never change, or nobody would find it again. Text, numbers and tuples are fine. A list can change, and Python refuses it. \"Unhashable\" means that it cannot calculate a place for it:",
        {
          language: "python",
          code: `seats = {}
seats[["row 3", 7]] = "Mina"`,
          fails: `TypeError: cannot use 'list' as a dict key (unhashable type: 'list')`,
        },
        "With round brackets you get a tuple, which cannot change:",
        {
          language: "python",
          code: `seats = {}
seats[("row 3", 7)] = "Mina"
print(seats[("row 3", 7)])
print(("row 3", 8) in seats)`,
          prints: `Mina
False`,
        },
        "Dictionaries are not always the answer. They cannot tell you the smallest key, or all keys between 10 and 20, without looking at every one. For such questions, keep your data in order. That is the next lesson.",
      ],
    },
  ],
  practice: ["two-sum", "recent-items-cache"],
  quiz: [
    {
      prompt: "What does this program print?",
      code: {
        language: "python",
        text: `seen = set()
count = 0
for number in [4, 7, 4, 4, 9]:
    if number in seen:
        count += 1
    seen.add(number)
print(count)`,
      },
      options: [
        { text: "2", isRight: true, why: "The second and the third 4 are in the set already. The first one is not." },
        { text: "3", why: "There are three 4s, but the first one is new when the loop reaches it." },
        { text: "1", why: "Only one number repeats, but it repeats twice, and each time counts." },
      ],
    },
    {
      prompt: "Which of these is slow for a dictionary with a million keys?",
      options: [
        { text: "Ask if a certain key is there", why: "The dictionary calculates the place of the key and looks only there." },
        { text: "Change the value of a key", why: "Finding the place takes one short calculation, and then the value is replaced." },
        { text: "Find the smallest key", isRight: true, why: "The places say nothing about the size of the keys, so every key has to be looked at." },
      ],
    },
    {
      prompt: "You replace a list by a set, and a loop with `in` gets much faster. What do you pay for it?",
      options: [
        { text: "The result can be wrong when two keys want the same place", why: "A collision only takes a little longer. Python still compares the keys themselves." },
        { text: "More memory, because the values are kept in another structure", isRight: true, why: "A set needs its own places in memory. You trade space for time." },
        { text: "Nothing, a set is always better", why: "A set has no positions and keeps each value only once, and it needs memory of its own." },
      ],
    },
  ],
};
