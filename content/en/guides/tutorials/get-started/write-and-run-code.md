---
title: "Write and Run Code | Cloud"
slug: /write-and-run-code
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Open a Zilliz Studio notebook, write Python in cells, run a single cell or the whole notebook, read outputs and errors, and rerun safely after edits or restarts. | Cloud"
type: origin
displayed_sidebar: default
token: cloud-write-and-run-code
sidebar_label: "Write and Run Code"
sidebar_position: 3
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/write-and-run-code/source.md"
channel: next
sidebar_custom_props:
  channel: next

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# Write and Run Code

A notebook is where you write and run Python in Zilliz Studio. The editor keeps your code and its results together in **cells**, and the notebook's compute — such as the Sandbox or a connected Spark or Ray environment — runs the code in the cells you execute. Each cell shows its output directly below it, so you can check the result before you move on.

This page explains how to open a notebook, run one cell or the whole notebook, read outputs and errors, and rerun safely after you change code. To create or organize notebooks first, see [Create and Manage Notebooks](./create-and-manage-notebooks). To start from a runnable example instead of a blank notebook, see [Explore the Gallery](./zilliz-studio-gallery).

## Before you start\{#before-you-start}

You need:

- A project and region where you want to work. See [Manage Projects](./manage-projects).
- A personal key in the organization. Notebooks use this key to call the APIs for each region. To create one, see [Manage API Keys](./manage-api-keys).
- A notebook with at least one code cell. To create one, see [Create and Manage Notebooks](./create-and-manage-notebooks).
- Notebook compute in **Running** status. The compute starts when the notebook is created and stays available while you work. For compute sizes and service access, see [What Is Zilliz Studio?](./what-is-zilliz-studio).

## Open a notebook and understand cells\{#open-a-notebook-and-understand-cells}

<Procedures>

1. Open **Notebooks** in Zilliz Studio and select the project where you want to work.

1. Select a notebook to open it in the editor.

1. Check the compute selector at the top of the editor. It shows the compute the notebook uses, such as `1 vCPU · 2 GiB · Free`, and the compute status. Wait for the status to be **Running** before you run cells.

</Procedures>

The notebook editor is organized into cells:

- A **code cell** holds Python code. A new notebook starts with one empty Python cell, and you can add more cells as your workflow grows.
- An **output area** appears under each code cell and shows what the code produced, such as printed text or a table.
- Cells in a notebook share one Python session. A variable, import, or connection defined in an earlier cell is available in the cells after it, as long as the session is still running.
- Cells that only hold text or notes are not executed. Use them to document what the code does.

![A notebook editor with a code cell and its output directly below the cell, with the code cell and the output labeled](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/50d77424d3679d7eac125efa1db0dce991e2d74d49addb4d01d88d3e0fbe621c.png)

The top of the editor also has **Run All** and **Save Version** controls. **Run All** executes the cells for you in order, and **Save Version** snapshots the notebook when your results look right.

## Run a single cell\{#run-a-single-cell}

Running one cell is the usual way to build a notebook step by step: you run a cell, inspect its output, and write the next cell based on what you see.

<Procedures>

1. Select the code cell you want to run.

1. Click **Run** in the cell. The cell shows a running status while the code executes.

1. Wait for the run to finish, then read the output below the cell.

</Procedures>

For example, a cell that defines a message and prints it:

```python
message = "Hello from Zilliz Studio"
print(message)
```

The output appears under the cell:

```text
Hello from Zilliz Studio
```

Because cells share one session, `message` is now defined for the rest of the notebook. A later cell can use it without running this cell again, until the session restarts.

## Run the whole notebook\{#run-the-whole-notebook}

Use **Run All** when you want to execute every code cell in order from the top of the notebook — for example, when you reopen a notebook after a restart, when you changed several cells at once, or when you want to confirm the whole workflow works from a clean session.

<Procedures>

1. Check that the compute status is **Running**.

1. Select **Run All** at the top of the editor.

1. Watch the cells as they run in order, and inspect the output of each cell as it appears.

</Procedures>

Cells run in notebook order, so a cell that reads a variable runs after the cell that defines it. Keep setup cells, such as imports and data loads, at the top so later cells can rely on them.

