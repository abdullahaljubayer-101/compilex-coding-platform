import type { Lesson } from "../course.ts";

export const learningInSmallSteps: Lesson = {
  slug: "learning-in-small-steps",
  title: "Learning in small steps",
  summary: "Improve a model a little at a time until it fits, the way that big models learn too.",
  sections: [
    {
      title: "Which way is down?",
      content: [
        "For a line, there is a formula for the best parameters. For most models, there is none. But there is another way that works for many of them: begin anywhere, and improve step by step.",
        "Imagine that you stand on a hill in thick fog and want to go down. You cannot see the valley, but you feel which way the ground falls. So you make a small step in this direction, and ask again.",
        "Here, the hill is the error. This model has only one parameter, `slope`, and we try the values around it:",
        {
          language: "python",
          code: `points = [(1, 3), (2, 6), (3, 9)]

def error(slope):
    return sum((slope * x - y) ** 2 for x, y in points) / len(points)

for slope in [0, 1, 2, 3, 4, 5]:
    print(slope, round(error(slope), 2))`,
          prints: `0 42.0
1 18.67
2 4.67
3 0.0
4 4.67
5 18.67`,
        },
        "The error falls until 3 and then rises again. At 0 we should go up with the slope, and at 5 we should go down.",
      ],
    },
    {
      title: "The gradient",
      content: [
        "A little math tells us the direction without trying: the **gradient**. It says how fast the error rises when the parameter gets bigger. If it is positive, make the parameter smaller. If it is negative, make it bigger.",
        "For the mean squared error, it is the average of `2 * mistake * x`. We go a small part of it in the other direction, again and again. This is **gradient descent**.",
        {
          language: "python",
          code: `points = [(1, 3), (2, 6), (3, 9)]
rate = 0.05
slope = 0.0

for step in range(1, 9):
    gradient = sum(2 * (slope * x - y) * x for x, y in points) / len(points)
    slope -= rate * gradient
    print(step, round(slope, 3))`,
          prints: `1 1.4
2 2.147
3 2.545
4 2.757
5 2.871
6 2.931
7 2.963
8 2.98`,
        },
        "The first steps are big, because the hill is steep there. Near the best value, the gradient gets small, and so do the steps. Nobody told the program that the answer is 3.",
      ],
    },
    {
      title: "Too small, too big",
      content: [
        "The number `rate` is the **learning rate**. You choose it, and it matters a lot. If it is too small, the program needs very many steps. If it is too big, each step jumps over the valley and lands higher on the other side.",
        {
          language: "python",
          code: `points = [(1, 3), (2, 6), (3, 9)]

def learn(rate, steps):
    slope = 0.0
    for _ in range(steps):
        gradient = sum(2 * (slope * x - y) * x for x, y in points) / len(points)
        slope -= rate * gradient
    return round(slope, 2)

for rate in [0.001, 0.05, 0.25]:
    print(rate, learn(rate, 10))`,
          prints: `0.001 0.27
0.05 2.99
0.25 -50.27`,
        },
        "The first one is still on its way. The second one has arrived. The third one is further away than at the beginning, and gets worse with every step. When the error of a model grows while it learns, try a smaller rate first.",
      ],
    },
    {
      title: "Two parameters, the same idea",
      content: [
        "Now the flats from the lesson before, with a base and a price per meter. Each parameter has a gradient of its own, and both move in every step. We count the size from the middle and in tens of meters, because small numbers make the steps easier.",
        {
          language: "python",
          code: `flats = [(30, 18), (45, 24), (60, 33), (75, 38), (90, 47)]
points = [((size - 60) / 10, rent) for size, rent in flats]

middle, per_ten = 0.0, 0.0
for step in range(200):
    mistakes = [(middle + per_ten * x - y, x) for x, y in points]
    middle -= 0.1 * sum(2 * mistake for mistake, _ in mistakes) / len(points)
    per_ten -= 0.1 * sum(2 * mistake * x for mistake, x in mistakes) / len(points)

print(f"a flat with 60 m2: {middle:.1f}")
print(f"every 10 m2 more: {per_ten:.1f}")`,
          prints: `a flat with 60 m2: 32.0
every 10 m2 more: 4.8`,
        },
        "The formula gave the same result: 3.2 + 0.48 * 60 is 32, and 0.48 for one meter is 4.8 for ten. The small steps have found it without the formula.",
        "Big models learn with the same idea. They have many more parameters, and clever ways to calculate all gradients at once. But in the end, each parameter goes a little bit downhill, many times.",
      ],
    },
  ],
  quiz: [
    {
      prompt: "The gradient of a parameter is positive. What does gradient descent do with the parameter?",
      options: [
        { text: "It makes it smaller", isRight: true, why: "A positive gradient means that the error rises when the parameter grows. So the way down is the other direction." },
        { text: "It makes it bigger", why: "That would go up the hill, and the error would grow." },
        { text: "It leaves it as it is", why: "Only a gradient of 0 means that there is nothing to do." },
      ],
    },
    {
      prompt: "What does this program print?",
      code: {
        language: "python",
        text: `value = 10.0
for step in range(3):
    gradient = 2 * value
    value -= 0.25 * gradient
print(value)`,
      },
      options: [
        { text: "2.5", why: "That is the value after two steps. The loop runs three times." },
        { text: "0.0", why: "Each step takes half of what is left, so the value gets close to 0 but does not reach it." },
        { text: "1.25", isRight: true, why: "Each step takes away half: 5, then 2.5, then 1.25." },
      ],
    },
    {
      prompt: "The error of your model gets bigger with every step. What do you try first?",
      options: [
        { text: "More steps", why: "If each step makes it worse, more of them make it much worse." },
        { text: "A smaller learning rate", isRight: true, why: "The steps are probably so big that they jump over the valley." },
        { text: "A bigger learning rate", why: "Then the steps jump even further over the valley." },
      ],
    },
  ],
};
