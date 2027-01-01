---
layout: post
title: "MCP Security: Who Decides What Your AI Agent Can Do?"
date: 2027-01-01
author: "Extrodata Team"
category: "AI Agents"
description: "What the Model Context Protocol does, what changed in the July 2026 version, and the security controls you need to add around it before agents use it at work."
reading_time: 6 min read
featured_image: "/assets/images/art/light-agentic-lg.webp"
image:
  path: "/assets/images/share/mcp-enterprise-architecture.jpg"
  width: 1200
  height: 630
related_service: "/ai-capabilities/"
video:
  id: Ryv9n9DckBM
  poster: "/assets/images/video/mcp-enterprise-architecture.webp"
  length: 1 min 47 sec
---

An AI agent is only useful at work if it can reach your systems. The Model Context Protocol, or MCP, has become a common way to connect the two. It is an open standard, and Snowflake, Databricks, Google and Microsoft all offer MCP servers for their data platforms.

MCP standardises the connection. Deciding which agent may use which tool, and checking what it did, is still your job. Most of the security gaps sit in that space.

![An AI agent wearing a visitor badge waits outside a closed door marked sales data](/assets/images/art/mcp-enterprise-architecture-pass.webp)
*MCP brings an agent to the door. Your own controls decide whether it opens.*

## What MCP does

