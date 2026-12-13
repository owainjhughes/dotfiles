# Phase 1. Grill

Invoke the `grilling` skill on the request. Iterate until the user confirms shared understanding.

Do not ask questions for the sake of asking questions. If this skill, the repo docs or an obvious convention already answers it, apply the answer and say so in one line. Example of a bad question: "Should this PR close its related issue?" (phase 12 already closes it).

What is and is not a question:

- **A cut to what the user asked for is always its own question**, asked when it comes up. Never narrow the ask by inference: an option description narrower than its label, an existing exclusion carried over to new work, a part dropped because it takes a different code path. The default is that it stays in. Never surface a cut as a line in the closing summary.
- **The position and form of a new user-facing control (button, switch, menu entry) is always its own question**, with the options laid out, even when a neighbouring pattern suggests the spot. Name that spot as the recommendation and still ask. Once the user has picked a style, other visual and layout choices are yours.
- **An existing bug outside the issue is never a question and never a post-merge task.** Leave it out, and give it one line in the final report at most.
- **One PR or several is never a question** (standing rule 8).

## Sketches and diagrams

Text alone is a poor way to weigh a design choice. Put a visual above each real question, and pick the smallest one that shows the difference between the options.

- Every real fork gets a text sketch per option, in the forms the `show-me` skill lists (a flow, a tree, a before/after diff). Keep each to a few lines and label it with the option it belongs to.
- Where the options treat data differently, trace one concrete case through each option. Name a specific user, row or request and say what each option does to it.
- A structural fork gets one drawio diagram. A fork is structural when it is about data flow, which part owns what, states, or three or more moving parts. Draw the options side by side in the same layout with the differences coloured, using the `drawio-skill` skill. Save it in the worktree root as `grill-<topic>.local.drawio` and export `grill-<topic>.local.png`. Never commit either file. Other forks get a drawio diagram only when the user asks for one.
- A UI fork gets screenshots or mockups in place of a diagram. They show the real screen with each candidate spot marked.

Print the full path of each PNG in a plain message and ask the question as text in that same message, with no question dialog. Never open the file on the user's machine.
