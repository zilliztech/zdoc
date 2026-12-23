---
title: "Key Concepts | Cloud"
slug: /zilliz-studio-key-concepts
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Understand how notebook drafts, saved versions, pipelines, schedules, and runs relate in Zilliz Studio, and choose between interactive and automated execution. | Cloud"
type: origin
displayed_sidebar: default
token: cloud-zilliz-studio-key-concepts
sidebar_label: "Key Concepts"
sidebar_position: 3
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/zilliz-studio-key-concepts/source.md"
channel: next
sidebar_custom_props:
  channel: next

---

import Admonition from '@theme/Admonition';

# Key Concepts

Zilliz Studio separates the work you explore in a notebook from the processes that run automatically. You can develop and test code interactively, save a version you trust, and publish it as a Pipeline that runs without the editor. A Schedule can start that Pipeline on a recurring basis.

These objects have different roles, and changing one does not always change another. The sections below show how a **draft**, a **version**, a **Pipeline**, a **Schedule**, and a **Run** relate.

## How the pieces connect\{#how-the-pieces-connect}

![Flow diagram from a notebook draft to a Version, Pipeline, and Run, with a Schedule starting the Pipeline](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/480c16852154b3a05a680c1aed27db21550c2c43882ccaf55d022548f900dd64.svg)

A Notebook holds a draft. Saving creates a Version from that draft. Publishing a Version creates a Pipeline. The Pipeline runs the Version it is bound to, and each execution creates a Run. A Schedule is attached to a Pipeline and starts it at configured times.

## Concepts\{#concepts}

### Notebook draft\{#notebook-draft}

The editable state of a notebook: its cells, code, notes, and the cell outputs visible in the editor. Each edit or interactive run updates the draft. You can keep working after saving a version, so the draft can move ahead of the last saved version.

### Version\{#version}

A numbered snapshot, such as `v1`, of notebook code, runtime environment, and detected parameters. Saving a version does not run the code, and the snapshot does not include credentials or cell outputs. A version stays fixed while you continue editing the draft.

### Pipeline\{#pipeline}

A published job that makes a saved Version runnable on its own. A Pipeline is bound to a specific Version and keeps its own execution settings, including the Run As identity, default compute, and default parameter values. A Pipeline does not follow the draft: editing the notebook or saving a new Version does not change the Version the Pipeline runs.

### Schedule\{#schedule}

A trigger attached to a Pipeline. It starts the Pipeline at the times and timezone you configure. A Schedule does not keep a separate copy of the code; each time it fires, it starts the Pipeline's bound Version. Pausing a Schedule stops future firings until you resume it.

### Run\{#run}

One execution of a Pipeline. A Run starts from the Pipeline's bound Version and records the settings and parameter values captured when it was submitted, along with its status, logs, and output. A Run remains a historical record: later changes to the notebook, Version, Pipeline, or Schedule do not rewrite it.

## What changes what\{#what-changes-what}

| Action | Effect |
| --- | --- |
| Edit or run cells in a notebook | Updates the draft and its cell outputs. Does not change saved Versions, existing Pipelines, Schedules, or earlier Runs. |
| Save Version | Adds a saved Version from the current draft. Does not run the code or change the Version bound to an existing Pipeline. |
| Update a Pipeline's Version or settings | Applies to future Runs that use the Pipeline. Existing Runs keep the Version, settings, and parameters they recorded. |
| Add, edit, pause, or resume a Schedule | Changes when the Pipeline starts next. Does not change the bound Version or earlier Runs. |
| Run a Pipeline | Creates a new Run. Does not update the notebook draft or create a new Version. |

<Admonition type="info" title="Changing the version a Pipeline runs">

Saving a new Version does not switch an existing Pipeline to it. In the current Studio interface, Pipeline details do not include a control for changing the bound Version. The API supports this change with `PATCH /v2/pipelines/{pipelineId}` and the `notebookVersionId` field. Publishing another Pipeline with the same name in the same project and region is rejected as a duplicate name.

</Admonition>

