import type { Role } from "@compilex/shared";

export interface SamplePerson {
  name: string;
  /** Most of them are learners. */
  role?: Role;
  bio: string;
  joinedDaysAgo: number;
  /**
   * For learners near the end of the leaderboard, so that a new person can pass somebody with the first easy problem.
   * The quizzes are those of the first lessons of the first course.
   */
  onlyDone?: { problems: number; quizzes: number };
}

/**
 * People whom an admin can manage without touching anybody else: every demo visit and every real admin has copies of
 * their own. They are only in the list of people, because they have never done anything here.
 */
export const peopleToManage: Pick<SamplePerson, "name" | "role" | "bio" | "joinedDaysAgo">[] = [
  { name: "Tariq Aziz", joinedDaysAgo: 88, bio: "Made up for you to manage. Learns in the train to work." },
  { name: "Emma Larsen", joinedDaysAgo: 71, bio: "Made up for you to manage. Collects keyboards." },
  { name: "Jannatul Ferdous", joinedDaysAgo: 60, bio: "Made up for you to manage. Wants to build games." },
  { name: "Hugo Silva", joinedDaysAgo: 47, bio: "Made up for you to manage. Reads every error message twice." },
  { name: "Sabbir Rahman", joinedDaysAgo: 33, bio: "Made up for you to manage. Turned from biology to data." },
  { name: "Yuna Park", joinedDaysAgo: 21, bio: "Made up for you to manage. Draws every algorithm first." },
  { name: "Clara Bennett", role: "employer", joinedDaysAgo: 40, bio: "Made up for you to manage. Looks for people for a made-up bakery app." },
  { name: "Milon Sarker", role: "admin", joinedDaysAgo: 90, bio: "Made up for you to manage. An admin who can become a learner again." },
];

/** Everyone here is made up. The site marks them with "Sample". */
export const samplePeople: SamplePerson[] = [
  { name: "Tahmid Rahman", joinedDaysAgo: 412, bio: "Final-year student who likes graph problems and strong tea." },
  { name: "Ayesha Siddika", joinedDaysAgo: 398, bio: "Backend developer. Learning Java by solving one problem before breakfast." },
  { name: "Lucas Meyer", joinedDaysAgo: 377, bio: "I came for the SQL problems and stayed for the leaderboard." },
  { name: "Nusrat Jahan", joinedDaysAgo: 361, bio: "Computer science student. Dynamic programming finally makes sense." },
  { name: "Mateo Alvarez", joinedDaysAgo: 340, bio: "Frontend developer who wants to understand what happens below the framework." },
  { name: "Farhan Kabir", joinedDaysAgo: 322, bio: "Preparing for my first job interviews." },
  { name: "Hana Suzuki", joinedDaysAgo: 305, bio: "Python every day, C++ on weekends." },
  { name: "Rafi Chowdhury", joinedDaysAgo: 290, bio: "I collect elegant solutions to boring problems." },
  { name: "Chloe Martin", joinedDaysAgo: 276, bio: "Designer learning to code, one small function at a time." },
  { name: "Sumaiya Akter", joinedDaysAgo: 262, bio: "Teaching assistant. I like explaining recursion with family trees." },
  { name: "Daniel Okafor", joinedDaysAgo: 251, bio: "Moved from accounting to data. Databases feel like home." },
  { name: "Imran Hossain", joinedDaysAgo: 238, bio: "Mobile developer going back to the basics." },
  { name: "Elena Petrova", joinedDaysAgo: 220, bio: "Mathematics graduate. Number theory problems first, please." },
  { name: "Mehedi Hasan", joinedDaysAgo: 207, bio: "Trying to keep my streak alive during exams." },
  { name: "Grace Kim", joinedDaysAgo: 193, bio: "Java developer. Clean names, short methods." },
  { name: "Tanvir Ahmed", joinedDaysAgo: 181, bio: "I read other people's code for fun." },
  { name: "Isabel Costa", joinedDaysAgo: 170, bio: "Second-year student. Arrays are fine, pointers are not my friends yet." },
  { name: "Sadia Islam", joinedDaysAgo: 158, bio: "Web developer who enjoys small, fast pages." },
  { name: "Noah Bergstrom", joinedDaysAgo: 146, bio: "Testing engineer. If it can break, I will find out how." },
  { name: "Rumana Parvin", joinedDaysAgo: 133, bio: "Returning to tech after a long break. It is going well." },
  { name: "Amir Haddad", joinedDaysAgo: 121, bio: "C is still my favorite language." },
  { name: "Lamia Karim", joinedDaysAgo: 110, bio: "Learning React and drawing pixel art." },
  { name: "Oliver Novak", joinedDaysAgo: 98, bio: "System administrator who automates everything twice." },
  { name: "Shakil Mahmud", joinedDaysAgo: 87, bio: "Robotics club member. Code should move things." },
  { name: "Priya Nair", joinedDaysAgo: 75, bio: "Data analyst. I think in tables." },
  { name: "Jonas Weber", joinedDaysAgo: 63, onlyDone: { problems: 2, quizzes: 1 }, bio: "Apprentice developer from a very small town." },
  { name: "Maliha Tasnim", joinedDaysAgo: 52, onlyDone: { problems: 1, quizzes: 1 }, bio: "First year at university, first hundred lines of code." },
  { name: "Samuel Mensah", joinedDaysAgo: 41, onlyDone: { problems: 5, quizzes: 3 }, bio: "Learning in the evening after work." },
  { name: "Zarin Subah", joinedDaysAgo: 30, onlyDone: { problems: 6, quizzes: 0 }, bio: "I solve easy problems until they are really easy." },
  { name: "Leo Fontaine", joinedDaysAgo: 19, onlyDone: { problems: 0, quizzes: 4 }, bio: "New here. Python is my first language." },
  { name: "Nabil Anwar", joinedDaysAgo: 9, onlyDone: { problems: 0, quizzes: 2 }, bio: "Just started. Say hello to loops for me." },
  { name: "Mira Joshi", joinedDaysAgo: 3, onlyDone: { problems: 0, quizzes: 1 }, bio: "Day three. Still excited about semicolons." },
  { name: "Karen Lindqvist", role: "employer", joinedDaysAgo: 330, bio: "Hiring manager at a made-up company for shipping software." },
  { name: "Ashraful Alam", role: "employer", joinedDaysAgo: 284, bio: "Founder of a made-up studio for learning games." },
  { name: "Victor Moreau", role: "employer", joinedDaysAgo: 215, bio: "Looks for backend developers at a made-up payment company." },
  { name: "Fatema Zohra", role: "employer", joinedDaysAgo: 164, bio: "Leads engineering at a made-up health app." },
  { name: "Ethan Brooks", role: "employer", joinedDaysAgo: 92, bio: "Recruits junior developers for a made-up travel site." },
  { name: "Rezaul Karim", role: "employer", joinedDaysAgo: 48, bio: "Runs a small made-up agency for online shops." },
  { name: "Sofia Lund", role: "admin", joinedDaysAgo: 420, bio: "Looks after the sample companies and jobs." },
  { name: "Arif Hasan", role: "admin", joinedDaysAgo: 405, bio: "Reviews new problems and lessons." },
];
