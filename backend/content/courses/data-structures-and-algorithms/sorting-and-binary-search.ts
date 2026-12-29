import type { Lesson } from "../course.ts";

export const sortingAndBinarySearch: Lesson = {
  slug: "sorting-and-binary-search",
  title: "Sorting and binary search",
  summary: "Bring data into order, find a value among a million with 20 looks, and get the best few without sorting all.",
  sections: [
    {
      title: "Sort by what matters",
      content: [
        "Python sorts very well, in `O(n log n)`. Your part is to say what to sort by. The `key` is a function that gets one value and gives back what Python shall compare.",
        {
          language: "python",
          code: `trips = [("Sylhet", 240), ("Khulna", 200), ("Bogura", 200), ("Dhaka", 0)]

by_distance = sorted(trips, key=lambda trip: trip[1])
print([name for name, distance in by_distance])

by_both = sorted(trips, key=lambda trip: (-trip[1], trip[0]))
print([name for name, distance in by_both])`,
          prints: `['Dhaka', 'Khulna', 'Bogura', 'Sylhet']
['Sylhet', 'Bogura', 'Khulna', 'Dhaka']`,
        },
        "In the first list, Khulna stays before Bogura, because both have the same distance and Khulna came first. Such a sort is called **stable**. In the second one, the key is a tuple: the longest trip first, and the name decides between equal ones. The minus sign turns the order of the numbers around.",
        "Sorting is often the first step of a good solution. In a sorted list, equal values are neighbors, and the smallest and the biggest one stand at the ends.",
      ],
    },
    {
      title: "Throw away half of the list",
      content: [
        "In a sorted list, one look at the middle tells you which half you can forget. Then you look at the middle of what is left. This is **binary search**.",
        {
          language: "python",
          code: `def find(values, wanted):
    low, high, looks = 0, len(values) - 1, 0
    while low <= high:
        middle = (low + high) // 2
        looks += 1
        if values[middle] == wanted:
            return middle, looks
        if values[middle] < wanted:
            low = middle + 1
        else:
            high = middle - 1
    return None, looks

even_numbers = list(range(0, 2000000, 2))
print(find(even_numbers, 77778))
print(find(even_numbers, 77777))`,
          prints: `(38889, 20)
(None, 20)`,
        },
        "The list has a million values, and 20 looks are always enough to find a number, or to know that it is not there. Twice as many values need only one more look: that is `O(log n)`.",
        "Two mistakes are easy to make here. With `low < high`, the last value that is left is never looked at. And without `+ 1` and `- 1`, the loop can stay at the same place for ever.",
      ],
    },
    {
      title: "Let Python search",
      content: [
        "You do not have to write this yourself every time. The module `bisect` finds the place at which a value belongs. That also answers questions like \"how many are below 25?\".",
        {
          language: "python",
          code: `from bisect import bisect_left, bisect_right

ages = sorted([31, 18, 25, 40, 25, 52])
print(ages)
print("below 25:", bisect_left(ages, 25))
print("25 or below:", bisect_right(ages, 25))
print("exactly 25:", bisect_right(ages, 25) - bisect_left(ages, 25))`,
          prints: `[18, 25, 25, 31, 40, 52]
below 25: 1
25 or below: 3
exactly 25: 2`,
        },
        "Sorting costs more than one search. If you look for a single value, walk through the list. Sorting pays off when you ask many questions about the same data.",
      ],
    },
    {
      title: "Only the best few",
      content: [
        "Sometimes you want the three highest scores of a long list. Sorting everything works, but does too much. A **heap** is a list with one promise: the smallest value is always in front. Adding a value and taking out the smallest one are both `O(log n)`.",
        "So keep a small heap with the best values so far. The weakest of them stands in front, and leaves when something better comes.",
        {
          language: "python",
          code: `import heapq

best = []
for score in [55, 91, 12, 78, 83, 60, 95]:
    heapq.heappush(best, score)
    if len(best) > 3:
        out = heapq.heappop(best)
        print(score, "comes,", out, "goes")

print(sorted(best, reverse=True))`,
          prints: `78 comes, 12 goes
83 comes, 55 goes
60 comes, 60 goes
95 comes, 78 goes
[95, 91, 83]`,
        },
        "The heap never holds more than four values. For a million scores, that is a much shorter way than sorting all of them. `heapq.nlargest(3, scores)` does the same in one line.",
      ],
    },
  ],
  practice: ["meeting-rooms", "three-sum", "top-k-numbers"],
  watch: ["merge-sort", "quick-sort", "binary-search"],
  quiz: [
    {
      prompt: "What does this program print?",
      code: {
        language: "python",
        text: `words = ["pear", "fig", "apple", "kiwi"]
print(sorted(words, key=len)[1])`,
      },
      options: [
        { text: "fig", why: "It is the shortest word, so it stands at position 0. The program prints position 1." },
        { text: "kiwi", why: "It is as long as \"pear\", but \"pear\" came first in the list, and equal keys keep their order." },
        { text: "pear", isRight: true, why: "\"pear\" and \"kiwi\" have the same length. The sort is stable, so the one that came first stays first." },
      ],
    },
    {
      prompt: "A sorted list has 1,000 values, and binary search needs at most 10 looks. How many does it need for 2,000 values?",
      options: [
        { text: "At most 11", isRight: true, why: "The first look throws away half of the list, and 1,000 values are left." },
        { text: "At most 20", why: "That would be a walk that grows with the data. Here, one look removes half of it." },
        { text: "At most 100", why: "That is 10 * 10. The number of looks grows much more slowly." },
      ],
    },
    {
      prompt: "You have a list that is not sorted, and you want to know once if it holds the number 7. What is best?",
      options: [
        { text: "Use binary search on the list as it is", why: "The list is not in order, so a look at the middle does not tell which half can go." },
        { text: "Walk through the list", isRight: true, why: "One walk is `O(n)`. Sorting first would take longer than that." },
        { text: "Sort the list and then use binary search", why: "This gives the right answer, but sorting alone takes longer than one walk." },
      ],
    },
  ],
};
