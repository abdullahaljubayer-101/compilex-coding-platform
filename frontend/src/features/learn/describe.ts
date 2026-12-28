/** "1 lesson" or "5 lessons". */
export const count = (number: number, one: string, many = `${one}s`) => `${number} ${number === 1 ? one : many}`;

export const lessonPath = (course: string, lesson: string) => `/learn/course/${course}/${lesson}`;
