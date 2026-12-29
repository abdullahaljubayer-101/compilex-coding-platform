import type { Lesson } from "../course.ts";

export const whenAGoodNumberLies: Lesson = {
  slug: "when-a-good-number-lies",
  title: "When a good number lies",
  summary: "Look behind \"99 percent right\", and see who pays for the mistakes of a model.",
  sections: [
    {
      title: "99 percent right, and good for nothing",
      content: [
        "You build a filter for spam. Of 1,000 messages, only 10 are spam. This filter is right in 99 of 100 cases:",
        {
          language: "python",
          code: `messages = ["spam"] * 10 + ["fine"] * 990

def filter_message(message):
    return "fine"

right = sum(filter_message(message) == message for message in messages)
print(f"{right / len(messages):.0%} right")
print("spam found:", sum(filter_message(message) == "spam" for message in messages))`,
          prints: `99% right
spam found: 0`,
        },
        "It says \"fine\" to everything and finds nothing. The share of right answers is called **accuracy**. When one answer is much more common than the other, accuracy says very little.",
      ],
    },
    {
      title: "Two kinds of mistakes",
      content: [
        "So we count the mistakes separately. A model can raise a false alarm, or it can miss something. Two numbers describe this:",
        "- **Precision**: of everything that the model has marked, how much was right?",
        "- **Recall**: of everything that it should have found, how much did it find?",
        {
          language: "python",
          code: `# For each message: is it spam, and does the filter say so?
results = [(True, True)] * 8 + [(True, False)] * 2 + [(False, True)] * 4 + [(False, False)] * 986

hits = sum(is_spam and marked for is_spam, marked in results)
false_alarms = sum(marked and not is_spam for is_spam, marked in results)
missed = sum(is_spam and not marked for is_spam, marked in results)

print("hits", hits, "- false alarms", false_alarms, "- missed", missed)
print(f"precision {hits / (hits + false_alarms):.0%}")
print(f"recall {hits / (hits + missed):.0%}")`,
          prints: `hits 8 - false alarms 4 - missed 2
precision 67%
recall 80%`,
        },
        "Now you can see what the filter does. It finds 8 of 10 spam messages, but one in three marked messages was fine.",
      ],
    },
    {
      title: "You have to choose",
      content: [
        "Most models do not say yes or no. They give a score, and you decide from which score on something counts as a yes. This border is called the **threshold**.",
        {
          language: "python",
          code: `# A score from the model, and the truth
messages = [
    (0.95, True), (0.90, True), (0.80, False), (0.70, True), (0.60, True),
    (0.40, False), (0.35, True), (0.30, False), (0.20, False), (0.10, False),
]
all_spam = sum(is_spam for _, is_spam in messages)

for threshold in [0.85, 0.5, 0.25]:
    marked = [is_spam for score, is_spam in messages if score >= threshold]
    print(f"from {threshold}: precision {sum(marked) / len(marked):.0%}, recall {sum(marked) / all_spam:.0%}")`,
          prints: `from 0.85: precision 100%, recall 40%
from 0.5: precision 80%, recall 80%
from 0.25: precision 62%, recall 100%`,
        },
        "Here, a lower threshold finds more spam and raises more false alarms. No calculation can tell you what is right. It depends on what a mistake costs. A lost message from a friend is worse than one more advertisement. For a test that looks for a serious illness, a missed case is worse than a second examination.",
      ],
    },
    {
      title: "Good on average, bad for some",
      content: [
        "One number for everybody can hide that a model works badly for a small group. A program that turns speech into text was tested with 90 people who speak quickly and with 10 who speak slowly:",
        {
          language: "python",
          code: `tests = [("quick", True)] * 86 + [("quick", False)] * 4 + [("slow", True)] * 5 + [("slow", False)] * 5

def share_right(rows):
    return sum(is_right for _, is_right in rows) / len(rows)

print(f"everybody: {share_right(tests):.0%}")
for group in ["quick", "slow"]:
    rows = [row for row in tests if row[0] == group]
    print(f"{group}: {share_right(rows):.0%} of {len(rows)} people")`,
          prints: `everybody: 91%
quick: 96% of 90 people
slow: 50% of 10 people`,
        },
        "91 percent sounds fine. But for people who speak slowly, half of the results are wrong. A likely reason is the training data: who is rare in the examples is learned badly.",
        "A model learns from the past, with all its mistakes. If people were treated unfairly in the examples, the model learns that too, and repeats it. So before you use a model for something that matters to people, ask three questions. Who is missing in the data? For whom does it work badly? And who can say no when it is wrong?",
      ],
    },
  ],
  quiz: [
    {
      prompt: "Of 200 machines, 2 are broken. A model says that all of them work. What is true?",
      options: [
        { text: "Its accuracy is 99 percent, and it finds no broken machine", isRight: true, why: "198 of 200 answers are right, and still the model is useless for finding the broken ones." },
        { text: "Its accuracy is 0 percent, because it finds nothing", why: "Accuracy counts all right answers. 198 machines really work, so 198 answers are right." },
        { text: "Its recall is 99 percent", why: "Recall asks how many of the 2 broken machines were found. That is 0 percent." },
      ],
    },
    {
      prompt: "What does this program print?",
      code: {
        language: "python",
        text: `marked = [True, True, False, True]
should_be_found = 6
found = sum(marked)
print(found / len(marked), found / should_be_found)`,
      },
      options: [
        { text: "0.5 0.75", why: "These are the right numbers in the wrong order. The precision is printed first." },
        { text: "0.75 0.5", isRight: true, why: "3 of 4 marked ones are right, which is the precision. 3 of 6 were found, which is the recall." },
        { text: "0.75 0.75", why: "The second number divides by 6 and not by 4." },
      ],
    },
    {
      prompt: "A model looks for smoke in a building and can call the fire service. A missed fire is much worse than a false alarm. Which threshold do you choose?",
      options: [
        { text: "A high one, so that every alarm is right", why: "Then precision is high, but a real fire with a lower score would be missed." },
        { text: "It does not matter, because the model is the same", why: "The scores are the same, but the threshold decides which mistakes happen." },
        { text: "A low one, so that few fires are missed", isRight: true, why: "It brings more false alarms, but recall is what matters here." },
      ],
    },
  ],
};
