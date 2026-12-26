# The look

Everything about how the site looks is in this folder. Lessons, learning rules and saved work know nothing of it, so it can be changed or replaced without touching them.

| To change | Edit |
|---|---|
| Colours, fonts, round corners, the logo's and the stages' colours, the code editor's colours | `tokens.css`, and nothing else |
| How one kind of thing looks everywhere | its file: `buttons.css`, `steps.css` (questions and reading), `workspace.css` (tasks with code), `lesson.css` (the line on the left, the list of parts), `demos.css` (things to try), `evaluation.css`, `home.css`, `pages.css` (Today, Progress, Account), `bar.css` |
| Narrow screens, high contrast, less motion | `screens.css` |
| The fonts' files | `index.css`. It also sets the order, in which later files win |
| Drawn pieces: logo, map of the course, ticks, meters | `components/look/` |

## The layers

1. **Content** (`content/`) is text, questions and Python. It has no HTML classes and no styles.
2. **Rules and data** (`lib/`) decide what is due, what counts and what is saved. Nothing in it is about looks, except `theme.ts`, which reads the page's colour from `tokens.css` for the browser's own bar.
3. **Components** (`components/`, `app/`) give each thing a class name that says what it **is** (`step`, `option`, `primary`, `help`), never how it looks. They hold no colour, font or size.
4. **The look** (`theme/`) says how these class names look.

`tests/theme.test.ts` fails if a colour or a font appears outside of `tokens.css`, or if a lesson's thing to try brings its own style. `npm run check:browser` measures the contrast of all text in both themes, and that every page fits a small phone, so run it after each change.

## A whole new look

Copy the folder, change it, and point the one import in `app/layout.tsx` at the copy. The class names are the contract: the new folder has to style the same ones. `scripts/check-browser.mjs` finds things by the same names, so it checks the new look without changes, except for the few lines that name the background colours of today's theme.