## Interactive execution versus automated runs\{#interactive-execution-versus-automated-runs}

### Interactive notebook execution\{#interactive-notebook-execution}

Interactive execution happens in the notebook editor. When you run a cell or run the whole notebook, code runs from the current draft in the notebook's compute environment, such as a Sandbox or a connected Spark or Ray environment. Results appear in the cell outputs. Interactive runs are part of building and checking a version; they do not create Pipeline Runs.

![Notebook editor showing a Python cell and its output after an interactive run, with Run All and Save Version controls](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/cd0ec056afdf9b54e3df06789cae4c4fd46c094f5b2620522976e183c84cf1a0.png)

In the image, ① marks the Python cell's run status and output: the code ran interactively from the current draft, and the result stayed in the notebook. ② marks the version status (`Saved as v1`) at the top of the editor; interactive runs do not create Pipeline Runs.

### Automated Pipeline runs\{#automated-pipeline-runs}

Automated execution happens through a Pipeline. A Pipeline Run starts from the bound saved Version rather than the editable draft, and each execution produces its own Run record.

![Pipeline Run detail showing the bound Version, trigger, and captured Run As and Triggered By identities](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/6edb37406dcf6bf726c85b2acd3467c48288622242e05d5a47d3d24e23fc0c66.png)

In the image, ① marks the Version label: the Run shows v1, the saved Version bound to the Pipeline, not the editable draft. ② marks the Run record's Trigger and captured identities: Trigger is API for this manual run, and the record also captures Triggered By and Run As for this execution.

The following table summarizes the two modes:

| | Interactive notebook execution | Pipeline Run |
| --- | --- | --- |
| Starts from | The current draft and its cells | The saved Version bound to the Pipeline |
| Triggered by | Running a cell or the whole notebook in the editor | Run Now, an API call, or a Schedule |
| Runs on | The notebook's compute, such as the Sandbox or a connected Spark or Ray environment | The compute configured for the Pipeline or the run |
| Produces | Cell outputs in the notebook | A Run record with status, logs, and output |
| Recorded as a Pipeline Run | No | Yes |

## How a Pipeline Run starts\{#how-a-pipeline-run-starts}

Every Pipeline Run starts from one of three trigger sources. The Trigger field in the Run record shows which source was used.

| Trigger source | How it starts | Trigger value in the Run record |
| --- | --- | --- |
| Run Now in Studio | Click **Run Now** on the Pipeline | `API` |
| API call | Send a request to the Pipeline's run endpoint | `API` |
| Schedule | Fires at the times configured in the Schedule | `Scheduled · <schedule name>` |

In current Studio builds, clicking **Run Now** records the Run with the `API` trigger value, even though you started it from the interface.

![Runs list showing a manual run recorded with the API trigger and a scheduled run labeled Scheduled with its schedule name](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/a361c7b3d8500a35d7694eaf4c428484a33c8d3613ff4ac92f640c3ab1508b67.png)

In the image, ① marks the Trigger column: the scheduled run shows Scheduled with its schedule name, while the manual run shows API (the value Studio records when you click Run Now). ② points to the Run and Pipeline columns: each trigger creates a separate Run record that uses the bound Version, shown here as v1.

A Run also separates the trigger from the execution identity. **Triggered By** records who or what started the Run, while **Run As** is the identity whose permissions the Run uses. Access to data and services depends on the Run As identity. A Run records the bound Version it executed, its Triggered By and Run As values, the compute and parameter values used when it was submitted, and its status, logs, and output.

Because a Run keeps this snapshot, you can compare what actually ran with later changes. To verify which code produced an output, check the Version shown on the Run and its logs rather than assuming the latest saved Version was used.

## Next steps\{#next-steps}

Follow [Quickstart: Explore Zilliz Studio](./quick-start-to-zilliz-studio) to run a built-in example and save your first version. For an overview of Studio entries and service availability, see [What Is Zilliz Studio?](./what-is-zilliz-studio). When you are ready to repeat a workflow, open **Pipelines** to publish a saved Version and **Runs** to inspect each execution.
