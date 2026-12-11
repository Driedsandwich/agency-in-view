# Agency in View

## Requirements

- Audience — Student readers, campus news editors and an English-speaking judging panel.
- Takeaway — A few words can hide who acted or shift responsibility toward the woman or girl affected. Readers and writers can spot those cues and try a clearer headline.
- First three things — The editorial question, the fictional clipping with one underline and the button that opens the sample review.
- Next action — Try a fictional headline, compare the marked wording with the English rewrite and Japanese translation, then check an anonymized draft.

## Naming

Work vocabulary includes headline, draft, framing, edit, subject, actor, attribution and agency. Avoid crime-game, police, surveillance and fact-checking connotations, and names that suggest assigning an identity.

| Name | Approach | Decision |
| --- | --- | --- |
| Who Does the Headline Name? | Descriptive question | Specifies the task, lengthy in the masthead. |
| Headline Margin | Editorial metaphor | Conveys annotation, agency is less evident. |
| Byline Lens | Editorial metaphor | “Byline” makes the author sound like the object of review. |
| VerbWitness | Coined compound | “Witness” suggests legal evidence or identification. |
| FrameTrace | Coined compound | An existing reverse-video search product uses the name. |
| AngleLedger | Coined compound | “Ledger” suggests bookkeeping. |
| Agency in View | Editorial metaphor | Selected. It describes bringing the agent of an action into view and works as a compact masthead. |

A brief exact-text web search across these candidates, search-indexed GitHub and app listings on 11 December 2026 surfaced the FrameTrace product and no same-name software match for Agency in View in the returned results. [FrameTrace listing](https://www.saashub.com/frametrace)

## Layout studies

Both concepts are grayscale in [01-grayscale-layouts.png](mocks/01-grayscale-layouts.png).

| Concept | Hierarchy and controls | Refinement |
| --- | --- | --- |
| A · Side-by-side desk | Hero question and action left, a headline comparison right, then an equally weighted draft and review. | Retain one prominent action and one focused reading unit. Cut full article copy and a secondary navigation row. |
| B · Annotated story | The headline and story lead the page, with margin annotations and the draft tool in a lower editing strip. | Give the story a narrow reading measure and align the notes to its lines. Cut the hero split and always-visible second pane. |

A was selected because a judge can go from a marked headline to both output languages with one press and keep the draft in sight. The clipping in the final hero retains the strongest feature of B.

## Palette studies

The directions are shown in [02-palette-study.png](mocks/02-palette-study.png).

| Direction | Hue, lightness and contrast | Refinement |
| --- | --- | --- |
| Lavender editorial · selected | Warm ivory and very pale lavender give the page and review distinct lightness. Dark plum delivers legible copy. Saturated violet draws the eye to the action. Pale lemon plus a dark underline identifies the exact words. | Use lavender in surface-size blocks and reserve yellow for marked words. Drop decorative gradients and saturated background panels. |
| Teal classroom | Pine ink on cool light mint reads as classroom equipment, with evergreen controls and blue-gray neutral rules. | Limit teal on labels and remove duplicated cool accents. Its instructional tone felt less like a student newspaper. |
| Paper and rust | Umber on pale newsprint gives high lightness contrast. Rust is a strong warm hue for the CTA. | Keep paper color as a surround, remove texture. Rust markings could look like error or alarm signals in a sensitive editorial task. |

## Selected specification

[03-selected-desktop.png](mocks/03-selected-desktop.png) records the original visual study. The current surface colors are listed below.

| Role | Value |
| --- | --- |
| Page, paper, review | `#F6F7F9`, `#FFFFFF`, `#F5F1FB` |
| Ink, supporting copy | `#241B32`, `#61586B` |
| Primary, hover, lavender | `#5937A5`, `#44267F`, `#EAE3FF` |
| Highlight, rules, input outline | `#F5E38F`, `#DCD3E8`, `#827296` |
| Typography | System Georgia/Cambria/Times/Liberation Serif for headlines and review. Platform sans or Liberation Sans for navigation, controls, status and long explanatory copy. Japanese uses the platform’s Japanese system fallback. |
| Type tiers | Hero 46–74 px, clipping 29–42 px, section title 34–44 px, pane title 24 px, body 15–18 px, control and metadata 12–15 px. |
| Grid and spacing | 1,180 px content max. Hero columns 1.12:1. Workbench 1:1, with both panes stacked below 720 px. Use an 8 px spacing rhythm with 24–32 px pane padding. Desktop and mobile preserve the same reading order. |
| Components | Primary action has a 7 px radius and minimum 44 px height. Sheets use square corners. Mode bar and desk share one outline. Source labels and underlines spell out the distinction without relying on hue alone. |

The image studies are visual development artifacts. The layouts contain fictional mock text, and any illustrative text in the grayscale layout is separate from the app's published CPU fixtures. The palettes and refined mock show blank response fields. Prompts are in [mocks/PROMPTS.md](mocks/PROMPTS.md).

## Implementation comparison

See the numbered review and actual captures in [REPORT.md](REPORT.md).
