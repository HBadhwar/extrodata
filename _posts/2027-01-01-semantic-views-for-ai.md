---
layout: post
title: "Semantic Views for AI: How Data Platforms Now Describe Business Meaning to Agents"
date: 2027-01-01
author: "Extrodata Team"
category: "Context & Semantics"
description: "How Snowflake, Databricks, BigQuery and Microsoft Fabric let you define metrics inside the data platform for AI agents, and how to avoid being locked in."
reading_time: 5 min read
featured_image: "/assets/images/art/light-analytics-lg.webp"
image:
  path: "/assets/images/share/semantic-views-for-ai.jpg"
  width: 1200
  height: 630
related_service: "/ai-capabilities/data-agents/"
video:
  id: MN12CEjg3c8
  poster: "/assets/images/video/semantic-views-for-ai.webp"
  length: 1 min 53 sec
---

For years, the definition of revenue lived in a reporting tool. That was fine while people read reports. AI agents often skip the report and query the data directly, so they never see the definition.

The main data platforms have responded by moving business definitions into the platform itself, next to the tables. Snowflake calls these semantic views. Databricks calls them metric views. Google and Microsoft have their own versions. In each case you define a metric once, and people, dashboards and agents all use it.

![An AI agent asked for last month's revenue finds three different figures and picks the agreed one](/assets/images/art/semantic-views-for-ai-three.webp)
*One question, three possible answers. Example figures.*

## What problem does this solve?

Give an agent a table with a column called `amt_ttl_pre_dsc` and it has to guess. It might work out that this is an amount before discount. It cannot know whether your company reports revenue before or after discounts, or which orders to leave out.

A semantic view answers those questions in a form a machine can read. It normally includes:

- Metrics, with the approved calculation
- Dimensions, the ways a metric can be grouped, such as region or month
- Relationships, so that tables are joined correctly
- Descriptions and synonyms, so that "sales" and "turnover" lead to the right place

The agent still interprets the question, but it no longer has to invent the formula.

![An AI agent opens the one clearly labelled drawer, marked revenue, in a wall of blank ones](/assets/images/art/semantic-views-for-ai-drawer.webp)
*With clear names and descriptions, the agent can find the right definition.*

## How the main platforms do it

| Platform | Feature | Worth knowing |
|---|---|---|
| Snowflake | [Semantic views](https://docs.snowflake.com/en/user-guide/views-semantic/overview) | Stored as database objects. Used by Cortex Agents and can be queried with SQL. [Building one view from others](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-11-semantic-views-composability-preview) entered preview in December 2026 |
| Databricks | [Metric views](https://docs.databricks.com/aws/en/metric-views/) | Governed in Unity Catalog. Can hold synonyms and display names for agents, and can be queried from external BI tools such as Power BI and Tableau. Joining them to other tables in SQL is in beta |
| BigQuery | [Measures in BigQuery Graph](https://docs.cloud.google.com/bigquery/docs/graph-measures) | Metrics are defined on a graph of business entities, and stay correct when joins repeat rows. [Generally available since November 2026](https://cloud.google.com/blog/products/data-analytics/bigquery-measures-ga-unifying-bi-metrics-and-knowledge-graphs), though not in every BigQuery edition |
| Microsoft Fabric | [Semantic models and semantic views](https://learn.microsoft.com/en-us/fabric/iq/overview) | Power BI semantic models are well established. Semantic views, which keep definitions alongside data in OneLake, are in preview |

![A block labelled semantic view sits on top of a block labelled tables, with an AI agent above both](/assets/images/art/semantic-views-for-ai-stack.webp)
*The semantic view sits between the tables and the agent.*

If you use several platforms, a separate layer is also an option. The [dbt Semantic Layer](https://docs.getdbt.com/docs/use-dbt-semantic-layer/dbt-sl), for instance, defines metrics outside any one warehouse and makes them available to AI tools through an MCP server. It needs a dbt Starter or Enterprise account.

Feature lists change monthly, so confirm the current status and limits in the documentation before you commit.

## Does it make agents more accurate?

The evidence so far says yes, up to a point. In a [2026 benchmark](https://arxiv.org/abs/2604.25149), three leading AI models answered 100 business questions, first with only the table structure and then with a short document of definitions as well. Correct answers rose from between 45.5% and 50.5% to between 67.7% and 68.7%.

Two cautions apply. The test used one retail dataset and a hand-written document, so it measured the value of the definitions and did not compare platforms. And even with the definitions, about a third of the answers were still wrong.

There is also a limit on coverage. As [dbt Labs points out](https://docs.getdbt.com/blog/semantic-layer-vs-text-to-sql-2026), a semantic layer can only answer questions about what has been modelled.

## In the platform or outside it?

Inside the platform suits you when most of your data is in one place. Security, lineage and definitions are managed together, and there is less to run.

A separate layer suits you when the same metric has to work across several platforms. The price is another system to secure and maintain, and another place where permissions have to match.

Many organisations will end up with a mixture. Give each metric one home. Two official definitions of revenue in two tools is the problem you were trying to fix.

## Avoiding lock-in

Metric definitions take real effort to agree. You do not want to agree them again because you changed platform.

[Apache Ossie](https://ossie.apache.org/), formerly Open Semantic Interchange, aims to help. It is an open specification for exchanging metrics, dimensions and relationships between tools. It is still an incubating project, and moving a simple model is very different from moving one full of platform-specific functions.

Until that matures, some simple habits protect you:

- Keep definitions as text files under version control
- Record the business meaning in plain words alongside the formula
- Avoid platform-specific functions where a standard one will do
- Test an export once, early, with your most complicated metric

## What makes a view work well for agents

A model built for dashboards does not automatically suit an agent. A few changes help:

1. **Keep it focused.** A view that covers one subject with clear names gives an agent fewer ways to go wrong than one that covers everything.
2. **Write descriptions for a newcomer.** Say what a metric includes, what it leaves out, and when not to use it.
3. **Add the words people really use**, including abbreviations.
4. **Include worked examples** of real questions with approved queries, where the platform supports it.
5. **Check permissions as the end user.** Find out whether a query runs with the rights of the person asking or of the view's owner. The answer varies, and it decides who can see what. In Snowflake, for example, a semantic view [runs with its owner's rights by default](https://docs.snowflake.com/en/user-guide/views-semantic/callers-rights) when queried with SQL, while Cortex Agents always check the person asking.
6. **Test before every release.** Keep a set of questions with known answers and run it whenever the view, the model or the data changes.

## What it will not do

A semantic view will not settle an argument about what a metric means. People have to do that first. It will not correct poor source data. It also does not explain how concepts relate across the whole business, which is the job of an ontology.

It does tackle a common cause of wrong answers, which is an agent making up its own calculation.

## The takeaway

Choose ten metrics that people argue about. Agree them, define them once in the platform you already use, and point one agent at them. Measure how many questions it answers correctly before and after.

Our article on [moving from SSAS to a modern semantic layer](/insights/2026/06/04/ssas-to-modern-semantic-layer.html) covers migration in more detail, and our [data agents](/ai-capabilities/data-agents/) page shows where semantic definitions fit in the wider design.

If you would like to know more about preparing your business metrics for AI agents, [get in touch](/contact/).
