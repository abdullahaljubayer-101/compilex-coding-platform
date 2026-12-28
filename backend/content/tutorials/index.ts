import { accessibleWebForms } from "./accessible-web-forms.ts";
import { cssGridLayout } from "./css-grid-layout.ts";
import { deployingReactWithGithubActions } from "./deploying-react-with-github-actions.ts";
import { gitWorkflowForTeams } from "./git-workflow-for-teams.ts";
import { javascriptClosures } from "./javascript-closures.ts";
import { restApiWithNodeAndExpress } from "./rest-api-with-node-and-express.ts";
import type { Tutorial } from "./tutorial.ts";

/** The first version of the site had numbers as addresses, and they follow this order. */
export const tutorials: Tutorial[] = [
  restApiWithNodeAndExpress,
  cssGridLayout,
  javascriptClosures,
  gitWorkflowForTeams,
  deployingReactWithGithubActions,
  accessibleWebForms,
];
