# Terminal Scripting Language

This project includes a lightweight scripting language for executable files in the mock filesystem.

## Quick Start

1. Open terminal.
2. Create a file and mark it executable with a command that already creates executable files in defaults, or by editing defaults in code.
3. Put script lines inside the file.
4. Run it like this:

```bash
./my-script
```

You can pass arguments:

```bash
./my-script hello 42
```

## Script Execution Model

- Scripts run line-by-line.
- Empty lines are ignored.
- Lines starting with `#` are comments.
- Labels are non-executing marker lines.
- Commands in scripts execute in non-interactive mode.
- Script runs currently have no hard execution limits.

## Built-in Script Variables

- `$1` ... `$N`: positional arguments.
- `$argc`: number of passed arguments.
- `$*`: all arguments joined by spaces.
- `$script`: script command token used to execute the script.

Examples:

```bash
set first $1
echo first arg is $first
echo arg count: $argc
echo all args: $*
```

## Directives

### `set <name> <value...>`
Set a script variable.

```bash
set name Lucy
set message hello from script
```

### `add <name> <number>`
Add a number to a numeric variable.

```bash
set i 1
add i 1
```

### Labels
Two forms are supported:

```bash
:start
label start
```

### `goto <label>`
Jump to a label.

```bash
goto start
```

### `ifeq <left> <right> goto <label>`
Jump only if left equals right.

```bash
ifeq "$mode" "debug" goto debug_block
```

### `ifneq <left> <right> goto <label>`
Jump only if left does not equal right.

```bash
ifneq $i $limit goto loop
```

### `win.create <id> <title...>`
Create a new script-managed window.

```bash
win.create demo "My Script Window"
```

### `win.html <id> <html...>`
Set the window body HTML content.

```bash
win.html demo "<h2>Hello</h2><p>Generated from script.</p>"
```

### `win.title <id> <title...>`
Update a script window title.

```bash
win.title demo "Updated Title"
```

### `win.open <id>` and `win.close <id>`
Show or hide a script window.

```bash
win.open demo
win.close demo
```

### `win.remove <id>`
Remove a script window from the desktop.

```bash
win.remove demo
```

## Environment Variables

Normal shell-style env expansion still works in command handlers that support it.
For example:

```bash
echo $PATH
echo $PWD
```

Script variable replacement preserves unknown tokens, so env vars like `$PATH` continue to work.

## Full Example

```bash
# Run with: ./counter 5
set limit $1
ifeq "$limit" "" goto use_default
goto start

:use_default
set limit 3

:start
set i 1
echo counting to $limit

:loop
echo step $i
add i 1
ifneq $i $limit goto loop

echo done at $i
win.create counter "Counter Result"
win.html counter "<h2>Counter Done</h2><p>limit=$limit</p><p>final_i=$i</p>"
win.title counter "Counter Summary"
win.open counter
```

## Execution Behavior

- There are no hard limits on script depth, lines, or loop steps.
- Infinite loops are possible if your flow logic does not terminate.
- Prefer adding explicit loop exits when using `goto` + conditions.

## Useful Commands While Developing Scripts

```bash
help
man scripts
ls
cat my-script
nano my-script
which my-script
browser https://example.com
open https://example.com
```

## Known Limitations

- No functions in the language yet.
- No arrays/objects.
- No file permissions command like `chmod` yet.
- No pipes in script directives themselves (use normal commands where available).

## Tip

Use the default tutorial scripts to learn fast:

- `./tutorial-shell`
- `./script-playground 5` (creates a rendered window with HTML output)
