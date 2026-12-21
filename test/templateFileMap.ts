import type { Manifest } from "../lib/types.ts";

/**
 * Manifest of the test template: a project name and title, a client part with a server part in it, and the template's own files.
 */
export const TEMPLATE_MANIFEST: Manifest = {
  commands: ["echo ran > command.txt"],
  questions: [
    {
      default: ["{{origin.name}}", "{{folder}}"],
      message: "Name of the project?",
      name: "name",
      pattern: "^[a-z0-9-]+$",
      patternError: "Lower case letters, digits and dashes only",
      required: true,
      type: "input",
    },
    {
      default: "{{name}}",
      message: "Title of the project?",
      name: "title",
      type: "input",
    },
    {
      default: "nevoland",
      message: "Owner of its GitHub repository?",
      name: "owner",
      type: "input",
    },
    {
      false: {
        patch: { "package.json": { scripts: { dev: null } } },
        remove: ["src/client/"],
      },
      message: "Does it have a client?",
      name: "client",
      true: {
        questions: [
          {
            default: false,
            false: { remove: ["src/client/server.ts"] },
            message: "Does the client have a server?",
            name: "server",
            true: { commands: ["echo server > server.txt"] },
            type: "confirm",
          },
        ],
      },
      type: "confirm",
    },
    {
      default: false,
      false: { remove: ["template.json"] },
      name: "template",
      type: "confirm",
    },
  ],
};

/**
 * Files of the test template, keyed by path.
 */
export const TEMPLATE_FILE_MAP: Record<string, unknown> = {
  ".github/workflows/checks.yml": "run: echo ${{ github.ref }}\n",
  "package.json": `${JSON.stringify(
    {
      name: "{{name}}",
      private: true,
      scripts: { dev: "vite", test: "vitest" },
    },
    null,
    2,
  )}\n`,
  "README.md": [
    "# {{title}}",
    "",
    "<!-- part:client -->",
    "Run `npm run dev` for the client.",
    "<!-- /part:client -->",
    "<!-- part:template -->",
    "Run `npm init @nevoland` to use this template.",
    "<!-- /part:template -->",
    "",
  ].join("\n"),
  "src/client/main.ts": 'export const title = "{{title}}";\n',
  "src/client/server.ts": "export const server = true;\n",
  "template.json": TEMPLATE_MANIFEST,
};
