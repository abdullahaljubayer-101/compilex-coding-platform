import type { Lesson } from "../course.ts";

export const didItReallyLearn: Lesson = {
  slug: "did-it-really-learn",
  title: "Did it really learn?",
  summary: "Test a model with examples that it has never seen, and find out if it only knows them by heart.",
  sections: [
    {
      title: "Perfect, and still useless",
      content: [
        "A student who learns the answers of last year by heart gets every one of them right, and fails with new questions. A program can do the same.",
        {
          language: "python",
          code: `train = {1: 3.1, 2: 4.6, 3: 7.4, 4: 8.7, 5: 11.3, 6: 12.8}

def by_heart(x):
    return train.get(x, "no idea")

print([by_heart(x) == y for x, y in train.items()])
print(by_heart(3.5))`,
          prints: `[True, True, True, True, True, True]
no idea`,
        },
        "On the examples that it knows, this model makes no mistake at all. So the error on the training data does not tell you if a model has learned something.",
      ],
    },
    {
      title: "Keep some examples back",
      content: [
        "The way out is simple. Before you begin, put some examples aside. This is the **test data**. The model never sees it while it learns. Afterwards, you ask only about these.",
        "We compare three models: the nearest neighbor, a straight line, and one that always says the average.",
        {
          language: "python",
          code: `train = [(1, 3.1), (2, 4.6), (3, 7.4), (4, 8.7), (5, 11.3), (6, 12.8)]
test = [(1.6, 4.3), (2.4, 5.7), (3.5, 8.1), (4.4, 9.7), (5.6, 12.1)]

mean_x = sum(x for x, _ in train) / len(train)
mean_y = sum(y for _, y in train) / len(train)
slope = sum((x - mean_x) * (y - mean_y) for x, y in train) / sum((x - mean_x) ** 2 for x, _ in train)

models = {
    "nearest": lambda x: min(train, key=lambda point: abs(point[0] - x))[1],
    "line": lambda x: mean_y + slope * (x - mean_x),
    "average": lambda x: mean_y,
}

def mistake(model, data):
    return sum(abs(model(x) - y) for x, y in data) / len(data)

for name, model in models.items():
    print(f"{name}: train {mistake(model, train):.2f}, test {mistake(model, test):.2f}")`,
          prints: `nearest: train 0.00, test 0.76
line: train 0.28, test 0.09
average: train 2.95, test 2.38`,
        },
        "The nearest neighbor is perfect on the training data and much worse on the test data. It has learned every small wobble of the examples as if it were a rule. This is called **overfitting**.",
        "The line makes small mistakes everywhere. On new data it is the best one, and that is what counts.",
      ],
    },
    {
      title: "Better than what?",
      content: [
        "The third model looks silly, but it is very useful. It is a **baseline**: the result that you get without learning anything. An error of 0.76 says little by itself. Compared with 2.38 for the average, you know that the nearest neighbor has learned something real.",
        "Always calculate a baseline first. Sometimes a big and slow model is hardly better than \"the same as yesterday\", and then you do not need it.",
      ],
    },
    {
      title: "Do not peek",
      content: [
        "You often want to try several settings, for example how many neighbors to ask. If you choose the one that is best on the test data, the test data has helped you to choose. Then its result is too good, and nobody knows how the model does on really new data.",
        "So make three parts: one to learn, one to choose, and one for the very end. The part for choosing is called **validation data**.",
        {
          language: "python",
          code: `# Nearly a line, but every value is a little too high or too low
points = [(x, 2 * x + (3 * x) % 7 - 3) for x in range(24)]
train = [point for point in points if point[0] % 3 == 0]
choose = [point for point in points if point[0] % 3 == 1]
last = [point for point in points if point[0] % 3 == 2]

def guess(x, count):
    nearest = sorted(train, key=lambda point: abs(point[0] - x))[:count]
    return sum(y for _, y in nearest) / count

def mistake(count, data):
    return sum(abs(guess(x, count) - y) for x, y in data) / len(data)

results = {count: round(mistake(count, choose), 2) for count in [1, 2, 3, 4]}
print(results)
best = min(results, key=results.get)
print("best number of neighbors:", best)
print("on the last part:", round(mistake(best, last), 2))`,
          prints: `{1: 3.88, 2: 2.56, 3: 3.33, 4: 4.22}
best number of neighbors: 2
on the last part: 3.19`,
        },
        "Two neighbors are best here. The last line is the honest result, and it is worse than 2.56. That is normal, because we chose the number that looked best. Look at the last part once, and do not go back to change something because of it.",
        "One more trap: if two examples are nearly the same, like two photos of one person taken a second apart, put them into the same part. Otherwise the model has seen the test after all.",
      ],
    },
  ],
  quiz: [
    {
      prompt: "A model has an error of 0 on the training data and a big error on the test data. What has happened?",
      options: [
        { text: "It is overfitting: it knows the examples by heart", isRight: true, why: "It repeats what it has seen, with every wobble, and has found no rule that works for new data." },
        { text: "It needs a baseline", why: "A baseline tells you how good a result is. It does not explain why new data is so much harder." },
        { text: "The test data is wrong", why: "That can happen, but a perfect result on known examples together with a bad one on new ones is typical for learning by heart." },
      ],
    },
    {
      prompt: "What is the test data for?",
      options: [
        { text: "To give the model more to learn from", why: "Then it would be training data, and nothing would be left for an honest test." },
        { text: "To choose the best settings", why: "That is the job of the validation data. If the test data helps to choose, its result is too good." },
        { text: "To see how the model does with examples that it does not know", isRight: true, why: "Only unknown examples show if the model is useful for new questions." },
      ],
    },
    {
      prompt: "What does this program print?",
      code: {
        language: "python",
        text: `train = [2, 4, 6]
test = [3, 9]
average = sum(train) / len(train)
print(sum(abs(average - value) for value in test) / len(test))`,
      },
      options: [
        { text: "2.0", why: "The two mistakes are 1 and 5. Their average is not 2." },
        { text: "3.0", isRight: true, why: "The average of the training data is 4. The mistakes are 1 and 5, and their average is 3." },
        { text: "6.0", why: "That is the sum of both mistakes. The program divides it by 2." },
      ],
    },
  ],
};
