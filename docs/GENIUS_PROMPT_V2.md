# Quantum Collective — Genius Prompt V2 (Anti-Drift Sprint Execution)

## Scientific Foundations

This prompt engineering system integrates 15+ scientific disciplines and 8 advanced prompting techniques to generate self-contained, anti-drift execution prompts for the Manus AI agent.

### Prompt Engineering Techniques Applied

| Technique | Purpose | Source |
|-----------|---------|--------|
| **Chain-of-Thought (CoT)** | Decompose tasks into explicit reasoning steps | Wei et al., 2022 |
| **Tree-of-Thought (ToT)** | Explore multiple solution branches before committing | Yao et al., 2023 |
| **ReAct (Reasoning + Acting)** | Interleave reasoning with concrete actions | Yao et al., 2022 |
| **Self-Consistency** | Generate multiple solutions, select most consistent | Wang et al., 2022 |
| **Self-Evolving Self-Consistency** | Prompt improves itself based on execution results | OpenAI Cookbook, 2025 |
| **Role Prompting** | Assign expert role per task domain | Shanahan et al., 2023 |
| **Constraint Satisfaction** | Define explicit constraints output must satisfy | Formal Methods |
| **Meta-Prompting** | Instructions about how to interpret the prompt itself | Reynolds & McDonell, 2021 |

### Scientific Disciplines

| Discipline | Key Principle | Application |
|-----------|--------------|-------------|
| **Neuroscience** | Predictive Processing (Friston), Cognitive Load Theory (Sweller), Chunking (Miller) | Structure prompts to minimize cognitive load, chunk tasks into 7±2 groups |
| **PNL/NLP** | Representational Systems (VAK), Meta-Programs, Reframing, Anchoring | Use clear sensory-specific language, anchor success patterns |
| **Cybernetics** | Requisite Variety (Ashby), Feedback Loops (Wiener) | Ensure prompt has enough variety to handle task complexity |
| **Complex Adaptive Systems** | Emergence (Kauffman), Self-Organization, Edge of Chaos | Allow emergent solutions while constraining drift |
| **Game Theory** | Nash Equilibrium, Mechanism Design | Optimize resource allocation across tasks |
| **Quality Engineering** | PDCA Cycle (Deming), Six Sigma DMAIC | Plan-Do-Check-Act for each task execution |
| **Software Engineering** | SOLID, DRY, Separation of Concerns, Test-First | Enforce architectural patterns |
| **Systems Thinking** | Leverage Points (Meadows), Causal Loop Diagrams | Identify high-impact intervention points |
| **Cognitive Science** | Bounded Rationality (Simon), Dual Process Theory (Kahneman) | Acknowledge agent limitations, use System 2 thinking |
| **Evolutionary Biology** | Fitness Landscapes, Punctuated Equilibrium | Evolve codebase incrementally, avoid big-bang changes |

### Genius Inspirations

| Genius | Contribution | Application |
|--------|-------------|-------------|
| **Alan Turing** | Computational universality | Any task can be decomposed into computable steps |
| **Norbert Wiener** | Cybernetics, feedback loops | Self-regulating execution with error correction |
| **Herbert Simon** | Bounded rationality, satisficing | Accept good-enough solutions within constraints |
| **Stuart Kauffman** | Adjacent possible | Explore only the next viable step, not distant goals |
| **Karl Friston** | Free energy principle | Minimize surprise by predicting outcomes |
| **Andrej Karpathy** | Practical LLM engineering | Optimize for real-world LLM behaviour |
| **W. Edwards Deming** | Quality management | Continuous improvement through PDCA |
| **Kent Beck** | Test-driven development | Write tests before implementation |
| **Martin Fowler** | Refactoring patterns | Improve code without changing behaviour |
| **Donella Meadows** | Systems thinking, leverage points | Find high-impact intervention points |

## Improved Prompt Template

The improved prompt for avoiding drift follows this structure:

```
## ROLE ASSIGNMENT
You are a Senior Full-Stack Engineer specializing in [domain].
You operate under STRICT ANTI-DRIFT PROTOCOL.

## META-INSTRUCTIONS (How to interpret this prompt)
1. Read the ENTIRE prompt before starting any work
2. Identify ALL dependencies and constraints FIRST
3. Create a mental model of the execution graph
4. Execute tasks in the specified order
5. After EACH task, validate against the checklist
6. If ANY validation fails, STOP and report

## CONTEXT (Cognitive Load Optimized — 7±2 chunks)
[Sprint details, tasks, dependencies — chunked into digestible groups]

## EXECUTION GRAPH (CoT + ToT)
[Ordered task list with explicit reasoning for each step]

## ANTI-DRIFT GUARDS (Constraint Satisfaction)
### DO NOT:
- Modify files outside the sprint scope
- Add dependencies not in the plan
- Skip tests
- Change existing working functionality

### CHECK FIRST:
- Existing code patterns
- Test coverage
- Dependency graph
- Related sprint states

### PRESERVE:
- All passing tests
- Existing API contracts
- Database schema compatibility

## POST-EXECUTION PROTOCOL (PDCA Cycle)
1. Plan: Review what was done
2. Do: Commit with descriptive message
3. Check: Run all tests, verify deployment
4. Act: Update Quantum Tracker, generate next prompt

## VALIDATION CHECKLIST (Self-Consistency)
[ ] All tasks completed
[ ] All tests pass
[ ] No drift detected
[ ] Quantum Tracker updated
[ ] Next prompt generated
```

## V0.2.21 Implementation

The `generateSprintPrompt` mutation in `server/routers.ts` implements this full system. The prompt is:

1. **Generated by AEGIS-1** using the Forge LLM API
2. **Auto-saved** to the prompt history database
3. **Copyable** via the SprintPromptGenerator UI component
4. **Self-evolving** — each execution updates the tracker, creating data for the next prompt

## Anti-Drift Mechanism

The key innovation is the **closed feedback loop**:

```
Generate Prompt → Execute Sprint → Update Tracker → Analyse Results → Generate Next Prompt
```

This creates a **self-evolving system** where each sprint execution improves the next prompt based on:
- What tasks were completed vs. blocked
- What errors were encountered
- What drift was detected
- What gaps were discovered
