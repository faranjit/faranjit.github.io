---
title: What does a harness actually do?
summary: I gave the same small bug to the same model three times. A few invisible spaces and a few lines in my harness changed the story every time.
date: 2027-01-31
topic: ai
draft: true
---

One of my friends read my [previous post](/posts/who-actually-does-the-work/) and gave me honest feedback. It is good for beginners, but if you already know the basics, it doesn't tell you much. What problem does a harness actually solve?

Fair point. Here is the short answer: when an AI coding tool fails, works slowly, or burns through your budget, people usually blame the model. Often it is not the model.

To show why, I built a tiny harness in Python and gave it the "failing login test" from the previous post. Then I broke things a little. The full code and the raw logs are on [GitHub](https://github.com/faranjit/harness-lab), so here is only the core part.

## The tiny project and the tiny harness

First, `auth.js` and `login.test.js`. The bug is easy to see: `login` trims the email, but never lowercases it.

```javascript
// auth.js
const USERS = {
  "alice@example.com": "secret123",
};

export function login(email, password) {
  const normalized = email.trim();
  if (USERS[normalized] !== password) {
    return { status: 401 };
  }
  return { status: 200, token: "tok_abc123" };
}
```
_My real file also had three normal spaces at the end of the normalized line. You will see them in the logs below._

```javascript
// login.test.js
import { describe, it, expect } from "vitest";
import { login } from "./auth.js";

describe("login", () => {
  it("returns 200 for valid credentials regardless of email case", () => {
    const res = login("Alice@example.com", "secret123"); // uppercase A
    expect(res.status).toBe(200);
  });

  it("returns 401 for wrong password", () => {
    const res = login("alice@example.com", "wrong");
    expect(res.status).toBe(401);
  });
});
```

Now the harness. It gives the model (`gpt-6-luna`) three tools and a very simple permission check:

```python
BLOCKED = ["rm -rf", "sudo", "git push"]

def read_file(path: str) -> str:
    return (WORKDIR / path).read_text()

def edit_file(path: str, old_text: str, new_text: str) -> str:
    target = WORKDIR / path
    content = target.read_text()
    target.write_text(content.replace(old_text, new_text))
    return "OK"

def run_command(command: str) -> str:
    proc = subprocess.run(command, shell=True, cwd=WORKDIR, capture_output=True, text=True)
    return (proc.stdout + proc.stderr) or "(no output)"

def is_allowed(name: str, args: dict) -> bool:
    if name != "run_command":
        return True
    return not any(bad in args.get("command", "") for bad in BLOCKED)
```

And the loop itself, with a limit of 8 steps:

```python
def run_agent(user_message: str) -> str:
    messages = [{"role": "user", "content": user_message}]

    for step in range(1, MAX_STEPS + 1):
        data = call_model(step, messages)  # plain HTTP POST, saves raw JSON logs
        reply = data["choices"][0]["message"]
        messages.append(reply)

        tool_calls = reply.get("tool_calls")
        if not tool_calls:
            return reply.get("content") or ""

        for call in tool_calls:
            name = call["function"]["name"]
            args = json.loads(call["function"]["arguments"])
            result = run_tool(name, args) if is_allowed(name, args) else "Permission denied"
            messages.append({"role": "tool", "tool_call_id": call["id"], "content": result})

    return "Stopped: max steps reached"
```

That looks reasonable, right? Let's run it with: `"the login test is failing, fix it"`.

## Run 1: When everything goes right

It solved the bug in **5 steps** and about 5 seconds:

1. **Step 1:** The model didn't start by running tests. It didn't even know what language the project used, so it asked for `run_command({"command": "ls -a"})`.
2. **Step 2:** Now it saw the file names. In a single response, it asked for **three** `read_file` calls (`auth.js`, `login.test.js`, and `package.json`).
   ![3 read_file tool calls requested](./step02_tool_req.png)
3. **Step 3:** After reading the files, it found the bug without running the test and asked for an `edit_file` call. Notice that `arguments` is just text. The model doesn't run anything itself:
   ```json
   "function": {
     "name": "edit_file",
     "arguments": "{\"path\":\"auth.js\",\"old_text\":\"  const normalized = email.trim();   \",\"new_text\":\"  const normalized = email.trim().toLowerCase();\"}"
   }
   ```
4. **Step 4:** The harness edited the file and returned `"OK"`. The model then asked for `run_command({"command": "npm test"})` to check its work.
5. **Step 5:** The tests passed. The model stopped asking for tools and wrote its first actual sentence to me:
   > Fixed `login` to trim and lowercase the email before looking up the user. The login test suite now passes: **2 tests passed**.

In the first four steps it didn't write a single word to me. It only asked for tools. In total, the harness sent **2,424 prompt tokens**.

If you stop here, you may think that writing a harness is easy.

## Run 2: Breaking it with an invisible space

On a Mac, if you hold `Option` while pressing `Space`, you type a non-breaking space (`\u00a0`). In your editor it looks like a normal space, and Node.js runs it without complaints. It is easy to type by accident.

I put a few of these at the start and the end of line 6 in `auth.js`. Then I ran the same prompt with the same model.

**It made up a parameter.** In Step 2, the model asked for `{"command": "npm test", "timeout": 120000}`. My `run_command` doesn't have a `timeout` parameter! My guess is that the model learned this habit during training, because other harnesses have one. Python raised an error, my harness sent the error back as text, and the model fixed its request in the next step. Keep this in mind: an honest error message was enough.

**Then my harness lied.** In Step 4, the model found the bug and called `edit_file`. But it typed normal spaces in `old_text`, not `\u00a0`. Now look at my `edit_file` again:

```python
target.write_text(content.replace(old_text, new_text))
return "OK"
```

When `.replace()` finds no match in Python, it doesn't raise an error. It just returns the same text. So my harness changed **nothing**, saved the same file, and told the model `"OK"`.

**The model believed it.** In Step 5 it ran the tests, and they failed again. In Step 6 it read the file again. In Step 7 it copied the exact `\u00a0` characters into `old_text`, and this time the edit really worked. In Step 8 it asked for `npm test` to check.

And then my harness printed: `Stopped: max steps reached`.

The bug was fixed. I ran the tests myself later, and they passed. But if I had only read that last line, I would have thought that nothing worked. This run used **9,731 prompt tokens**.

## Run 3: Stop lying to the model

What happens if the harness tells the truth? I put a similar trap in `auth.js` and added two lines to `edit_file`:

```python
if old_text not in content:
    return f"Error: '{old_text}' not found in file. Check exact whitespace."
```

This time it finished in 8 steps with **7,095 prompt tokens**. But the way it fixed the file surprised me.

In Step 4, the model mixed up the spaces again. The harness returned the error, so the model didn't waste a step on `npm test`. It read the file again and tried a second time. It got all the `\u00a0` characters right, but added one extra normal space at the end. Rejected again.

So in Step 7 it gave up on `edit_file` and did this with `run_command`:

```bash
python3 - <<'PY'
p='auth.js'
s=open(p, encoding='utf-8').read()
s=s.replace('email.trim()', 'email.trim().toLowerCase()')
open(p,'w',encoding='utf-8').write(s)
PY
npm test
```

My tool said no twice, so the model wrote its own tool. Both tests passed.

I was curious if all of this was just luck, so I ran each version of `edit_file` 10 times. I also tried a third version that accepts small whitespace differences. It typically needed less than half the tokens of the version that lies. Same model, same bug.

And this was a project with a few tiny files. Now imagine a real one. The model wants to read dozens of files with hundreds of lines each, and `edit_file` keeps saying "OK" without changing anything. How many tokens would that burn?

## How do real harnesses solve this?

My harness is a toy, so I looked at two open source ones: OpenCode and Grok Build.

### 1. Accuracy

A bad `edit_file` doesn't only waste tokens. A model that gets wrong information can also make wrong decisions.

[OpenCode's edit tool](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/edit.ts) first looks for an exact match. If there is none, it treats similar quotes, dashes, and spaces as the same, including our `\u00a0`. If that doesn't work either, it ignores the spaces at the end of each line. Both failed edits from Run 3 would have worked there.

If it still finds nothing, it returns an error and, when it can, shows the closest lines in the file. If the text appears more than once, it asks for more context. My tool would change all of them and say "OK".

### 2. Cost

In some of my runs, the model listed the files with `find`. My project is tiny, but the list had 141 lines, and 137 of them were from `node_modules`. The harness sends the whole conversation again in every step, so it sent that list again and again too.

OpenCode gives the model search tools built on ripgrep, which skips the files in `.gitignore` by default. It also [cuts tool outputs](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool-output.ts) that are longer than 2,000 lines or 50 KB.

### 3. Speed and stability

In Run 1, the model asked for three files at once, but my loop read them one by one. With small files, nobody would notice. With three slow test suites, you would wait for all of them in a row. But a harness can't simply run everything in parallel either. If it edits a file and runs the tests at the same time, the tests may see the old code.

My harness also has no retry. In one of those extra runs, a single API request timed out, and the whole conversation was lost.

And if a command never ends, my harness waits forever. OpenCode's [shell tool](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/shell.ts) has a `timeout` for this, and the default is 2 minutes. That is the same `120000` my model made up in Run 2. So maybe it was not a random guess.

### 4. Security

Look at `is_allowed` again. It has three big holes:

- `read_file` is always allowed, and nobody checks the path. My `.env` file with my API key is one folder above `login-demo`. If the model asks for `read_file("../.env")`, it gets my key.
- `edit_file` is always allowed too. The model can change the `"test"` script in `package.json` to anything it wants, and then run `npm test`, which is allowed.
- I block `rm -rf`, but not `rm -fr` or `find . -delete`.

And remember Step 7 in Run 3. My `edit_file` said no, so the model used Python instead. It fixed the right file, but it could have changed another one. Rules on one tool don't help much if the shell is open.

[Grok Build](https://github.com/xai-org/grok-build/blob/a28ee2b2063426e8816e380ccea528b9de95e5da/crates/codegen/xai-grok-pager/docs/user-guide/18-sandbox.md) has two layers for this. Permissions decide which commands can run. An optional sandbox then lets the operating system limit what those commands can touch, even if they start another program. With its `strict` profile, Python could still edit my project, but it could not read my `.env` file one folder above.

A fun detail: Grok Build also includes [tools ported from OpenCode and Codex](https://github.com/xai-org/grok-build/blob/2bdd1d6a6369de0e8c68132ea4539e9abd9e14a8/crates/codegen/xai-grok-tools/THIRD_PARTY_NOTICES.md). Even big companies don't write all of this from scratch.

## Bonus: What about plan mode?

I use plan mode a lot and you probably do too. Honestly, for a long time I thought it was a feature of the model. But it isn't. The harness adds a few instructions like "don't change any files", and rejects the edits if the model tries anyway.

In both [OpenCode](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/plugin/plan.ts) and Grok Build, the model can still write a plan file, but edits to other files are blocked. And do you remember the Python trick from Run 3? Grok Build's [plan mode docs](https://github.com/xai-org/grok-build/blob/2bdd1d6a6369de0e8c68132ea4539e9abd9e14a8/crates/codegen/xai-grok-pager/docs/user-guide/19-plan-mode.md#edits-during-plan-mode) openly say that it blocks the edit tools, but doesn't check if a shell command writes to a file. It is the same open door.

## The harder jobs I didn't even try

Reading, editing, and running commands are only the basics. Real harnesses also have much harder jobs. These three are the ones I would miss first in a real project.

### Long conversations

My harness sends everything again in every step. For an 8-step bug that is fine. But if you work on a feature for hours, the conversation doesn't fit into the model's context anymore.

So the harness has to decide what the model can forget. This is called compaction. By default, Grok Build does it [when the context is 85% full](https://github.com/xai-org/grok-build/blob/2bdd1d6a6369de0e8c68132ea4539e9abd9e14a8/crates/codegen/xai-grok-pager/docs/user-guide/04-slash-commands.md). [OpenCode](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/session/compaction.ts) asks a model to write a summary with the goal, the decisions, the finished work, and the next step, and it keeps the latest messages as they are. The hard part is that a summary always loses something. If it loses the wrong detail, the model continues with a wrong picture, just like it did after my fake "OK".

### Subagents

Sometimes the model has to search through a hundred files to answer one small question. Without help, everything it reads stays in the conversation.

A harness can start a [subagent](https://github.com/xai-org/grok-build/blob/2bdd1d6a6369de0e8c68132ea4539e9abd9e14a8/crates/codegen/xai-grok-pager/docs/user-guide/16-subagents.md) for this. It is another agent loop with its own empty context. It does the search, and usually only a summary comes back to the main agent. Several of them can work at the same time. But now the harness has new problems: what should each one know, what is it allowed to do, and what happens if two of them edit the same file?

### Undo

In Run 3, the model changed my file with its own Python script. What if that script had broken five other files?

In a git project, OpenCode takes [snapshots](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/snapshot.ts) of the project files while the agent works, so you can go back to an earlier message and restore the files too. My harness can't undo anything. If I didn't commit my code before the run, I have a problem.

## So who checks the work?

The model was the same in every run. What changed was the code around it.

But there is still one big problem in my loop. Run 1 stopped because the tests passed and the model said it was done. What if the model couldn't fix `auth.js`, and changed the test instead? It could open `login.test.js` and replace `toBe(200)` with `toBe(401)`.

The tests would pass. The harness would stop. The model would tell me that the bug is fixed.

So who actually checks the work?
