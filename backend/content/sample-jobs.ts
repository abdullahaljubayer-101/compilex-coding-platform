import type { JobLevel, JobType } from "@compilex/shared";

export interface SampleJob {
  title: string;
  location: string;
  isRemote?: boolean;
  type?: JobType;
  level: JobLevel;
  salary?: string;
  skills: string[];
  postedDaysAgo: number;
  /** Without it, the job stays open. */
  closesInDays?: number;
  description: string;
}

export interface SampleCompany {
  name: string;
  /** The user name of a sample person with the role of an employer. */
  owner: string;
  about: string;
  jobs: SampleJob[];
}

/** Everyone here is made up: companies, jobs and salaries. The site marks them with "Sample". */
export const sampleCompanies: SampleCompany[] = [
  {
    name: "Walrus & Thimble Freight",
    owner: "karen-lindqvist-sample",
    about: "We make the software that tells a small shipping company where its boxes are, and when they arrive. 25 people work here, half of them in the warehouse next door, so we hear at once when something is hard to use.",
    jobs: [
      {
        title: "Junior Backend Developer",
        location: "Chattogram",
        level: "entry",
        salary: "BDT 45,000 to 60,000 a month",
        skills: ["Node.js", "SQL", "REST"],
        postedDaysAgo: 0,
        closesInDays: 30,
        description: `You help to build the API behind our tracking page. Around 4,000 parcels move through it every day.

What you will do:
- add small routes and write tests for them
- find slow queries and make them faster
- answer questions from the people in the warehouse, about once a week

What you bring:
- you have built something with a database, at work or at university
- you can explain what an index does
- you ask when something is unclear

Your first task is small and goes live in your first week. A senior developer reads all your code and explains the comments.`,
      },
      {
        title: "Frontend Developer",
        location: "Remote in Asia",
        isRemote: true,
        level: "mid",
        salary: "BDT 90,000 to 130,000 a month",
        skills: ["React", "TypeScript", "Accessibility"],
        postedDaysAgo: 6,
        description: `Our customers look at one page all day long: the list of their shipments. You make this page fast, calm and easy to read.

What you will do:
- rebuild the list, so it stays quick with 10,000 rows
- make every action work with the keyboard
- write small tests together with the feature, not a month later

What you bring:
- three years with React, or less time and good examples
- you know what a screen reader needs
- you like to delete code

We meet online for 15 minutes a day. The rest of your time is yours to plan.`,
      },
      {
        title: "Test Automation Engineer",
        location: "Chattogram",
        type: "contract",
        level: "mid",
        skills: ["Playwright", "JavaScript", "CI/CD"],
        postedDaysAgo: 24,
        closesInDays: 12,
        description: `For six months, you turn our long list of manual checks into tests that run by themselves.

What you will do:
- choose the 40 checks that matter most, together with the support team
- write them as browser tests that do not fail by accident
- show the team how to go on when you leave

What you bring:
- you have repaired tests that failed only sometimes, and you know why that happens
- you write reports that a busy person can read`,
      },
    ],
  },
  {
    name: "Mango Comet Games",
    owner: "ashraful-alam-sample",
    about: "A small studio in Dhaka that makes games for children who learn to count and to read. Every game is tested in a real classroom before it comes out.",
    jobs: [
      {
        title: "Game Developer Intern",
        location: "Dhaka",
        type: "internship",
        level: "entry",
        salary: "BDT 20,000 a month",
        skills: ["JavaScript", "Canvas", "Git"],
        postedDaysAgo: 2,
        closesInDays: 25,
        description: `For three months, you work on one small game from the first idea to the day when children play it.

What you will do:
- build a game about sharing fruit fairly, with an artist and a teacher
- visit a school twice and watch what children do with it
- fix what they did not understand

What you bring:
- you know loops, functions and events
- you have made something that moves on a screen, however small

You do not need any experience in a company. We pay all interns.`,
      },
      {
        title: "Backend Developer",
        location: "Dhaka",
        level: "mid",
        salary: "BDT 80,000 to 110,000 a month",
        skills: ["Python", "PostgreSQL", "Docker"],
        postedDaysAgo: 15,
        description: `Teachers see how far each child has come. You look after the service that collects these results and keeps them private.

What you will do:
- take over a Python service with good tests and a few old corners
- plan how data is kept, and when it is deleted
- help the two game developers when they need a new route

What you bring:
- you have run a database that other people depend on
- you think about privacy first, because our users are children
- you write short documents that explain why something is the way it is`,
      },
      {
        title: "UI Designer",
        location: "Dhaka",
        type: "part_time",
        level: "mid",
        skills: ["Figma", "Accessibility", "User research"],
        postedDaysAgo: 33,
        description: `You design screens for people who cannot read yet. That means big shapes, clear sounds and very few words.

What you will do:
- draw and test the menus of two games
- keep one small design system tidy
- sit next to a child, say nothing, and take notes

What you bring:
- a few examples where you can explain what you changed after a test
- you know the rules for contrast and for the size of buttons

20 hours a week, and you choose the days.`,
      },
    ],
  },
  {
    name: "Turnip Ledger Payments",
    owner: "victor-moreau-sample",
    about: "We help market sellers to accept small payments and to see in the evening what they have earned. Boring technology, careful people, and no surprises on the bill.",
    jobs: [
      {
        title: "Senior Java Developer",
        location: "Lisbon",
        level: "senior",
        salary: "EUR 58,000 to 72,000 a year",
        skills: ["Java", "PostgreSQL", "Kafka"],
        postedDaysAgo: 4,
        description: `A payment must happen once, never twice, and never by half. You make sure that this is true on a bad day too.

What you will do:
- look after the service that books every payment
- plan how it goes on when another system is down
- read code from three other developers, and teach while you do it

What you bring:
- many years with Java, and some of them with money or something just as serious
- you can explain what happens when two requests arrive at the same moment
- you stay calm when something is broken`,
      },
      {
        title: "Junior Data Analyst",
        location: "Lisbon",
        level: "entry",
        salary: "EUR 24,000 to 28,000 a year",
        skills: ["SQL", "Python", "Statistics"],
        postedDaysAgo: 11,
        closesInDays: 20,
        description: `You answer questions like "Why do fewer people pay on Mondays?" with numbers, and you say it when the numbers do not know.

What you will do:
- write queries and check them against a second source
- make one clear chart a week for the whole company
- keep a list of what each number means

What you bring:
- you are good friends with GROUP BY and with joins
- you notice when a total looks wrong
- you can explain an average to somebody who does not like maths`,
      },
      {
        title: "Security Engineer",
        location: "Remote in Europe",
        isRemote: true,
        level: "senior",
        skills: ["Threat modeling", "Linux", "Go"],
        postedDaysAgo: 47,
        description: `You think like somebody who wants to steal, so that nobody can.

What you will do:
- look at each new feature before it is built, and ask the unpleasant questions
- run one exercise a month where something important breaks
- help developers to repair problems, and not only report them

What you bring:
- experience with web applications, from both sides
- you write a finding so that a developer can repeat it in five minutes
- you know that a rule which nobody follows protects nobody`,
      },
    ],
  },
  {
    name: "Sleepy Teacup Health",
    owner: "fatema-zohra-sample",
    about: "An app that reminds people to take a break, to drink water and to go to bed. We never sell data, and we say it on the first page.",
    jobs: [
      {
        title: "Mobile Developer",
        location: "Dhaka",
        level: "mid",
        salary: "BDT 85,000 to 120,000 a month",
        skills: ["React Native", "TypeScript", "Testing"],
        postedDaysAgo: 1,
        closesInDays: 45,
        description: `Our app runs on phones that are six years old, and it has to feel light there too.

What you will do:
- build the new evening screen, from the first sketch to the store
- measure how much battery we use, and make it less
- answer two or three reviews a week

What you bring:
- one app in a store that you can show us
- you test on a real phone with a bad connection
- you enjoy small details, like what happens when the time changes at night`,
      },
      {
        title: "Backend Developer for Privacy",
        location: "Remote in Asia",
        isRemote: true,
        type: "part_time",
        level: "senior",
        skills: ["Node.js", "Encryption", "PostgreSQL"],
        postedDaysAgo: 19,
        description: `You look after the place where our users keep what is private. 24 hours a week.

What you will do:
- encrypt what we have to keep, and delete what we do not
- build an export, so everybody can take their data along
- explain our decisions in words that users understand

What you bring:
- you have worked with keys, and know how to change them without stopping the service
- you ask "Do we need this at all?" before you save something`,
      },
      {
        title: "Support and QA Trainee",
        location: "Dhaka",
        type: "internship",
        level: "entry",
        salary: "BDT 18,000 a month",
        skills: ["Writing", "Testing", "Patience"],
        postedDaysAgo: 40,
        description: `You are the first to hear what our users say, and the last to look before a new version comes out.

What you will do:
- answer mails kindly, and find out what is behind a question
- turn a complaint into steps that a developer can repeat
- go through a short list of checks before each release

What you bring:
- you write friendly and clear English and Bangla
- you like to find out how things break

After six months, many of our trainees go on as developers or testers.`,
      },
    ],
  },
  {
    name: "Umbrella Otter Travel",
    owner: "ethan-brooks-sample",
    about: "We plan slow trips by train and by boat. Our site compares routes and not only prices, and it tells you where the good soup is.",
    jobs: [
      {
        title: "Junior Full-Stack Developer",
        location: "Toronto",
        level: "entry",
        salary: "CAD 58,000 to 66,000 a year",
        skills: ["TypeScript", "React", "Node.js"],
        postedDaysAgo: 3,
        description: `You join a team of five that builds everything, from the button to the database.

What you will do:
- take one small feature a week from the idea to the live site
- write a test for each mistake that you repair
- share one thing that you have learned every Friday

What you bring:
- you know JavaScript well, and TypeScript a little
- you have finished a project, and can tell us what you would change today
- you are looking for a place to learn, and not only for a job`,
      },
      {
        title: "Algorithm Developer",
        location: "Remote, anywhere",
        isRemote: true,
        level: "senior",
        salary: "USD 90,000 to 115,000 a year",
        skills: ["C++", "Graphs", "Performance"],
        postedDaysAgo: 9,
        closesInDays: 50,
        description: `The shortest way is easy. The nicest way with two changes, a window seat and a bakery is not.

What you will do:
- make our search find good routes through 60 timetables in less than a second
- explain in simple words why it found this one
- compare ideas with real trips, and keep what works

What you bring:
- you know graphs from practice and not only from books
- you measure before you make something faster
- you have worked with C++, Rust or another language close to the machine`,
      },
      {
        title: "Content Editor with HTML Skills",
        location: "Toronto",
        type: "part_time",
        level: "entry",
        skills: ["Writing", "HTML", "CSS"],
        postedDaysAgo: 28,
        description: `You write about stations, boats and soup, and you put the texts on our site yourself.

What you will do:
- write two short guides a week
- keep old guides true, because trains change
- repair a heading or a table without asking a developer

What you bring:
- examples of texts that you like
- you know what a heading is for, and why pictures need a description`,
      },
    ],
  },
  {
    name: "Copper Pumpkin Shops",
    owner: "rezaul-karim-sample",
    about: "An agency of nine people who build online shops for bakeries, tailors and book sellers. Most of our customers have never had a website before.",
    jobs: [
      {
        title: "Web Developer Intern",
        location: "Dhaka",
        type: "internship",
        level: "entry",
        salary: "BDT 15,000 a month",
        skills: ["HTML", "CSS", "JavaScript"],
        postedDaysAgo: 5,
        closesInDays: 18,
        description: `You build your first real shop, for a real tailor, with somebody next to you.

What you will do:
- turn a design into pages that work on every phone
- help a customer to put the first products online
- learn how a payment works, from the outside

What you bring:
- you have made a few pages, also if only your friends have seen them
- you know a little about grid or flexbox
- you are free four days a week for four months`,
      },
      {
        title: "Shop Developer",
        location: "Dhaka",
        level: "mid",
        salary: "BDT 70,000 to 95,000 a month",
        skills: ["PHP", "JavaScript", "SQL"],
        postedDaysAgo: 17,
        description: `You look after 30 small shops, and make sure that their owners sleep well.

What you will do:
- update shops without anybody noticing
- connect a shop with the program for the bills
- tell a customer honestly when an idea is too expensive

What you bring:
- a few years with shops or other sites that earn money
- you make a copy before you change something
- you can explain a problem without a single technical word`,
      },
      {
        title: "Performance Consultant",
        location: "Remote in Asia",
        isRemote: true,
        type: "contract",
        level: "senior",
        skills: ["Web performance", "Caching", "SQL"],
        postedDaysAgo: 55,
        description: `For three months, you help us to make our ten slowest shops fast.

What you will do:
- measure with the phones that the customers of a shop really use
- find the three changes that help most, and make them with us
- leave a checklist that we can follow without you

What you bring:
- before and after numbers from your last projects
- you would rather remove a picture than add a cache`,
      },
    ],
  },
  {
    name: "Snail Saturn Weather",
    owner: "karen-lindqvist-sample",
    about: "Weather for farmers, with one clear sentence a day: water today, or wait. Our sensors stand in 300 fields.",
    jobs: [
      {
        title: "Python Developer for Data",
        location: "Nairobi",
        level: "mid",
        salary: "KES 180,000 to 240,000 a month",
        skills: ["Python", "SQL", "Data pipelines"],
        postedDaysAgo: 8,
        description: `Every ten minutes, 300 sensors tell us how wet the ground is. Some of them lie.

What you will do:
- find sensors that are broken, before a farmer trusts them
- turn a lot of numbers into one sentence that is right
- keep the whole way from the field to the phone easy to follow

What you bring:
- Python and SQL in daily work
- you know what to do with a hole in the data, and when not to fill it
- you like fields, or at least the idea of them`,
      },
      {
        title: "Machine Learning Engineer",
        location: "Remote, anywhere",
        isRemote: true,
        level: "senior",
        skills: ["Python", "Machine learning", "Statistics"],
        postedDaysAgo: 21,
        closesInDays: 35,
        description: `You make our forecast for rain better, and you prove that it is better.

What you will do:
- compare each new model with a very simple one
- look at the days when we were wrong, one by one
- say clearly how sure a forecast is

What you bring:
- you have brought a model to real users, and kept it alive
- you keep test data apart, always
- you can say no to a model that is only a little better and much harder to look after`,
      },
      {
        title: "Embedded Developer",
        location: "Nairobi",
        level: "mid",
        skills: ["C", "Sensors", "Low power"],
        postedDaysAgo: 38,
        description: `A sensor has to work for two years with one battery, in rain, heat and dust.

What you will do:
- write the C program for the next version of our sensor
- make it sleep for as long as possible
- repair it from far away when something goes wrong

What you bring:
- experience with small computers and little memory
- you know why a pointer can be a problem
- you test outside, and not only on your desk`,
      },
    ],
  },
  {
    name: "Velvet Cactus Robotics",
    owner: "ashraful-alam-sample",
    about: "Our small robots carry books in libraries and medicine in hospitals. They are slow, polite and very good at waiting.",
    jobs: [
      {
        title: "Robotics Software Intern",
        location: "Sylhet",
        type: "internship",
        level: "entry",
        salary: "BDT 22,000 a month",
        skills: ["C++", "Python", "Linux"],
        postedDaysAgo: 7,
        closesInDays: 28,
        description: `You teach a robot to wait politely at a door. It is harder than it sounds.

What you will do:
- write a small part of the program that decides who goes first
- test it in our practice corridor, with real people and real boxes
- show your work to the team at the end

What you bring:
- first steps in C++ or Python
- you have used a terminal before
- you do not mind when a robot does something else than you thought`,
      },
      {
        title: "Software Engineer, Navigation",
        location: "Sylhet",
        level: "mid",
        salary: "BDT 110,000 to 150,000 a month",
        skills: ["C++", "Graphs", "Testing"],
        postedDaysAgo: 13,
        description: `You help our robots to find the way through a building that changes every day.

What you will do:
- improve how a robot plans a way around a bed or a trolley
- write tests that play a whole day in five minutes
- drive along on the first day in a new hospital

What you bring:
- C++ and a good feeling for data structures
- you know breadth-first search, and when it is not enough
- safety comes first for you, also when a deadline is near`,
      },
      {
        title: "DevOps Engineer",
        location: "Remote in Asia",
        isRemote: true,
        level: "mid",
        skills: ["Docker", "Linux", "CI/CD"],
        postedDaysAgo: 30,
        description: `120 robots need a new version now and then, and none of them may stop in the middle of a corridor.

What you will do:
- look after the way from a commit to a robot
- send a new version to one robot first, then to ten, then to all
- make it easy to go back

What you bring:
- you have automated releases before
- you write down what you do, so somebody else can do it too
- you know what you will check first when nothing works`,
      },
    ],
  },
];

