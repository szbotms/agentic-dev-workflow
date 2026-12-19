# Review: <Feature Name>

<!--
Generate this review in English from the available OpenSpec artifacts.
This is a derived overview, not an independent specification.
Do not introduce requirements, decisions, tasks, or claims absent from the sources.
Keep it readable in a few minutes, without a fixed word limit.
Replace placeholders and remove these instructions from the generated document.
Omit optional sections when they have no meaningful content.
Use only links to artifacts that actually exist, relative to this review.md.
-->

## Problem Statement

<Explain the current problem, who is affected, and why it matters. Describe the problem without prescribing the solution.>

## Proposed Solution

<Briefly explain the approach and the outcome it enables. Focus on the high-level idea, not implementation details.>

## What Changes

- <Describe a concrete change in user-visible or system behavior.>
- <Describe another meaningful behavior change, if applicable.>

**Out of scope:** <State important exclusions established by the source artifacts. Omit this line if none are specified.>

## Flow

<!-- OPTIONAL: Keep this section only if the feature includes a meaningful flow or process. -->

<Briefly explain the main flow. Replace the illustrative diagram below with the actual process. Include important branches or failure paths only when supported by the specification. Choose an appropriate Mermaid diagram type, usually flowchart.>

```mermaid
flowchart TD
    A[Trigger] --> B[Main step]
    B --> C{Decision}
    C -->|Success| D[Expected outcome]
    C -->|Failure| E[Failure handling]
```

## Key Decisions and Constraints

<!-- OPTIONAL: Omit if the sources contain no significant decisions or constraints. -->

- **<Decision or constraint>:** <Explain its meaning and why it matters. Include rationale only when documented in the sources.>

## Implementation Overview

<!--
REQUIRED: Always include a high-level task list derived from tasks.md.
Summarize work by intended outcome rather than copying the detailed checklist.
Do not duplicate completion status or maintain a separate progress tracker here.
For a sufficiently large, meaningfully divisible feature, replace the flat list
with the suggested PR-stack format documented in
openspec/review-template/README.md (relative to the project root).
-->

- <Main work item and the outcome it delivers.>
- <Another main work item and the outcome it delivers.>

Detailed tasks: [tasks.md](tasks.md).

## Risks and Open Questions

<!-- OPTIONAL: Include only documented risks or unresolved questions that affect understanding or approval. Do not invent concerns to fill this section. -->

- **<Risk or open question>:** <Explain its significance and any documented mitigation or decision needed.>

## References

<!-- Keep only existing artifacts. Replace spec paths with the actual affected specifications. -->

- [Proposal and scope](proposal.md)
- [Technical design and decisions](design.md)
- [Detailed implementation tasks](tasks.md)
- [<Affected capability> specification](specs/<capability>/spec.md)
