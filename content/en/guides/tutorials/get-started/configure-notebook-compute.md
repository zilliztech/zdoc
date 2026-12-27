---
title: "Configure Notebook Compute | Cloud"
slug: /configure-notebook-compute
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Choose the compute a Zilliz Studio notebook runs on, check the compute status, and see what happens when compute starts, pauses, or stops. | Cloud"
type: origin
displayed_sidebar: default
token: cloud-configure-notebook-compute
sidebar_label: "Configure Notebook Compute"
sidebar_position: 5
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/configure-notebook-compute/source.md"
channel: next
sidebar_custom_props:
  channel: next

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# Configure Notebook Compute

Every notebook runs on compute — the environment that executes the Python code in its cells. The default compute for a notebook is the Sandbox, which Zilliz Studio starts and manages for you. The compute selector at the top of the editor shows which compute the notebook uses, such as `1 vCPU · 2 GiB · Free`, together with its current status.

![The notebook editor with the compute selector dropdown open, with the compute selector and the compute sizes labeled](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/fe6085fac5fdc2794e9ee07ab1f82c084140d30031a78a546c96b8b4ea50afcc.png)

This page explains how to choose a compute size, how to read the compute status, and what happens to your session when the compute starts, pauses, or stops. To run cells on this compute, see [Write and Run Code](./write-and-run-code). To create a notebook first, see [Create and Manage Notebooks](./create-and-manage-notebooks).

## Before you start\{#before-you-start}

You need:

- A notebook in a project and region. To create one, see [Create and Manage Notebooks](./create-and-manage-notebooks).
- Write access to the project if you want to change the notebook's compute. Members with read-only access can open the notebook and see the compute and its status.
- A credit card on file for the organization if you want to use paid compute. An Organization Owner or Organization Billing Admin can add one. See [Subscribe by adding a credit card](./subscribe-by-adding-credit-card).

## Choose a compute size\{#choose-a-compute-size}

The compute selector at the top of the editor shows the compute the notebook uses. The free Sandbox provides 1 vCPU and 2 GiB of memory, which the selector shows as `1 vCPU · 2 GiB · Free`. It is available to all users and is enough for exploring data, testing an idea, or working with small datasets.

Larger compute sizes — more vCPU and memory — handle bigger datasets and heavier processing. They are available to card-bound paying organizations. For the full service availability table, see [What Is Zilliz Studio?](./what-is-zilliz-studio).

<Procedures>

1. Open the notebook in the editor.

1. Select the compute selector at the top of the editor. It shows the current compute, such as `1 vCPU · 2 GiB · Free`, and its status.

1. Select the compute size the workflow needs. Keep the free Sandbox for exploration and small datasets, and select a larger size when the data or the processing needs more CPU or memory.

1. Wait for the compute status to be **Running** before you run cells.

</Procedures>

<Admonition type="info" title="Free and paid compute eligibility">

The free Sandbox is available to every organization, and you can use it without a credit card. Larger compute sizes are available to card-bound paying organizations. Spark and Ray are separate services with their own access requirements. For details, see [What Is Zilliz Studio?](./what-is-zilliz-studio).

</Admonition>

## Check the compute status\{#check-the-compute-status}

The compute selector at the top of the editor shows the current compute and its status. **Running** means the compute is ready, and you can run cells as usual. The compute starts automatically when the notebook is created, so a new notebook usually reaches **Running** within moments.

If a cell does not start, check the status first: the compute may still be starting or resuming. Wait for **Running**, then run the cell again.

## What happens when compute starts, pauses, or stops\{#what-happens-when-compute-starts-pauses-or-stops}

Zilliz Studio manages the notebook compute for you: it starts the compute when the notebook needs it and frees the resources when the notebook is not in use.

- **Start.** The compute starts automatically when the notebook is created. It also starts again when you open a notebook whose compute is paused or stopped, or run a cell in it. Wait for the status to be **Running** before you run cells.
- **Pause.** When a notebook is not in use, the compute pauses to free resources. Pausing ends the Python session: variables, imports, and connections defined by earlier cells are gone.
- **Stop.** Stopping the compute has the same effect as pausing, and the compute starts again the next time the notebook needs it.

In all three cases, your notebook work is safe. The draft — cells, code, notes, and outputs — stays in the notebook, and files that earlier runs wrote to a Volume stay in place. What resets is only the Python session, the same effect as a restart described in [Write and Run Code](./write-and-run-code). After the compute pauses or stops, a cell that refers to a variable from an earlier cell fails with a `NameError` until you run those cells again, in order, or use **Run All**.

<Admonition type="info" title="Pausing or stopping does not delete your work">

A pause or a stop clears only the Python session. The notebook keeps its draft, including code and outputs, and files that earlier runs wrote to Volumes remain where they are. Run the cells in order, or use **Run All**, to rebuild the session after the compute starts again.

</Admonition>

## Stop or change compute\{#stop-or-change-compute}

Use the compute selector at the top of the editor to manage the notebook compute:

- **Change the size.** Select the compute selector and choose the size the workflow needs. Changing the size is like a restart: the Python session starts empty on the new compute, so run the cells in order, or use **Run All**, to rebuild the state. The change applies to interactive runs in the editor; an existing Pipeline keeps its own execution settings, including its default compute.
- **Stop the compute.** When the editor shows a stop control for the compute, use it to stop the compute while you are not using the notebook. If no stop control is shown, leave the notebook idle: Zilliz Studio pauses the compute on its own. Stopping does not affect the draft or files on Volumes, and the compute starts again the next time the notebook needs it.

If you want a record of the notebook before you change the compute or rebuild the session, save a version first. See [Manage Notebook Versions](./manage-notebook-versions).

## Notebook compute and Spark or Ray\{#notebook-compute-and-spark-or-ray}

The Sandbox is the compute that Zilliz Studio starts and manages for each notebook. It needs no setup, starts automatically, and runs the interactive session in the editor. Spark and Ray are different: they are separate remote compute services that a notebook can connect to when your organization has access to them.

| | Notebook compute (Sandbox) | Connected Spark or Ray |
| --- | --- | --- |
| What it is | The default compute that comes with the notebook | Separate remote compute services the notebook connects to |
| Setup | None. Zilliz Studio starts and manages it. | The organization needs Spark and Ray access and a credit card on file. See [Spark and Ray access](./create-and-manage-notebooks#spark-and-ray-access). |
| Where you watch it | The compute selector and the cell statuses in the editor | The **Runs** page, which shows Spark applications and Ray clusters |

## When to move to Spark or Ray\{#when-to-move-to-spark-or-ray}

Stay on the notebook compute while the size you selected keeps up with the work. Consider moving a workflow to Spark or Ray when:

- The dataset or the processing no longer fits the notebook compute — cells run slowly, run out of memory, or the sizes in the selector are not enough.
- The workload is designed for those services, such as a Gallery example that requires Spark or Ray. Gallery examples list which services they need. See [Explore the Gallery](./zilliz-studio-gallery).

Both services require organization-level access and a credit card on file, even while the free Volume trial is available. To enable access, see [Spark and Ray access](./create-and-manage-notebooks#spark-and-ray-access). Before you move processing out of the notebook, also check how the notebook reaches its data.

## Next steps\{#next-steps}

- **Run code on the compute.** See [Write and Run Code](./write-and-run-code) to run cells and read outputs once the status is **Running**.
- **Save your progress.** See [Manage Notebook Versions](./manage-notebook-versions) to snapshot the notebook, including its runtime environment.