/** What sample people write when they apply. `{skill}` and `{title}` come from the job. */
export const sampleNotes = [
  "I have used {skill} for two years, and I would like to use it for something that people need every day.",
  "Your text about the job made me smile. I learn quickly, and I finish what I start.",
  "I am looking for my first job as a {title}. My last university project used {skill}, and I can show it to you.",
  "I read the description twice, and I can do most of it today. {skill} is what I like best.",
  "At my last job, I was the person who wrote the tests. I would like to do more with {skill}.",
  "I solve problems on CompileX every evening, mostly with {skill}. I would be glad to do that all day.",
  "I can start next month. A short call would be great, any day after five.",
  "I come from another field, so I ask many questions. My last team liked that.",
  "I have built a small app with {skill}. It has eleven users, and all of them write to me when it is slow.",
  "",
];

/** The company that a new employer, and the employer of each demo visit, can practice with. */
export const practiceCompany: Omit<SampleCompany, "owner"> = {
  name: "Pickle Lighthouse Studio",
  about: "A made-up studio that builds websites for lighthouses, ferries and small islands. Use it to try everything: post a job, read applications and answer them.",
  jobs: [
    {
      title: "Junior Web Developer",
      location: "Dhaka",
      level: "entry",
      salary: "BDT 40,000 to 55,000 a month",
      skills: ["HTML", "CSS", "JavaScript"],
      postedDaysAgo: 5,
      description: `You build small websites that also work with the slow internet on an island.

What you will do:
- turn a design into fast pages
- talk to the people who run a lighthouse, and find out what they need
- keep our list of small repairs short

What you bring:
- you know HTML and CSS, and some JavaScript
- you have finished a page that you like to show`,
    },
    {
      title: "Backend Developer",
      location: "Remote in Asia",
      isRemote: true,
      level: "mid",
      salary: "BDT 90,000 to 120,000 a month",
      skills: ["Node.js", "SQL", "REST"],
      postedDaysAgo: 12,
      description: `Ferries are late when the sea is rough. You build the service that tells the passengers in time.

What you will do:
- write the API that all our websites ask
- plan what happens when a ferry company sends us nothing
- keep the service easy to look after for a small team

What you bring:
- experience with Node.js and a relational database
- you think about the bad day, and not only about the good one`,
    },
    {
      title: "Design Intern",
      location: "Dhaka",
      type: "internship",
      level: "entry",
      salary: "BDT 15,000 a month",
      skills: ["Figma", "Accessibility"],
      postedDaysAgo: 20,
      description: `For three months, you draw pages that are easy to read on a boat, in the sun and with one hand.

What you will do:
- design one website from the first sketch to the last correction
- test it with five people, and write down what surprised you

What you bring:
- a few designs that you can explain
- you know why contrast matters`,
    },
  ],
};

