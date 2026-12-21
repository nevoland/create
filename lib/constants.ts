/**
 * Address of the template that `create` clones by default.
 */
export const TEMPLATE_URL = "https://github.com/nevoland/foundation.git";

/**
 * Name of the remote that points to the template in a project, next to `origin`, which points to the project's own repository.
 */
export const TEMPLATE_REMOTE = "foundation";

/**
 * Path of the template's manifest, relative to the root of the project.
 */
export const MANIFEST_PATH = "template.json";

/**
 * Path of the file where `create` saves the answers of a project it set up, relative to its root.
 */
export const ANSWER_FILE_PATH = `.github/${TEMPLATE_REMOTE}.json`;

/**
 * Branch that a new project starts on.
 */
export const MAIN_BRANCH = "main";

/**
 * Names of the placeholders that `create` fills itself in the defaults of the questions, apart from the answers of earlier questions.
 */
export const CONTEXT_NAME_LIST = [
  "folder",
  "git.author",
  "github.description",
  "origin.name",
  "origin.owner",
] as const;

/**
 * A placeholder, such as `{{name}}`, apart from the expressions of GitHub workflows, such as `${{ github.ref }}`. Only for `replace` and `matchAll`, which ignore its `lastIndex`.
 */
export const PLACEHOLDER_PATTERN = /(?<!\$)\{\{([a-zA-Z][\w.-]*)\}\}/g;

/**
 * Options of `create` itself, which questions can't take as names.
 */
export const OPTION_MAP = {
  answers: { type: "string" },
  commit: { default: true, type: "boolean" },
  from: { type: "string" },
  help: { short: "h", type: "boolean" },
  ref: { type: "string" },
  version: { type: "boolean" },
  yes: { short: "y", type: "boolean" },
} as const;
