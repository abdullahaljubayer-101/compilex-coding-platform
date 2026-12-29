interface Owner {
  name: string | null;
  /** Everybody can see it, and programs that send spam too. */
  email: string | null;
  links: { label: string; url: string }[];
}

/** Who runs this site. Fill it in, and About, Contact, Privacy and Terms show it. What is empty is left out there. */
export const owner: Owner = {
  name: null,
  email: null,
  links: [],
};

/** Everybody can read it, and write there with an account at GitHub. */
export const repository = "https://github.com/abdullahaljubayer-101/compilex-coding-platform";
