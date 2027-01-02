---
layout: post
title: "The Context Layer: Giving AI Agents a Shared Understanding of the Business"
date: 2026-12-26
author: "Extrodata Team"
category: "Context & Semantics"
description: "What a context layer is, what belongs in it, and how to build one so that every AI agent works from the same business definitions, rules and permissions."
reading_time: 4 min read
featured_image: "/assets/images/art/light-agents-lg.webp"
image:
  path: "/assets/images/share/context-layer-for-ai-agents.jpg"
  width: 1200
  height: 630
related_service: "/ai-capabilities/data-agents/"
video:
  id: cCauQ2PEYyc
  poster: "/assets/images/video/context-layer-for-ai-agents.webp"
  length: 7 min 26 sec
  wide: true
---

Ask two AI agents how many active customers you have and you may well get two different numbers. Both can write valid SQL. The trouble is that nobody told either of them what "active" means in your business.

That gap is what the industry now calls the context layer. In December 2026 alone, [Databricks announced Unity Ontology](https://www.databricks.com/company/newsroom/press-releases/databricks-introduces-unity-ontology-open-governed-context-every), which it describes as an open, governed context layer, and [Snowflake put Cortex Sense into public preview](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-09-cortex-sense-preview) to give its agents business context. Microsoft is working on the same problem with [Fabric IQ](https://learn.microsoft.com/en-us/fabric/iq/overview).

The names differ and will probably change again. The design question behind them is worth settling now.

## What is a context layer?

A context layer is the governed place where agents look up what your business means before they act. It sits between your data and the agents that use it, and it answers questions a table schema cannot:

- What does this term mean here, and who agreed it?
- Which table or metric is the approved source?
- Which rules and exceptions apply?
- Is this user allowed to see the answer?

It is easy to confuse with two related ideas. A semantic layer defines metrics and how to calculate them, so it is one part of a context layer. [Context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) is the work of choosing what goes into a model's limited working space at each step. The context layer is where much of that material should come from.

## Why a longer prompt does not solve it

The usual first attempt is to put the definitions into the agent's instructions. That works for one agent. By the fifth, the definition of "active customer" lives in five places, and a change made in one never reaches the others.

There is a technical limit too. Models recall information less accurately as the text they are given grows, an effect often called context rot. Sending every definition to every agent makes answers slower and more expensive, and can make them worse. Agents do better when they fetch the few facts they need for the question in hand.

## What belongs in it

| Part | What it holds | Who should own it |
|---|---|---|
| Metrics | Approved calculations, such as net revenue | Finance and data teams |
| Concepts and relationships | What a customer, order or contract is, and how they connect | Business domain owners |
| Rules and exceptions | Fiscal calendars, eligibility rules, excluded test accounts | The team that sets the rule |
| Trust signals | Lineage, freshness, quality checks, approval status | Data platform team |
| Learned context | Patterns taken from past queries, dashboards and documents | Reviewed by a domain owner |

The last row is where the newer products put much of their effort. They read query history, dashboards and documents, then propose definitions automatically. This saves a great deal of typing. It also means that a popular but wrong dashboard can become a source of truth, so learned context needs a review step before agents rely on it.

## Four design decisions that matter

**1. Approved beats learned.** When a definition signed off by finance conflicts with one inferred from old queries, the approved version should win every time. Agents should also be able to tell which kind they are using.

**2. Permissions follow the user.** An agent should only find context that the person asking is allowed to see. A definition can be sensitive even when it contains no data: the name of an unannounced product, for example. If the context layer has its own separate access rules, they will drift away from the rules on the data.

**3. Agents pull, they are not pushed.** Offer context through a search tool or an API and let the agent ask. The Model Context Protocol (MCP) is a common way to do this, and it lets agents from different suppliers use the same definitions.

**4. Keep a way out.** Your definitions will outlast your current tools. [Apache Ossie](https://ossie.apache.org/), previously called Open Semantic Interchange, is an open specification for exchanging semantic models between platforms. It is still incubating, so test an export before you count on it.

## Where the idea is over-hyped

A context layer does not repair poor data. If two systems disagree about who a customer is, an agent with excellent definitions will still get two answers.

Be careful with accuracy figures as well. Suppliers publish impressive results, but they are measured on their own questions and their own setups. The number that matters is how often agents answer your questions correctly, before and after.

You also do not need to describe the whole company first. Large modelling projects of that kind tend to be out of date before they are finished.

## A sensible way to start

1. Pick one domain and one agent, such as sales reporting.
2. Write down 30 to 50 real questions with answers the business agrees on.
3. Run the agent against them and record what it gets wrong, and why.
4. Add the definitions, rules and source mappings that fix those failures, with a named owner for each.
5. Test again, and repeat the test whenever a definition, model or source changes.
6. Move to the next domain once the first is stable.

The question set is the most valuable part. It shows whether the context layer is working, and it stays useful if you change platform or model.

## The takeaway

Models will keep changing. What your business means by revenue, customer or risk changes far more slowly, and it belongs to you. Keep it in one governed place, give it owners, and let every agent read from it.

If your metrics are still scattered across reports, start there. Our article on [moving to a modern semantic layer](/insights/2026/06/04/ssas-to-modern-semantic-layer.html) covers that step, and our [data agents](/ai-capabilities/data-agents/) page explains how governed definitions fit into an agent design.

If you would like to know more about building a context layer for your AI agents, [get in touch](/contact/).
