# Research Notes: Least-to-Most + Self-Consistency for SONA Sprint Tracker

## Least-to-Most Prompting (Zhou et al. 2022, ICLR 2023)
- **Paper**: arxiv.org/abs/2205.10625 — 2,276 citations
- **Core idea**: Break complex problem into simpler subproblems, solve sequentially
- **Two stages**: (1) Decomposition — break problem into subproblems, (2) Sequential solving — each subproblem uses answers from previous ones
- **Key advantage over CoT**: Generalizes from easy to hard problems (CoT fails at this)
- **SCAN benchmark**: 99% accuracy with 14 exemplars vs 16% with CoT
- **Our application**: 3-step MoSCoW chain:
  - Step 1 (State): Extract structured sprint state (tasks, statuses, dependencies, blockers)
  - Step 2 (Gaps): Using Step 1 output, analyze gaps between current and target state
  - Step 3 (Suggestions): Using Step 1+2 outputs, generate MoSCoW-prioritized suggestions

## Self-Consistency (Wang et al. 2022, ICLR 2023)
- **Paper**: arxiv.org/abs/2203.11171 — 3,300 citations
- **Core idea**: Replace greedy decoding with diverse sampling + majority voting
- **Method**: Sample N reasoning paths (different temperatures), marginalize to find most consistent answer
- **Key results**: GSM8K +17.9%, SVAMP +11.0%, AQuA +12.2%, StrategyQA +6.4%
- **Our application**: 3 parallel LLM calls with temperature variation (0.3, 0.7, 1.0)
  - Extract suggestions from each response
  - Majority voting: suggestions appearing in 2/3 or 3/3 responses get higher confidence
  - Confidence scoring: 1/3 = low, 2/3 = medium, 3/3 = high consensus

## Implementation Architecture
- Least-to-Most feeds INTO Self-Consistency
- Each of the 3 steps can optionally use Self-Consistency for critical decisions
- The final Step 3 (suggestions) MUST use Self-Consistency to reduce hallucination
- Combined: L2M-SC pipeline = Least-to-Most decomposition + Self-Consistency voting on final output