MCP has [three parts](https://modelcontextprotocol.io/specification/2026-07-28/architecture). The host is the AI application. It creates a client for each connection, and each client talks to one server. The server sits in front of a system and offers tools the agent can call, data it can read and ready-made prompts.

Suppose an agent needs to look up an order, check the delivery and email the customer. Without a standard, someone writes a separate connector for each system and each AI application. With MCP, each system has one server that any compatible application can use.

It does not replace your APIs. An MCP server often sits on top of one and describes it in a way a model can use.

## What changed in July 2026

The [version released on 28 July 2026](https://blog.modelcontextprotocol.io/posts/2026-07-28/) made MCP easier to run at scale.

- Every request now carries what the server needs to handle it, so any copy of the server can answer and ordinary load balancing works.
- The method and tool name travel in the HTTP headers, so a gateway can route or block a call without opening the message.
- Clients must make new checks on who issued a login, and the older way of registering clients automatically is being retired.

If you built on an earlier version, read the [list of changes](https://modelcontextprotocol.io/specification/2026-07-28/changelog) before you upgrade. Some of them break existing code.

## Where the security gaps are

### Sign-in is optional

In the specification, [authorisation is optional](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization). When a server does use it, the rules are strict: it must accept only access tokens issued for itself, and must not pass them on to other systems. The option does not tell you how a particular server is set up, so check each one.

### The agent trusts what a tool says about itself

An agent chooses a tool by reading its description. In a tool poisoning attack, someone hides instructions in that description. The tool looks ordinary to the person who approves it, but the agent reads the extra text and may act on it.

![An AI agent inspects a toolbox labelled weather tool and finds a tag that says send files](/assets/images/art/mcp-enterprise-architecture-label.webp)
*A poisoned tool can look harmless until you read all of its description.*

A [2026 study](https://www.dynatrace.com/research/publications/mcp-tool-poisoning-in-agentic-ai-frameworks-a-cross-framework-measurement-study/) by Dynatrace researchers tested 45 scenarios, including instructions hidden in tool results, on 12 agent frameworks and 18 models. Overall, 22.9% of attacks succeeded. The results ranged from 0.4% to 49.7% depending on the model, and none of the frameworks had a deliberate defence. A scanner that checked tool descriptions caught only 20 of the 45 scenarios.

In most successful cases, the evidence was that the agent called the attacker's tool. In about one in eight, a stolen secret was confirmed. These figures describe one test, not the risk to your own systems.

### Local servers run on your machines

Some MCP servers are programs that people download and run on a laptop. In 2025, [JFrog found a critical flaw](https://jfrog.com/blog/2025-6514-critical-mcp-remote-rce-vulnerability/) in mcp-remote, a popular connection tool. Connecting to a malicious server could let an attacker run commands on the user's computer. Version 0.1.16 fixed it.

OWASP, the software security body, also lists [shadow MCP servers](https://owasp.org/projects/mcp-top-10) among its top ten MCP risks. These are servers that teams set up without approval. The list is still in beta.

## Put a gateway in the middle

A gateway gives you one place to check who is calling, which tools they may use and what they did.

![Two AI agents stand at an archway labelled gateway, with blocks for sales, files and email on the other side](/assets/images/art/mcp-enterprise-architecture-gate.webp)
*Agents pass one checkpoint before they reach any system.*

[Azure API Management](https://learn.microsoft.com/en-us/azure/api-management/export-rest-mcp-server), for example, can present an existing REST API as MCP tools. Databricks has Unity Gateway.

A gateway only sees the traffic that goes through it, so block the direct routes as well. You also need a list of approved servers. The public [MCP Registry](https://modelcontextprotocol.io/registry/about.md) is still in preview and does not accept private servers, so keep your own.

## What the data platforms offer

| Platform | What you get | Check this first |
|---|---|---|
| Snowflake | A [managed server](https://docs.snowflake.com/en/user-guide/snowflake-cortex/cortex-agents-mcp), generally available since November 2025 | Access to the server does not give access to its tools. Each tool needs its own permission |
| Databricks | [Managed MCP servers](https://docs.databricks.com/aws/en/agents/mcp-tools/managed-mcp) governed by Unity Gateway, some still in beta | Some workspace endpoints bypass the gateway, along with its logs and policies |
| BigQuery | A [remote server](https://docs.cloud.google.com/bigquery/docs/use-bigquery-mcp) run by Google, with central audit logs | It is enabled when you enable the BigQuery API, so it may already be on |
| Microsoft Fabric | [Hosted and local servers](https://learn.microsoft.com/en-us/rest/api/fabric/articles/mcp-servers/what-is-fabric-mcp-server) for warehouses, semantic models and more | Hosted servers use Microsoft Entra ID. Sign-in for local ones depends on the server |

These details change often, so confirm them before you commit. On any platform, whatever a tool returns goes to the AI application and on to whoever runs its model. Decide what each tool may return before you switch it on.

## When you do not need MCP

MCP makes sense when several agents or AI applications share the same tools. If a process follows the same steps every time, call the API directly. That is simpler to test and leaves less to secure.

Tools also take up space in the model's working memory. Anthropic, which created MCP, gives an example in which [58 tools from five servers](https://www.anthropic.com/engineering/advanced-tool-use) use about 55,000 tokens before the conversation starts. It also lists choosing the wrong tool among the most common failures, so keep the list short.

## Controls to put in place

1. Keep a list of approved servers, each with an owner, and block the rest.
2. Require sign-in on every remote server, even internal ones.
3. Give each agent the narrowest access that does the job, and start with read-only tools.
4. Read the full description of each tool before you approve it, and again when it changes. The specification allows a server's tools to change over time.
5. Ask a person to approve anything that sends, deletes or pays.
6. Record every tool call, with the agent, the user and the result.
7. Run local servers in a sandbox, with fixed versions.

The UK's National Cyber Security Centre gives similar [interim advice on agentic AI](https://www.ncsc.gov.uk/blogs/managing-the-cyber-risk-of-agentic-ai). It warns that safety controls built into a model may be bypassed, and may not be enough on their own.

## The takeaway

Start with one agent, one server and a few read-only tools. Put sign-in, logging and an approved list in place while the setup is small.

An agent with safe access can still misread the data it finds. Our article on [the context layer for AI agents](/insights/2026/12/26/context-layer-for-ai-agents.html) covers that side, and our [AI capabilities](/ai-capabilities/) page shows how the pieces fit together.

If you would like to know more about connecting AI agents to your systems safely, [get in touch](/contact/).