Running cells in the editor executes the current draft. It does not create a Pipeline Run, and it does not change saved Versions. See [Key Concepts](./zilliz-studio-key-concepts) for how drafts, Versions, and Pipeline Runs relate.

<Admonition type="warning" title="Check for side effects before you run all cells">

Run All executes every code cell, including cells that download data, create resources, overwrite files, or call metered services. Review the notebook for these writes before you run it, especially on data or resources you care about. Prefer a test project for first runs.

</Admonition>

## Read outputs and errors\{#read-outputs-and-errors}

While a cell runs, it shows a running status. When the run finishes, the output area under the cell shows the result. Many cells end quietly — imports and assignments produce no output, so an empty output area after a successful run is normal.

When a cell fails, the output area shows a Python error report instead of a result:

- The **last line** names the error type and message, such as `NameError: name 'deduped' is not defined`. Start here.
- The **lines above** the last line show the chain of calls that led to the error, which helps you find the cell and the statement that failed.
- A `NameError` usually means the code refers to something the current session has not defined yet — often because an earlier cell has not run since the last restart.

Fix the code, or run the earlier cells the error points to, then run the failed cell again. The AI Assistant in the editor can explain cells, suggest edits, and help diagnose failures.

## Fix code and rerun safely\{#fix-code-and-rerun-safely}

Editing a cell does not rerun it. After you change code, run the cell again so the new code executes and later cells pick it up.

- **Rerun in order.** If the failed cell depends on variables from earlier cells, run those cells again first, or use **Run All** to rebuild the whole session in notebook order.
- **Rerun with side effects in mind.** Running a cell again repeats everything it did before. A cell that downloads data downloads it again; a cell that writes a file, a collection, or a Volume path can overwrite the earlier result or append to it. Read the write operations in a cell before you rerun it.
- **Keep credentials out of cells.** Store settings in Variables and credentials in Secrets, which notebooks read at runtime. Secrets are encrypted and redacted from outputs. See [Variables and secrets](./create-and-manage-notebooks#variables-and-secrets).

<Admonition type="info" title="What a restart changes">

Restarting the compute clears the Python session: variables, imports, and connections defined by earlier cells are gone, and code that refers to them fails with a `NameError` until you run those cells again. Your notebook itself is not affected — the code and outputs stay in the draft, and files that earlier runs wrote to a Volume stay in place. Run the earlier cells in order, or use **Run All**, to rebuild the session.

</Admonition>

## What happens after a restart or reload\{#what-happens-after-a-restart-or-reload}

Reopening a notebook, reloading the browser page, or restarting the compute does not lose your work:

- The draft — cells, code, notes, and outputs — is still in the notebook when you open it again.
- The Python session starts empty. Nothing is defined until you run the cells that define it. If a cell fails with a `NameError` after you reopen a notebook, run the earlier cells in order to rebuild the state it needs.
- Files that earlier runs wrote to Volumes are not cleared by a restart, so data your notebook saved is still there.

This is why a notebook can fail after a reload even though it ran cleanly before: the code is intact, but the session state it depends on is not. Running the notebook from the top restores that state.

## Choose between running a cell and Run All\{#choose-between-running-a-cell-and-run-all}

| Situation | What to use | Why |
| --- | --- | --- |
| Building or debugging a workflow | Run a single cell | You inspect one step at a time and avoid rerunning cells that already succeeded. |
| Changing one cell, such as a parameter | Run that cell only | The rest of the session keeps its state, so you get the new result quickly. |
| Reopening a notebook after a restart | Run All | The session is empty, and the cells rebuild their state in order from the top. |
| Preparing to save a Version | Run All | You confirm the whole notebook works from a clean session before you snapshot it. |
| A cell fails with a missing variable | Run the earlier cells, then the failed cell | The error points to state the session no longer has, and rerunning those cells restores it. |

## Next steps\{#next-steps}

- **Tune the compute.** See [Configure Notebook Compute](./configure-notebook-compute) to choose the compute a notebook uses.
- **Keep a working state.** See [Manage Notebook Versions](./manage-notebook-versions) to save the notebook when your results look right.
- **Understand the lifecycle.** See [Key Concepts](./zilliz-studio-key-concepts) for how drafts, Versions, Pipelines, Schedules, and Runs relate.
