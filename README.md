# @nevoland/create

🏗️ Create a project from the foundation template, or finish setting up a repository made from it.

[Foundation](https://github.com/nevoland/foundation) is a template for JavaScript libraries and applications. `npm init @nevoland` creates a project from it: it asks what the project is, such as its name and whether it has a client or a server, then removes the parts it doesn't need, replaces the template's names with the project's, and commits the result, keeping the template as a `foundation` remote so that the project can merge its later changes. It also finishes setting up a repository made from the template on GitHub.

## Usage

To create a project, run:

```bash
npm init @nevoland
```

It asks for the name of the project, then clones the template into a folder of that name, with its remote named `foundation`, and asks the questions of the template. Then it sets up the files, runs the commands of the template, such as `npm install`, and commits the result as `chore: set up <name> from foundation`, on the `main` branch, which has no upstream, so that nothing gets pushed to the template by mistake. Last, it offers to create the GitHub repository of the project with the [GitHub CLI](https://cli.github.com), and to apply the rulesets and settings of its `.github` folder with `npm run setup:github`.

To skip the first question, give the folder, such as `.` for the current folder when it's empty:

```bash
npm init @nevoland my-project
```

The name of the folder, asked or given, answers the `name` question of the template when it fits, unless an option or `--answers` answers it, so that the name isn't asked twice. Otherwise, the question is asked, with the name of the folder as default.

To finish setting up a repository made with "Use this template" on GitHub, run it without a folder in a clone of the repository, which `create` tells by the `template.json` file at its root, with no changes left to commit:

```bash
npm init @nevoland
```

It adds the `foundation` remote and fetches it, then joins the template's history to the project's, so that `git merge foundation/main` brings the template's later changes: the setup's commit merges the template's commit whose files are those of the project's first commit, keeping the project's files. When no commit of the template matches, it asks which one to join, or leaves the histories apart. A fork of the template already shares its history. Last, it offers to push the setup's commit.

In a clone of the template itself, whose `origin` remote points to the template, it asks for a confirmation, then renames `origin` to `foundation`, as for a new folder.

Each question can also be answered with an option after `--`, and `--yes` takes the default answer of the others, so that it runs without asking anything:

```bash
npm init @nevoland my-project -- --no-client --yes
```

The answers are saved in `.github/foundation.json`. `--answers` takes those of such a file, for example to set up another project the same way, with options for the answers that differ, such as the name, which the file gives otherwise:

```bash
npm init @nevoland my-copy -- --answers my-project/.github/foundation.json --name my-copy
```

Without a terminal, such as in a workflow, a question that neither an option nor `--answers` answers is an error, unless `--yes` is given. Outside a repository made from the template, the folder has to be given too, even with `--yes`, since the name of the project has no default. `npm init @nevoland -- --help` prints a summary of the usage, along with the options of the questions in a folder that holds a template, and `npm init @nevoland -- --version` the version.

### Options

- `--<question> <answer>`: Answers the question named `<question>`, such as `--name my-project`. A select question takes the value of a choice, and a checkbox question values separated by commas.
- `--<question>`, `--no-<question>`: Answers a yes or no question.
- `--answers <file>`: Takes the answers of a file in the format of `.github/foundation.json`, such as the one of another project, for the questions that no option answers. It leaves out the questions without a `message`, which keep their default, and the questions that don't apply, and warns about the answers of questions that the template doesn't have.
- `--yes`, `-y`: Takes the default answer of each question that no option answers, and confirms setting up a clone of the template itself. It doesn't accept the offers that follow the commit. Outside a repository made from the template, it needs the folder of the project, whose name has no default.
- `--no-commit`: Leaves the changes uncommitted, for review. In a repository made from the template, the next commit then joins the histories.
- `--from <address>`: Clones another template, instead of `https://github.com/nevoland/foundation.git`, or compares the `origin` remote with it to tell a clone of the template.
- `--ref <branch or tag>`: Clones this branch or tag of the template, instead of its default branch.

## Templates

`create` works with any Git repository that holds a `template.json` file at its root. This manifest lists the questions, in the format of [Inquirer](https://github.com/SBoudrias/Inquirer.js)'s question objects, and what each answer changes in the project:

```json
{
  "$schema": "https://cdn.jsdelivr.net/npm/@nevoland/create@1/schemas/template.json",
  "questions": [
    {
      "type": "input",
      "name": "name",
      "message": "Name of the project?",
      "default": ["{{origin.name}}", "{{folder}}"],
      "pattern": "^[a-z0-9-]+$",
      "patternError": "Lower case letters, digits and dashes only"
    },
    {
      "type": "confirm",
      "name": "server",
      "message": "Does it have a server?",
      "false": {
        "remove": ["src/server/"],
        "patch": { "package.json": { "scripts": { "start": null } } }
      }
    },
    {
      "type": "confirm",
      "name": "template",
      "default": false,
      "false": { "remove": ["template.json"] }
    }
  ],
  "commands": ["npm install"]
}
```

Its JSON Schema, generated from the types of this package, lets editors complete and check it: `https://cdn.jsdelivr.net/npm/@nevoland/create@1/schemas/template.json`.

### Questions

Each question has a `type`, which names the prompt of [`@inquirer/prompts`](https://www.npmjs.com/package/@inquirer/prompts) that asks it, a `name`, which identifies its answer and its option, and a `message`, which asks it. The other keys are the options of its prompt:

- `input`: Answered with text. `default` may hold placeholders: `{{<name>}}` for the answer of an earlier input or select question, and the values that `create` finds itself: `{{folder}}`, the name of the project's folder, `{{origin.owner}}` and `{{origin.name}}`, the owner and name of the repository of the `origin` remote, `{{git.author}}`, the name and email address of Git's configuration, and `{{github.description}}`, the description of the repository on GitHub. A list of defaults gives fallbacks: the first one whose placeholders all have a value wins. `pattern`, a regular expression, refuses the answers that it doesn't match, with `patternError` as message, and `required` refuses an empty answer. `prefill` sets how the default shows.
- `confirm`: Answered with yes or no, `default` being yes unless set to `false`.
- `select`: Answered with the `value` of one of its `choices`, each with an optional `name`, `description`, `short` and `disabled`. `default` is the value selected at first, the first choice that isn't disabled when missing.
- `checkbox`: Answered with the values of any number of its `choices`, those with `checked` selected at first. `required` refuses an answer without any choice.

The questions are asked in order. A question without a `message` is never asked, has no option and ignores `--answers`: it takes its default, such as the `template` question above, which removes the files of the template from projects while the template itself keeps them. A question named `name`, with a `message`, takes the name of the folder of a new project when it fits, unless an option or `--answers` answers it (see [Usage](#usage)).

### Sections

A confirm question can have a `true` and a `false` section, which apply when it gets that answer, and so can the choices of select and checkbox questions, for when they're selected or not. A section can hold:

- `remove`: Paths of the files and folders to delete, relative to the root of the project, such as `.env` or `src/server/`.
- `patch`: Changes to JSON files, such as `package.json`, keyed by path. Each one is a [JSON Merge Patch](https://www.rfc-editor.org/rfc/rfc7386): `null` deletes a key, any other value sets it, and objects merge the same way. The keys of the file keep their order, even one that a section deletes and a later section sets again, such as a `dev` script that changes with the parts of the project, and new keys come after them. The patched file is written with an indentation of 2 spaces, which a formatter run by the commands can change.
- `commands`: Commands to run in the project, such as `npm run build:doc`, after the `commands` at the root of the manifest.
- `questions`: Child questions, asked right after their parent when the section applies. Otherwise, they aren't asked, and their options and their answers in the file of `--answers` are ignored: a confirm question gets no, a select or checkbox question no choice, and an input question its default, so that their own sections still apply.

The sections apply in the order of the questions, those of child questions before their parent's.

### Markers

The answers of the confirm questions keep or remove regions of the files, between a line that opens it, `part:<name>`, and a line that closes it, `/part:<name>`, alone in a comment: an HTML comment, such as `<!-- part:server -->`, a line comment starting with `//` or `#`, or a block comment of CSS or JSX, closed on the same line. A region stays when the question named `<name>` gets yes, or no for `part:!<name>`. Regions can nest, and their marker lines are always removed. Since the template holds every region at once, a region removed along with its question's answer must leave valid code, such as an import on its own line of a multi-line import.

### Placeholders

The answers of the input and select questions replace their placeholders in the text files that Git tracks, such as `{{name}}` in `"name": "{{name}}"`, and so do the strings of patches. Their values are escaped as in a JSON string in JavaScript, TypeScript and JSON files, so a placeholder there must sit inside a string, such as `{"{{title}}"}` in JSX, and as text in HTML, SVG and XML files. The expressions of GitHub workflows, such as `${{ github.ref }}`, stay as they are.

Before changing any file, `create` checks that the paths of the `remove` lists exist, that the patched files exist and hold strict JSON, and that no placeholder or marker is left, such as a misspelled `{{titel}}`. A file that a section removes drops the patches that other sections make to it, since the sections of independent answers can meet on a file, such as the ruleset of a demo, patched when the project publishes no package and removed when it has no application.

## Repository variables

The workflows of this repository read these variables:

- `BOT_CLIENT_ID`: Client identifier of the `<owner>` GitHub App, stored with its `BOT_PRIVATE_KEY` secret by `setup-github --bots` (see [Bots](https://github.com/nevoland/setup-github#bots)). Without it, Dependabot updates don't merge on their own, "Update Node" doesn't run, and releases use the workflow's token.
- `PACKAGE_REGISTRY`: Address of the registry that releases publish the package to: `https://registry.npmjs.org`. Without it, [releases](CONTRIBUTING.md#automatic-release) are off. Releases also need the `NPM_TOKEN` secret, unless "Publish release" is a trusted publisher of the package (see [Repository setup](CONTRIBUTING.md#repository-setup)).

`.github/repository-settings.json` sets `PACKAGE_REGISTRY` in its [`variables`](https://github.com/nevoland/setup-github#repository-settings): `npm run setup:github` deletes the repository variables that the file doesn't list, apart from the credentials of bots.

## Contributing

[CONTRIBUTING.md](CONTRIBUTING.md) describes how to set up, test and release this project, and the conventions its code follows.
