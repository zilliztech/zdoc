---
title: "Explore the Gallery | Cloud"
slug: /zilliz-studio-gallery
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Find a Zilliz Studio example, inspect its requirements and code, and choose whether to create a new notebook or add the example cells to an existing notebook. | Cloud"
type: origin
displayed_sidebar: default
token: cloud-zilliz-studio-gallery
sidebar_label: "Explore the Gallery"
sidebar_position: 4
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/zilliz-studio-gallery/source.md"
channel: next
sidebar_custom_props:
  channel: next

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# Explore the Gallery

The Gallery is a catalog of runnable notebook examples for ingestion, curation, auditing, and retrieval workflows. Each example shows the components it uses and the code you need, so you can test a pattern before adapting it to your own data.

![The Gallery page with runnable notebook examples grouped by category](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/9ac1d0f989f20d8ce2105c9fc76242ddc052b71714ba26bbe555694d7e932689.png "Gallery")

Start in the Gallery when you want a working starting point for a task such as ingesting files, cleaning text, auditing vectors, or calling a model. If you already know how to write the code, create a blank notebook instead. To understand where the Gallery fits in Studio, see [What Is Zilliz Studio?](./what-is-zilliz-studio).

## Before you start\{#before-you-start}

You need:

- A project and region where you want to create or modify Studio resources. See [Manage Projects](./manage-projects) and [Cloud Providers & Regions](./cloud-providers-and-regions).
- A personal key in your organization. To create one, see [Manage API Keys](./manage-api-keys).
- Permission to create a notebook if you want a new notebook, or to modify an existing notebook if you want to add cells to it.
- The services that the example uses. Some examples run in the free Sandbox, while others need a database cluster, Spark, Ray, model endpoints, or a Volume. For the service availability table, see [What Is Zilliz Studio?](./what-is-zilliz-studio).

<Admonition type="info" title="Check cost and side effects before you run">

The Gallery helps you choose an example, but you still need to review the code. Some examples download public data, create resources, write to a Volume, or call metered services. Read the prerequisites and walkthrough, and run the example in a test project before you use it on data you care about.

</Admonition>

## Find an example\{#find-an-example}

<Procedures>

1. Open **Gallery** in Zilliz Studio.

1. Use the category tabs at the top of **Gallery** to narrow the examples to **Ingestion & Updates**, **Data Curation**, **Auditing & Evaluation**, or **Models & Serving**.

1. Search for a workflow, task, or component, or filter by **workload** and **component**. The workload filters describe whether the example is interactive, offline analytics, an online API, or a scheduled batch job. The component filters show whether it uses a database cluster, Spark, Ray, Models, Volumes, or Pipelines.

1. Select an example card. The card shows the components used and the number of runnable steps or use cases.

</Procedures>

## Inspect the example\{#inspect-the-example}

Before you create a notebook or insert cells, check that the example matches your data, permissions, and cost expectations.

On the example page, review:

- **Use Case** to see the scenario and when to use it.
- **Architecture Flow** to see how data moves through the example.
- **Notebook Walkthrough** to see the cells, parameters, outputs, and production notes.
- The component badges on the card, which show whether the example uses services such as a database cluster, Spark, Ray, Models, Volumes, or Pipelines.

If the example has more than one use case, select the use case that matches your goal. For example, one example might provide separate variants for dedicated clusters and Lake-Search clusters.

## Choose how to use the example\{#choose-how-to-use-the-example}

After you inspect the example, choose one of these actions:

| Action | What it does | Use it when |
| --- | --- | --- |
| **Create Notebook** | Creates a new notebook with the example's starter cells and opens it in the editor. | You want to keep the example separate from your existing work. |
| **Insert into Notebook** | Appends the example cells to the end of a notebook you can modify and opens that notebook. | You want to add a step to an existing analysis. |
| **Copy Code** | Copies the example code so you can paste it into your own notebook. | You cannot create or modify notebooks in the current project, or you want to combine only part of the example. |

<Procedures>

1. Select **Create Notebook** or **Insert into Notebook**.

1. If you selected **Create Notebook**, enter a notebook name and confirm the region and folder. Studio creates the notebook and opens it with the example cells in place.

1. If you selected **Insert into Notebook**, choose the target notebook and select **Insert and Open**. Studio appends the example cells to the end of that notebook and opens it.

1. Wait for the notebook compute to be ready, then run the cells in order. Stop and inspect the output if a cell fails before continuing.

</Procedures>

When you insert cells, they are added at the end of the notebook and are not run automatically. Review the inserted code and change names, paths, or parameters to match your project before you run it.

The Gallery is a curated catalog of Zilliz-provided examples. You can't add your own notebook to it as a template. To reuse your own workflow, save the notebook as a Version and publish it as a Pipeline, or copy its cells into another notebook.

## Run and adapt the example\{#run-and-adapt-the-example}

Treat the example as a starting point, not a production-ready job.

- Replace sample input paths, collection names, cluster IDs, and model IDs with values from your project.
- Check whether the notebook creates or overwrites files, collections, or other resources. Prefer a test project for first runs.
- Keep credentials in Secrets rather than in notebook cells. See [Manage API Keys](./manage-api-keys) if you need to create a personal key first.
- If you plan to repeat the workflow, save a Version and publish it as a Pipeline later. See [Key Concepts](./zilliz-studio-key-concepts) for how Versions, Pipelines, Schedules, and Runs relate.

## What's next?\{#whats-next}

- **Run a guided example.** Follow [Quickstart: Explore Zilliz Studio](./quick-start-to-zilliz-studio) for a complete image-catalog walkthrough.
- **Set up storage.** If the example reads or writes files, learn how to [manage files in a volume](./managed-volume).
- **Automate the workflow.** When the notebook is stable, publish a saved Version as a Pipeline and inspect its runs.
