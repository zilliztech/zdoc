---
title: "What Is Zilliz Studio? | Cloud"
slug: /what-is-zilliz-studio
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Use Zilliz Studio to explore and prepare project data, test retrieval ideas, and automate repeatable workflows. | Cloud"
type: origin
displayed_sidebar: default
token: cloud-what-is-zilliz-studio
sidebar_label: "What Is Zilliz Studio?"
sidebar_position: 1
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/what-is-zilliz-studio/source.md"
channel: next
sidebar_custom_props:
  channel: next

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# What Is Zilliz Studio?

Zilliz Studio is the data workspace inside a Zilliz Cloud project. It brings notebooks, sample workflows, data files, versions, pipelines, model endpoints, and run history into one place so you can take a dataset from first inspection to a repeatable process.

For example, you can open a photo catalog, explore its image embeddings, remove near-duplicate photos, and test how different query images change the search results. When the approach works, save the code and run it again manually, through an API call, or on a Schedule when new photos arrive. The [Quickstart: Explore Zilliz Studio](./quick-start-to-zilliz-studio) walks through a built-in example of this workflow.

## What you can do with Zilliz Studio\{#what-you-can-do-with-zilliz-studio}

Studio has five entries in the project navigation. Each one covers a stage of the workflow.

<ImageCarousel>

![The Notebooks page listing project notebooks and the examples folder](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/83c4fa951904cade09fab93861ee31551028a9b45a8e6ef2cdcc5d6e90d230a9.png "Notebooks")

![The Pipelines page, where saved notebook versions are published and scheduled](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/4cbe81cc544fb854ae74b2cda6ddd8d573d18635ccef7accbcaac7604db3347d.png "Pipelines")

![The Runs page for monitoring pipeline runs, Spark applications, and Ray clusters](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/4dca6b3c2473abb64f8b9d259f8fa19d4616762456f1c29d106a1a2939e6f23d.png "Runs")

![The Models page listing Zilliz-managed embedding, rerank, and language models](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/337cf84334c353368708fdcb8c4097a12f3e3131dd7b737b7d4b396c0b74fdc1.png "Models")

![The Gallery page with runnable notebook examples grouped by category](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/9ac1d0f989f20d8ce2105c9fc76242ddc052b71714ba26bbe555694d7e932689.png "Gallery")

</ImageCarousel>

- **Notebooks**: Explore, clean, and prepare data with Python. The AI Assistant can explain cells, suggest edits, and help fix errors. When the results look right, save a Version.

- **Pipelines**: Publish a saved Version, then run it manually, through an API call, or on a Schedule.

- **Runs**: Monitor pipeline runs, Spark applications, and Ray clusters, including their status, logs, and output.

- **Models**: Set up the model endpoints and credentials that your code calls.

- **Gallery**: Start from a runnable example for data ingestion, curation, quality auditing, or retrieval.

Your data files are stored in **Volumes**, which appears in the same navigation. On the **Notebooks** page, open **Variables & Secrets** to store settings and credentials that notebooks read at runtime.

## When to use Zilliz Studio\{#when-to-use-zilliz-studio}

Use Zilliz Studio when you need to understand or prepare data before loading it, test retrieval behavior with a small or representative dataset, or turn a validated processing step into a scheduled workflow.

If your data is already prepared and you want to load it into a cluster, start with the [Import Data](./import-data) workflow. To stage files for an import or share data files within a project, use a [Managed Volume](./managed-volume). To work with files that stay in your own cloud storage, create an [External Volume](./external-volume).

Within Studio, start with a Notebook or a Gallery example for a one-off analysis or experiment. For a process that will run repeatedly, save a Version and publish a Pipeline. Run the Pipeline manually, trigger it through an API call, or add a Schedule for recurring execution.

## Before you start\{#before-you-start}

You need:

- A Zilliz Cloud account with an organization and a project. If you need to create a project, see [Manage Projects](./manage-projects). Notebooks also require a personal key in your organization. To create one, see [Manage API Keys](./manage-api-keys).
- Access to the project and the actions you need. Your project role determines which Studio resources you can view or change. See [Access Control Explained](./access-control-overview) and [Manage Platform Roles](./manage-platform-roles).
- A cloud region that meets your data residency and latency needs. Studio resources such as Volumes, Variables, Secrets, and model endpoints are scoped to a project and region. See [Cloud Providers & Regions](./cloud-providers-and-regions).
- Eligibility for each service you plan to use. Review the table below.

<Procedures>

1. Sign in to the Zilliz Cloud console and open the project where you want to work.

1. Check the cloud provider and region shown for the project. Studio resources are created in the selected project and region.

1. Review the table below for each service you plan to use.

</Procedures>

## Check service availability\{#check-service-availability}

Service eligibility depends on whether your organization uses the overseas or domestic service and on the service you need. Use the column that matches your organization's service.

| Service | Overseas | Domestic |
| --- | --- | --- |
| Notebook free Sandbox | All customers | All customers |
| Larger notebook compute sizes | Card-bound paying customers | Card-bound paying customers |
| AI coding service | Card-bound paying customers | Card-bound paying customers |
| Spark and Ray | Allowlisted enterprise customers | Enterprise-verified customers |
| Model service | Card-bound paying customers | Enterprise-verified customers |

Overseas enterprise allowlisting and domestic enterprise verification apply separately. Access to one service does not imply access to another.

<Admonition type="info" title="Credit card and free trial">

The free Sandbox and the free Volume are separate benefits. Each organization receives one 30-day free Volume trial starting when the organization is created. Creating another project does not restart the trial.

While the free Volume allowance is available, you can run the image Quickstart without adding a credit card because it uses the free Sandbox and a Volume. Other examples that use a cluster, Spark, or Ray require a credit card on file, even during the trial. Spark and Ray also require the service access shown in the table above.

If the free Volume has been used or the trial has expired, an Organization Owner or Organization Billing Admin must [add a credit card](./subscribe-by-adding-credit-card).

</Admonition>

## How the main pieces fit together\{#how-the-main-pieces-fit-together}

Most Studio workflows follow the same progression. A Notebook holds the draft, a Version saves a point you can reuse, a Pipeline packages that version for execution, and a Run records each execution. A Pipeline can be started manually, triggered through an API call, or started by a Schedule at configured times.

| Piece | What it does |
| --- | --- |
| Notebook | Holds instructions, code, and outputs for a data task. |
| Sandbox | Runs interactive Python code in a Notebook. Spark and Ray are separate remote compute services that a Notebook can connect to when your organization has access. |
| AI Assistant | Helps explain cells, propose edits, diagnose failures, and run code within your permissions through the AI coding service. |
| Volume | Provides file storage for project data, including Zilliz Cloud-hosted Managed Volumes and External Volumes that reference your own object storage. |
| Version | Saves notebook code, runtime environment, and detected parameters. |
| Pipeline | Makes a saved version available for manual execution, API triggers, and Schedules. |
| Schedule | Starts a published Pipeline at configured times. |
| Run | Records one execution, including its settings, status, logs, and output. |
| Models | Configures regional model endpoints and credentials for use in Notebooks, Pipelines, Coding Agents, and Functions. |
| Variables | Stores non-sensitive settings for a project and region and injects them into `os.environ`. |
| Secrets | Stores encrypted credentials that are bound to a Notebook and read with `zilliz.secrets.get()`. |

## Next steps\{#next-steps}

Follow [Quickstart: Explore Zilliz Studio](./quick-start-to-zilliz-studio) to run a built-in image example, inspect embeddings, remove near-duplicate photos, and test a different query image. If you already have prepared data, start with [Import Data](./import-data).
