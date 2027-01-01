---
title: Who actually does the work? LLM or something else?
summary: Model, harness, agent, MCP and RAG, explained with one failing login test.
date: 2026-12-30
topic: ai
---

A few days ago I was talking about AI with three friends: two QA engineers and an iOS engineer. At some point the word "harness" came up. One of them tried to explain it, but what he described sounded more like a platform. Then I said "Cursor is a harness" (it's called Grok Build now, but we all still say Cursor), and they didn't believe me at first. I hear the same confusion about words like agent, harness and inference, so I want to explain how I understand them.

Let's say you open Cursor and type: the login test is failing, fix it. Who actually does the work?

First, there is the model, the LLM, like Claude Opus or GPT. It does only one thing: it reads text and predicts the next piece of text, called a token. It can't open your files or run your tests. It also remembers nothing between two requests.

The model runs on big GPU machines somewhere else. Running it to get an answer is called **inference**, and the software that does this for many users is the inference server.

Then there is the **harness**. That's Cursor or Claude Code, a normal program like the ones we write. It's easy to think of Cursor as a platform or an editor. It started as an editor, but today it usually opens with a chat box, and the editor is one click away. But the part that works with the model is the harness: it sends your message, gives the model its tools, runs what the model asks for, and decides what is allowed. Take the harness away and you only have a model that writes text.

Maybe people expect something big when they hear the word "harness", but at its core it can be as simple as a loop.

```python
messages = ["the login test is failing, fix it"]

while True:
    reply = call_model(messages, tools)    # HTTP request to the inference server
    messages.append(reply)

    if not reply.tool_calls:               # the model asked for nothing, so we stop
        break

    for call in reply.tool_calls:
        if is_allowed(call):
            result = run(call)             # the harness does the real work
        else:
            result = "Permission denied"
        messages.append(result)
```

The harness also tells the model which tools it can ask for, such as "read a file" or "run a command". So the model doesn't run the test. It answers with something like this:
```json
{
  "tool": "run_command",
  "arguments": { "command": "npm test login" }
}
```

So the model answers: please run the login test. That is a tool call. It's only a request, written as text. The harness checks if it's allowed, runs the test, and sends the result back.
There is no open connection where the model waits for the result. The model is stateless and doesn't remember anything, so the harness makes a new call each time and sends the whole conversation again. And that's the **context**.

```
Request 1:
  user:   the login test is failing, fix it

Request 2:
  user:   the login test is failing, fix it
  model:  run_command("npm test login")
  tool:   FAIL: expected 200, got 401

Request 3:
  user:   the login test is failing, fix it
  model:  run_command("npm test login")
  tool:   FAIL: expected 200, got 401
  model:  edit_file("auth.js", ...)
  tool:   OK
```
When it gets too long, the harness has to cut or summarize it (compaction), and that's one reason the agent sometimes "forgets" what you said an hour ago.

Back to our test. The model reads the error and asks for a code change. The harness makes the change and runs the test again. The loop stops when the model asks for no more tools. Usually that means the test passes, but the model can also stop too early and say it's done when it isn't.

That whole thing, a model using tools in a loop to reach a goal, is what I call an **agent**.

So the model is the brain, the harness is the body, and the agent is the two of them doing a job together.

## Where do the tools come from? (MCP)

Some tools, like "read a file", are built into the harness. But what if the bug is described in a Jira ticket? Someone has to connect Jira to Cursor, then to Claude Code, then to every other harness.

MCP solves this. It is a standard way to connect tools to a harness, a bit like USB. Someone writes one Jira MCP server, and every harness that supports MCP can use it. You only add it to the config:
```json
{
  "mcpServers": {
    "jira": { "command": "npx", "args": ["example-jira-mcp-server"] }
  }
}
```

After that, the harness talks to the server:
```
harness → Jira server:   tools/list                      "what can you do?"
Jira server → harness:   get_ticket, add_comment

model → harness:         get_ticket("LOGIN-42")          a normal tool call
harness → Jira server:   tools/call get_ticket           the harness passes it on
Jira server → harness:   "Login returns 401 after the token change"
```

## What if the model doesn't know something? (RAG)

The model knows what it saw during training. It has never seen your company's internal docs. You could paste all of them into the context, but often they won't fit. Even when they do, you pay for every token, and most of the pages have nothing to do with the login bug.

***RAG*** means: first search for the few pages that matter, then add them to the prompt.
```
question = "How long is our login token valid?"

pages = search(company_docs, question, limit=3)    # find the most relevant pages

prompt = f"""Answer using these pages:
{pages}

Question: {question}"""

answer = call_model(prompt)
```

It's like an open-book exam. The student didn't get smarter, but now the right page is on the desk. The model didn't learn your docs either, and the next request starts from zero again. This also means that if the search finds the wrong page, the answer will probably be wrong too.

## Why does it matter?

Because when something goes wrong, you know where to look:

- It forgot what you said: that's the context. Start a new chat or write it in a notes file.
- It can't see your Jira ticket: it needs a tool, not a better model.
- It gives wrong answers about your docs: check what the search found first.
- It ran a command you didn't want: that's the harness and its permissions.
- It had everything it needed and still got it wrong: now try another model.

## Things people mix up

| People say | What is actually true |
|---|---|
| "Cursor is an AI model" or "a platform" or "an editor" | Cursor is a harness. The model is a separate part, and you can change it. |
| "Cursor is smarter than Claude" | Cursor is a harness, and Claude can be the model inside it. |
| "Claude ran my tests" | The model asked for it. The harness ran them. |
| "It learned from my correction" | The model didn't change. Your correction is only in the context, or in a notes file the harness loads again. |
| "MCP is a kind of agent" | MCP is a standard way to connect tools to a harness, a bit like USB. |
| "We trained it on our docs" | Usually it's RAG: the system finds the right pages and adds them to the prompt. |
| "Reasoning models work differently inside" | They still write tokens one by one. They are trained to write their thinking first. |

If you remember one thing: the model only writes text. Everything that really happens on your computer is done by the harness.

In the next post, I built a tiny harness and broke it to see what happens: [What does a harness actually do?](/posts/what-does-a-harness-actually-do/)