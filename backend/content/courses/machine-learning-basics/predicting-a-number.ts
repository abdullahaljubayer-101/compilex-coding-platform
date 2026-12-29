import type { Lesson } from "../course.ts";

export const predictingANumber: Lesson = {
  slug: "predicting-a-number",
  title: "Predicting a number",
  summary: "Put a line through some points, measure how wrong it is, and calculate the best one.",
  sections: [
    {
      title: "A line as a guess",
      content: [
        "Now the answer is not a name but a number. We know the size and the rent of five flats, and want to guess the rent of another one. Bigger flats cost more, so we try a straight line: a base price, and the same amount for each square meter.",
        {
          language: "python",
          code: `# Size in square meters, rent in thousand taka
flats = [(30, 18), (45, 24), (60, 33), (75, 38), (90, 47)]

def rent(size):
    return 5 + 0.4 * size

for size, real in flats:
    print(size, "m2: guess", rent(size), "real", real)`,
          prints: `30 m2: guess 17.0 real 18
45 m2: guess 23.0 real 24
60 m2: guess 29.0 real 33
75 m2: guess 35.0 real 38
90 m2: guess 41.0 real 47`,
        },
        "The line is a **model**: a simple picture of how the world works. It has two numbers that we can turn, 5 and 0.4. They are called **parameters**. Learning means to find good values for them.",
      ],
    },
    {
      title: "How wrong is it?",
      content: [
        "To compare two lines, we need one number that says how wrong a line is. Take the difference between guess and real value for each flat, square it, and calculate the average. This is the **mean squared error**.",
        {
          language: "python",
          code: `flats = [(30, 18), (45, 24), (60, 33), (75, 38), (90, 47)]

def error(base, per_meter):
    squares = [(base + per_meter * size - real) ** 2 for size, real in flats]
    return sum(squares) / len(squares)

print(round(error(5, 0.4), 2))
print(round(error(0, 0.5), 2))
print(round(error(3, 0.5), 2))`,
          prints: `12.6
4.9
1.9`,
        },
        "Why square? Without it, a guess that is 5 too high and one that is 5 too low would add up to 0, and the line would look perfect. The square also makes one big mistake count more than many small ones.",
      ],
    },
    {
      title: "The best line",
      content: [
        "For a straight line, you do not have to try. There is a formula for the one with the smallest mean squared error. It looks at how size and rent move away from their averages together.",
        {
          language: "python",
          code: `flats = [(30, 18), (45, 24), (60, 33), (75, 38), (90, 47)]

average_size = sum(size for size, _ in flats) / len(flats)
average_rent = sum(real for _, real in flats) / len(flats)

together = sum((size - average_size) * (real - average_rent) for size, real in flats)
alone = sum((size - average_size) ** 2 for size, _ in flats)

per_meter = together / alone
base = average_rent - per_meter * average_size
print(f"rent = {base:.1f} + {per_meter:.2f} * size")
print(f"a flat with 70 m2: {base + per_meter * 70:.1f}")

squares = [(base + per_meter * size - real) ** 2 for size, real in flats]
print("error:", round(sum(squares) / len(squares), 2))`,
          prints: `rent = 3.2 + 0.48 * size
a flat with 70 m2: 36.8
error: 0.72`,
        },
        "This is called **linear regression**. The error is smaller than for all lines that we have tried, but it is not 0. No straight line goes through all five points, and that is fine. Two flats of the same size can have different rents, because the size is not everything.",
      ],
    },
    {
      title: "What the line does not know",
      content: [
        "Our examples go from 30 to 90 square meters. The formula gives an answer for every number, but outside of this range nothing supports it.",
        {
          language: "python",
          code: `def rent(size):
    return 3.2 + 0.48 * size

for size in [60, 0, 1000]:
    print(size, "m2:", round(rent(size), 1))`,
          prints: `60 m2: 32.0
0 m2: 3.2
1000 m2: 483.2`,
        },
        "A flat with no size does not cost 3,200 taka, and a hall with 1,000 square meters is another kind of building. The line cannot tell you that. You have to know it.",
        "The line also does not say why something happens. Size and rent go up together in our table. That alone does not prove that one is the reason for the other.",
      ],
    },
  ],
  quiz: [
    {
      prompt: "What does this program print?",
      code: {
        language: "python",
        text: `points = [(1, 3), (2, 5)]

def error(slope):
    return sum((slope * x - y) ** 2 for x, y in points) / len(points)

print(error(2))`,
      },
      options: [
        { text: "0.0", why: "The line would have to go through both points. It gives 2 and 4, and the real values are 3 and 5." },
        { text: "1.0", isRight: true, why: "Both guesses are 1 too low. The squares are 1 and 1, and their average is 1." },
        { text: "2.0", why: "That is the sum of the squares. The function divides it by the number of points." },
      ],
    },
    {
      prompt: "Why do we square the differences before we add them?",
      options: [
        { text: "So that mistakes in both directions do not cancel each other out", isRight: true, why: "A square is never negative, so every mistake makes the error bigger." },
        { text: "So that the error becomes 0 for the best line", why: "The best line has the smallest error. It is 0 only when all points lie exactly on it." },
        { text: "So that the numbers are easier to read", why: "They are harder to read, because the unit is squared too." },
      ],
    },
    {
      prompt: "Your line was learned from flats between 30 and 90 square meters. What do you do with its answer for 400 square meters?",
      options: [
        { text: "Trust it, because the formula works for every number", why: "The formula always gives a number. That does not make it true so far away from all examples." },
        { text: "Double it, because the flat is much bigger", why: "The line already counts the size. Another guess on top of it does not help." },
        { text: "Doubt it, because no example is anywhere near", isRight: true, why: "Between the examples, the line is supported by data. Far outside, it is only a hope." },
      ],
    },
  ],
};
