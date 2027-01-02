---
layout: post
title: "Ontology vs Semantic Layer: What AI Agents Need From Each"
date: 2026-12-28
author: "Extrodata Team"
category: "Context & Semantics"
description: "A plain guide to the difference between an ontology and a semantic layer, when AI agents need both, and how to avoid building more than you need."
reading_time: 4 min read
featured_image: "/assets/images/art/light-crystal-lg.webp"
image:
  path: "/assets/images/share/ontology-vs-semantic-layer.jpg"
  width: 1200
  height: 630
related_service: "/ai-capabilities/data-agents/"
video:
  id: D006de5LkJo
  poster: "/assets/images/video/ontology-vs-semantic-layer.webp"
  length: 1 min 58 sec
---

"Ontology" used to be a word for academics and a few specialist teams. It is now a product name. Snowflake has [Business Ontology](https://docs.snowflake.com/en/user-guide/snowflake-horizon/business-ontology) in preview, Microsoft has an [ontology item in Fabric IQ](https://learn.microsoft.com/en-us/fabric/iq/ontology/overview), also in preview, and Databricks released [Unity Ontology](https://www.databricks.com/company/newsroom/press-releases/databricks-introduces-unity-ontology-open-governed-context-every) in December 2026.

Many organisations have only just finished building a semantic layer. It is fair to ask whether this is something new or the same thing with a better name. The answer is a little of both.

## The short version

A **semantic layer** tells an agent how to calculate something. An **ontology** tells it what things are and how they relate.

| | Semantic layer | Ontology |
|---|---|---|
| Main question | How is net revenue calculated? | What is a customer, and how does it relate to a contract? |
| Contains | Metrics, dimensions, joins | Concepts, relationships, rules, synonyms |
| Scope | Usually one subject area | Usually spans several |
| Output | A number, through a query | Meaning, and a pointer to the right source |
| Typical owner | Data and analytics team | Business domain owners, with data team support |

## An example

Take the question: "Which customers affected by last week's delivery delays are up for renewal this quarter?"

A semantic layer can count late deliveries. It can also report renewals. Those are likely to be two separate models, built by two teams, and neither says that the "account" in one is the "customer" in the other.

An ontology holds that link. It records that a customer places orders, an order has deliveries, and a customer holds contracts with renewal dates. It can also record that "account" and "client" are other names for customer. The agent uses this to plan the question, then goes to the semantic layer for the figures.

So the two do different jobs in the same answer. The ontology finds the route, and the semantic layer does the arithmetic.

## What each one gives an agent

**From the semantic layer, an agent needs:**

- One approved formula for each metric, so it never invents its own
- Correct joins and levels of detail, so totals are not counted twice
- Names and synonyms that match how people ask

**From the ontology, an agent needs:**

- One meaning for each concept across departments
- Relationships it can follow from one subject to another
- Business rules that apply across several metrics, such as how a fiscal quarter is defined
- A link from each concept to the table or metric that implements it

That last link is what makes an ontology useful in practice. Without it, you have a glossary that an agent can read but cannot act on.

## Not every ontology is the same

The word covers several things, and it helps to ask which one is being offered.

- **A governed glossary with relationships.** Snowflake's documentation is clear that its version is this kind. It describes a business glossary with a pragmatic ontology underneath, and says it is not a formal inference engine or a graph database.
- **A model of business entities tied to live data.** Microsoft's version defines entities, relationships and rules, and binds them to data in Fabric. It can be generated from existing Power BI semantic models.
- **A learned context layer.** Databricks combines definitions that teams manage with knowledge extracted automatically from data, documents and usage.
- **A formal ontology.** This uses standards such as RDF and OWL and can support logical reasoning. It is powerful, needs specialist skills, and is more than most reporting agents require.

These products are changing quickly, and several features are still in preview. Check the current status and limits before you design around one.

## Do you need both?

**A semantic layer alone is usually enough** when your agents answer questions about numbers inside one subject area. If your metrics are not yet agreed, this is where to begin. An ontology that points to disputed metrics only spreads the dispute.

**Add an ontology** when you can see one of these problems:

- Agents pick the wrong model because several look right
- Questions regularly cross departments or systems
- The same word means different things to different teams
- Agents are starting to take actions, not only report figures

## How to keep it small

The classic way to fail is to model the entire company before anyone uses the result. A smaller approach works better:

1. Collect real questions that agents get wrong because they misunderstand a term or a relationship.
2. List the concepts those questions need. For a first domain, 10 to 20 is often plenty.
3. Agree one definition and one owner for each.
4. Link each concept to the metric or table that implements it.
5. Test the same questions again, and only add concepts that fix a real failure.

Treat definitions like code. Keep them under version control, review changes, and rerun your test questions before release. Where the platform supports it, export to an open format such as RDF or [Apache Ossie](https://ossie.apache.org/), an incubating project whose ontology support is still in development, so that your definitions are not tied to one supplier.

## The takeaway

An ontology does not replace a semantic layer, and a new product name does not mean you have to start again. Get the metrics right first. Then add the concepts and relationships that your agents are missing, one domain at a time.

For the foundations, see our article on [moving from SSAS to a modern semantic layer](/insights/2026/06/04/ssas-to-modern-semantic-layer.html). For how both fit into a working design, see [data agents](/ai-capabilities/data-agents/).

If you would like to know more about how ontologies and semantic layers could work in your organisation, [get in touch](/contact/).
