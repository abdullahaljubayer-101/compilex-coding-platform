import type { Lesson } from "../course.ts";

export const learningFromExamples: Lesson = {
  slug: "learning-from-examples",
  title: "Learning from examples",
  summary: "Let a program name a fruit without writing one rule about fruit.",
  sections: [
    {
      title: "Rules or examples",
      content: [
        "In a normal program, you write the rules. For some questions, nobody can write them down well. What exactly makes a photo show a cat? In **machine learning**, you give the program examples with the right answers, and it uses them to answer new questions.",
        "We begin with a small table. For each fruit, we know its weight in grams, its length in centimeters and its name. The numbers in this course are made up, so you can check them in your head.",
        {
          language: "python",
          code: `fruits = [
    (150, 7, "apple"), (170, 8, "apple"), (160, 7, "apple"),
    (110, 18, "banana"), (130, 20, "banana"), (120, 19, "banana"),
]

for weight, length, name in fruits:
    print(f"{weight} g, {length} cm: {name}")`,
          prints: `150 g, 7 cm: apple
170 g, 8 cm: apple
160 g, 7 cm: apple
110 g, 18 cm: banana
130 g, 20 cm: banana
120 g, 19 cm: banana`,
        },
        "The numbers that describe a fruit are its **features**. The answer that we want is its **label**. Everything together is the **training data**.",
      ],
    },
    {
      title: "Ask the nearest one",
      content: [
        "Now a fruit without a name arrives. The simplest idea is a good one: look for the known fruit that is most like it, and take its name. \"Most like it\" means the smallest distance between the numbers. This method is called **nearest neighbor**.",
        {
          language: "python",
          code: `fruits = [
    (150, 7, "apple"), (170, 8, "apple"), (160, 7, "apple"),
    (110, 18, "banana"), (130, 20, "banana"), (120, 19, "banana"),
]

def distance(one, other):
    return ((one[0] - other[0]) ** 2 + (one[1] - other[1]) ** 2) ** 0.5

def guess(fruit):
    nearest = min(fruits, key=lambda known: distance(known, fruit))
    return nearest[2]

print(guess((155, 8)))
print(guess((118, 17)))`,
          prints: `apple
banana`,
        },
        "There is no line about apples or bananas in `guess`. With other examples, the same code could tell letters from numbers, or a healthy leaf from a sick one.",
        "But look at what it always does: it answers. If you give it a melon, it says \"apple\" or \"banana\", because it knows nothing else.",
      ],
    },
    {
      title: "Ask several, and let them vote",
      content: [
        "Examples can be wrong. Somebody wrote \"apple\" next to a banana of 126 grams, and now every fruit near it gets the wrong name. So ask several neighbors, and take the answer that most of them give. To keep it short, we only look at the weight here.",
        {
          language: "python",
          code: `from collections import Counter

known = [
    (150, "apple"), (160, "apple"), (170, "apple"),
    (110, "banana"), (120, "banana"), (130, "banana"),
    (126, "apple"),
]

def guess(weight, count):
    nearest = sorted(known, key=lambda fruit: abs(fruit[0] - weight))[:count]
    votes = Counter(name for _, name in nearest)
    return votes.most_common(1)[0][0]

print("1 neighbor:", guess(125, 1))
print("3 neighbors:", guess(125, 3))`,
          prints: `1 neighbor: apple
3 neighbors: banana`,
        },
        "More neighbors are not always better. If you ask all seven, every fruit gets the same answer, whatever it weighs. You will see later how to find a good number.",
      ],
    },
    {
      title: "Numbers of different sizes",
      content: [
        "Here is a small apple: 115 grams and 7 centimeters. Its length says \"apple\" very clearly. But a difference of 35 grams is a big number, and a difference of 11 centimeters is a small one. So the weight decides almost alone, and the answer is wrong.",
        "The way out is to bring all features to the same size first, for example from 0 for the smallest value to 1 for the biggest one:",
        {
          language: "python",
          code: `fruits = [
    (150, 7, "apple"), (170, 8, "apple"), (160, 7, "apple"),
    (110, 18, "banana"), (130, 20, "banana"), (120, 19, "banana"),
]

def as_they_are(fruit):
    return fruit[0], fruit[1]

def scaled(fruit):
    return (fruit[0] - 110) / (170 - 110), (fruit[1] - 7) / (20 - 7)

def guess(fruit, prepare):
    x, y = prepare(fruit)
    def distance(known):
        a, b = prepare(known)
        return ((a - x) ** 2 + (b - y) ** 2) ** 0.5
    return min(fruits, key=distance)[2]

print(guess((115, 7), as_they_are))
print(guess((115, 7), scaled))`,
          prints: `banana
apple`,
        },
        "Remember this when a program with real data gives strange answers. Often nothing is wrong with the method. One feature is only louder than the others.",
      ],
    },
  ],
  practice: ["top-k-numbers"],
  quiz: [
    {
      prompt: "You want to predict if a plant needs water, from the temperature and from how dry the soil is. What is the label?",
      options: [
        { text: "The temperature", why: "That is a feature. It describes the plant's situation, and the program uses it to find the answer." },
        { text: "The list of all plants", why: "That is the training data, with the features and the labels together." },
        { text: "If the plant needs water", isRight: true, why: "The label is the answer that you want to know for a new plant." },
      ],
    },
    {
      prompt: "What does this program print?",
      code: {
        language: "python",
        text: `known = [(10, "small"), (12, "small"), (20, "big")]

def guess(size):
    nearest = min(known, key=lambda entry: abs(entry[0] - size))
    return nearest[1]

print(guess(17), guess(1000))`,
      },
      options: [
        { text: "big big", isRight: true, why: "20 is nearer to 17 than 12 is. And for 1000, the 20 is still the nearest one that it knows." },
        { text: "small big", why: "From 17, it is 3 to 20 and 5 to 12. So the nearest example is \"big\"." },
        { text: "big None", why: "The program always finds a nearest example, however far away it is." },
      ],
    },
    {
      prompt: "Why do we ask three neighbors and not only one?",
      options: [
        { text: "Three neighbors make the program faster", why: "It has to do a little more work, not less." },
        { text: "One wrong example cannot decide alone any more", isRight: true, why: "The two others can outvote it, as long as most examples are right." },
        { text: "With three neighbors, the answer is always right", why: "It is still a guess. All three can be wrong, or far away." },
      ],
    },
  ],
};
