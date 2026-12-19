# How each topic is made

Every topic follows the same process so they read and run consistently. To start a new topic with Claude, share this file and name the topic.

## 1. Learn it first, in conversation
- Ask questions until the idea clicks. Don't build anything yet.
- Note the points of confusion. They become the explainer's structure and its FAQ.

## 2. Scope
- Name the audience, for example "client engineers".
- Pick one concrete, relatable running example that the page and the code share. Keep it outside any employer's domain.

## 3. The explainer (an interactive Claude artifact)
Sections, in this order:
1. **Hero:** the title, the idea defined in the abstract ("Traditional tests do X. This does Y."), and one diagram of the basic idea. No interactive demo here, and no caveats or concepts the page teaches later.
2. **What it is:** abstract, with generic examples. Don't refer to the demo before readers can see it.
3. **Demo or visual:** use an interactive demo only when watching the mechanism work is the point. Otherwise a flowchart of the process, or a static chart of the one surprising result, explains it better. Introduce it with the scenario and the rule or question in a callout. Every number shown is computed, never hand-typed.
4. **Why care now,** including the AI-agent angle.
5. **Playbook for existing code:** numbered steps, short code snippets with Copy buttons, and a link to this repo.
6. **Working with AI agents:** prefer mechanical enforcement (CI gates, CODEOWNERS, branch protection) over cultural practices.
7. **What it won't do.**
8. **FAQ:** three to five anticipated questions, ending with a link to Discussions.
9. **Glossary:** about 15 terms, with anchors.

Writing rules:
- Key terms are tap-to-define popovers that link to the glossary. Only terms a reader might not know get one, once. Don't define everyday words.
- Don't mention a concept before the section that teaches it.
- Cut comparisons and analogies that add no information.
- Keep sentences short and natural. Split any sentence with more than two clauses.
- Frame results around what practitioners actually want (for example "accepted on the first try", not "fixed more bugs").
- Link every named tool, benchmark and study, and every claim that comes from a source, where it appears.
- Use layout-neutral wording ("the demo search box", not "to the right").
- In bullet lists, every item leads with a verb, and the lead-in sentence reads naturally into each item.
- Name concrete tools the first time "a tool" is mentioned.
- Say "bounded" or "exhaustive", "sampled" or "proven", every time it matters.

## 4. Companion code
- One kebab-case directory per topic, fully self-contained (its own `package.json` and lockfile).
- `<topic>/README.md` links to the explainer and Discussions, shows how to run it, and maps each playbook step to files in a table.
- Tests show the bug failing on the original code and passing on the fix.
- `.github/workflows/<topic>.yml` uses `paths` filters and `working-directory: <topic>`.
- Add CODEOWNERS entries for the topic's rule and spec files.
- Add a row to the Topics table in the root README.
- Run the topic's full CI locally and check `git show --stat` for stray files before committing.

## 5. Review
- Review the explainer through artifact comments. Each comment gets an edit and a reply in its thread.

## 6. Accuracy pass before sharing
- List every factual claim in the explainer and the topic README.
- Check tool and API claims against official docs, including renames and version changes.
- Soften generalizations ("usually" becomes "often") unless a source backs them.
- Re-run the code to confirm every number quoted.

## 7. Share
- Share the explainer with "Anyone with the link". Public viewers can't comment there, so questions go to Discussions.
- Discussions: one Q&A category per topic, one discussion per question.