/** Who has applied for the jobs above, and where it stands. */
export const practiceApplications = [
  { job: 0, who: "zarin-subah-sample", daysAgo: 0, status: "received" },
  { job: 0, who: "leo-fontaine-sample", daysAgo: 1, status: "received" },
  { job: 0, who: "sadia-islam-sample", daysAgo: 2, status: "in_review" },
  { job: 0, who: "isabel-costa-sample", daysAgo: 4, status: "rejected" },
  { job: 1, who: "ayesha-siddika-sample", daysAgo: 1, status: "received" },
  { job: 1, who: "daniel-okafor-sample", daysAgo: 6, status: "interview" },
  { job: 1, who: "grace-kim-sample", daysAgo: 9, status: "offer" },
  { job: 2, who: "chloe-martin-sample", daysAgo: 3, status: "received" },
] as const;

/** What waits for a new admin, and for the admin of each demo visit. */
export const waitingCompanies: SampleCompany[] = [
  {
    name: "Noodle Compass Maps",
    owner: "rezaul-karim-sample",
    about: "We draw maps that show the best food on the way. This company is made up and waits for your decision.",
    jobs: [
      {
        title: "Map Data Trainee",
        location: "Dhaka",
        type: "internship",
        level: "entry",
        salary: "BDT 18,000 a month",
        skills: ["SQL", "Maps", "Patience"],
        postedDaysAgo: 1,
        description: `You check whether the noodle shops on our map are still there.

What you will do:
- compare our list with what people tell us
- write small queries to find doubles
- visit some shops yourself

What you bring:
- first steps in SQL
- you like walking, and soup`,
      },
    ],
  },
  {
    name: "Moss Piano Audio",
    owner: "ethan-brooks-sample",
    about: "A made-up team that records quiet places: forests, libraries and snow. It waits for your decision too, together with two jobs.",
    jobs: [
      {
        title: "Audio Software Developer",
        location: "Remote, anywhere",
        isRemote: true,
        level: "mid",
        salary: "USD 55,000 to 70,000 a year",
        skills: ["C++", "Audio", "Testing"],
        postedDaysAgo: 0,
        description: `You make sure that nobody hears a click where there should be silence.

What you will do:
- write the part of our app that cuts and joins recordings
- find out where noise comes from
- test with good headphones and with very bad ones

What you bring:
- experience with C++
- you know that a buffer can be too small and too large`,
      },
      {
        title: "Community Manager",
        location: "Toronto",
        type: "part_time",
        level: "entry",
        skills: ["Writing", "Events"],
        postedDaysAgo: 2,
        description: `You look after the people who send us recordings from all over the world.

What you will do:
- answer questions kindly and quickly
- choose the sound of the week
- plan one online evening a month

What you bring:
- you write clearly
- you can say no without hurting anybody`,
      },
    ],
  },
];

/** What the learner of each demo visit has applied for already. The answers come by themselves. */
export const demoApplications = [
  { company: "Copper Pumpkin Shops", job: "Web Developer Intern", daysAgo: 1.2, note: "I have built two small pages, and I would like to learn how a real shop works." },
  { company: "Mango Comet Games", job: "Game Developer Intern", daysAgo: 4, note: "My little brother plays your counting game. I would love to make the next one." },
];
