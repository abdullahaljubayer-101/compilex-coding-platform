import type { Lesson } from "../course.ts";

export const stacksQueuesAndGraphs: Lesson = {
  slug: "stacks-queues-and-graphs",
  title: "Stacks, queues and graphs",
  summary: "Decide who is next, and use that to find a way through a map.",
  sections: [
    {
      title: "Last in, first out",
      content: [
        "A **stack** is like a pile of plates. You put a new one on top, and you take the top one away first. In Python, a list does this with `append` and `pop`.",
        "Stacks fit whenever the newest thing has to be finished first. This program checks if the tags of a small page are closed in the right order:",
        {
          language: "python",
          code: `def closed_in_order(tags):
    open_tags = []
    for tag in tags:
        if not tag.startswith("/"):
            open_tags.append(tag)
        elif not open_tags or open_tags.pop() != tag[1:]:
            return False
    return len(open_tags) == 0

print(closed_in_order(["main", "p", "/p", "/main"]))
print(closed_in_order(["main", "p", "/main", "/p"]))
print(closed_in_order(["main", "p", "/p"]))`,
          prints: `True
False
False`,
        },
        "The last line is easy to forget: at the end, nothing may be left open.",
      ],
    },
    {
      title: "First in, first out",
      content: [
        "A **queue** is like the line at a ticket counter: who comes first is served first. A list is a bad choice for it, because `pop(0)` moves all other values. Python has `deque` for this, which is fast at both ends.",
        {
          language: "python",
          code: `from collections import deque

line = deque(["Anika", "Rafi"])
line.append("Elena")
print(line.popleft(), "is next")
line.append("Omar")
print(line.popleft(), "is next")
print(list(line))`,
          prints: `Anika is next
Rafi is next
['Elena', 'Omar']`,
        },
      ],
    },
    {
      title: "Points and connections",
      content: [
        "Stations and lines, people and friends, pages and links: all of them are points with connections. This is called a **graph**. A dictionary can hold it. Each point is a key, and its value is the list of its neighbors.",
        "To find the shortest way, visit the start, then all its neighbors, then their neighbors. A queue brings the points into this order. This is **breadth first search**, BFS for short.",
        {
          language: "python",
          code: `from collections import deque

lines = {
    "Airport": ["Park", "Harbor"],
    "Park": ["Airport", "Museum"],
    "Harbor": ["Airport", "Museum", "Market"],
    "Museum": ["Park", "Harbor", "Zoo"],
    "Market": ["Harbor"],
    "Zoo": ["Museum"],
    "Island": [],
}

def stops_from(start):
    stops = {start: 0}
    queue = deque([start])
    while queue:
        place = queue.popleft()
        for neighbor in lines[place]:
            if neighbor not in stops:
                stops[neighbor] = stops[place] + 1
                queue.append(neighbor)
    return stops

stops = stops_from("Airport")
print(stops)
print(stops.get("Island", "no way"))`,
          prints: `{'Airport': 0, 'Park': 1, 'Harbor': 1, 'Museum': 2, 'Market': 2, 'Zoo': 3}
no way`,
        },
        "The dictionary `stops` has two jobs. It holds the results, and it remembers which points were visited. Without the check, the program would run between Airport and Park for ever.",
        "Why is the way the shortest one? All points with one stop leave the queue before any point with two stops. So the first time that the search reaches a point is also the shortest way to it. This is true as long as every connection counts the same.",
        "The search looks at each point once and at each connection at most twice. It is `O(points + connections)`.",
      ],
    },
    {
      title: "One change, another search",
      content: [
        "Take the newest point first, and the same search goes deep before it goes wide. That is **depth first search**, DFS. It does not find the shortest way. But it is all you need to know what belongs together.",
        {
          language: "python",
          code: `friends = {
    "Mina": ["Leo"], "Leo": ["Mina", "Sara"], "Sara": ["Leo"],
    "Omar": ["Ines"], "Ines": ["Omar"], "Tariq": [],
}

def group_of(start):
    found, stack = set(), [start]
    while stack:
        person = stack.pop()
        if person not in found:
            found.add(person)
            stack.extend(friends[person])
    return found

seen = set()
for person in friends:
    if person not in seen:
        group = group_of(person)
        seen |= group
        print(sorted(group))`,
          prints: `['Leo', 'Mina', 'Sara']
['Ines', 'Omar']
['Tariq']`,
        },
        "A graph does not have to be written down. In a maze, each free cell is a point, and its neighbors are the cells around it. You can calculate them while you walk.",
      ],
    },
  ],
  practice: ["balanced-brackets", "queue-from-two-stacks", "shortest-path-in-a-grid"],
  watch: ["breadth-first", "depth-first"],
  quiz: [
    {
      prompt: "What does this program print?",
      code: {
        language: "python",
        text: `from collections import deque

waiting = deque([1, 2, 3])
waiting.append(waiting.popleft())
print(waiting.popleft(), waiting.pop())`,
      },
      options: [
        { text: "2 3", why: "The 1 went to the end, so the last one is not the 3 any more." },
        { text: "2 1", isRight: true, why: "The 1 moves from the front to the end. Then the 2 is first, and the 1 is last." },
        { text: "1 3", why: "That would be right without the second line, which moves the 1 to the end." },
      ],
    },
    {
      prompt: "You want the way with the fewest changes between two stations. Which search do you use?",
      options: [
        { text: "Breadth first, because it visits all near points before the far ones", isRight: true, why: "The first time that it reaches a point is also the shortest way to it." },
        { text: "Depth first, because it goes straight to the goal", why: "It follows one way as far as it goes. This way can be a long detour." },
        { text: "Both find the shortest way", why: "Depth first finds any way, and nothing makes it the shortest one." },
      ],
    },
    {
      prompt: "What happens in a graph with a circle when a search does not remember visited points?",
      options: [
        { text: "It finds the way faster, because it does less", why: "It does more: it visits the same points again and again." },
        { text: "It misses some points", why: "It would still reach them. The problem is that it never stops." },
        { text: "It can run around the circle without an end", isRight: true, why: "Each point in the circle adds the next one again, so there is always something to do." },
      ],
    },
  ],
};
