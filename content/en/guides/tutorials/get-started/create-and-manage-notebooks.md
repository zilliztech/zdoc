---
title: "Create and Manage Notebooks | Cloud"
slug: /create-and-manage-notebooks
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Create, organize, clone, rename, and delete Zilliz Studio notebooks in a project and region. | Cloud"
type: origin
displayed_sidebar: default
token: cloud-create-and-manage-notebooks
sidebar_label: "Create and Manage Notebooks"
sidebar_position: 5
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/create-and-manage-notebooks/source.md"
channel: next
sidebar_custom_props:
  channel: next

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# Create and Manage Notebooks

A Notebook is a project resource that holds your script cells, outputs, and notebook versions in one place. Create a notebook when you want to explore data, test a workflow, or prepare cells that you can later reuse. To start from a curated example instead of a blank notebook, see [Explore the Gallery](./zilliz-studio-gallery).

## Before you start\{#before-you-start}

You need:

- A project and region where you want to create the notebook. See [Manage Projects](./manage-projects) and [Cloud Providers & Regions](./cloud-providers-and-regions).
- A personal key in the organization. Notebooks use this key to call the APIs for each region. To create one, see [Manage API Keys](./manage-api-keys).
- Write access to the project if you want to create, rename, move, clone, or delete a notebook. If you have read-only access, you can open notebooks and view their runs and versions.
- Any service that the notebook will use, such as a cluster, Spark, Ray, a model endpoint, or a Volume. For availability details, see [What Is Zilliz Studio?](./what-is-zilliz-studio).

The **Notebooks** page contains the controls you use to manage notebooks:

![The Notebooks page with the Create Notebook button, search box, member filter, New Folder button, Spark and Ray Access, and Variables & Secrets labeled](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/7179c9129db840d95274995fce9acb2e5e3d1307cf81baa100cdffc4e17503b3.png)

- **[Create Notebook](#create-a-notebook)** creates a blank notebook.
- **[Search by name](#find-and-open-a-notebook)** filters the list.
- **[All members](#find-and-open-a-notebook)** filters the list by creator.
- **[New Folder](#organize-notebooks-with-folders)** creates a folder.
- **[Spark and Ray Access](#spark-and-ray-access)** opens service access settings.
- **[Variables & Secrets](#variables-and-secrets)** opens notebook variables and secrets.

## Create a notebook\{#create-a-notebook}

<Procedures>

1. Open **Notebooks** in Zilliz Studio and select the project where you want to work.

1. Select **Create Notebook**.

1. Enter a notebook name. Names use 3–64 lowercase letters, numbers, and underscores, and must start with a letter.

1. Confirm the region and destination folder. If you open **Create Notebook** from a folder, Zilliz Studio selects that folder by default. In an all-regions view, select a region before you continue.

1. Select **Create Notebook**. Zilliz Studio creates the notebook with an empty Python cell and opens it in the editor.

</Procedures>

The notebook's compute starts automatically. Wait for the compute status to be **Running** before you run cells. To inspect code later, use the [Key Concepts](./zilliz-studio-key-concepts) page to understand how drafts and Versions relate.

## Organize notebooks with folders\{#organize-notebooks-with-folders}

Folders help you group notebooks by team, workflow, environment, or project stage. New notebooks can live in the project root (`/`) or in a folder.

| Action | What it does |
| --- | --- |
| **New Folder** / **New Subfolder** | Creates a folder in the current location. |
| **Move Notebook** / **Move Folder** | Moves one or more items to a destination folder. |
| **Rename Folder** | Renames a folder and updates the paths of the notebooks and subfolders inside it. |
| **Delete Folder** | Deletes a folder. Deleting a non-empty folder also deletes its subfolders and notebooks. |

Folder names can be 1–128 characters and can't contain `/` or `\`. If you rename a folder, Zilliz Studio updates the paths of the notebooks and subfolders inside it. You can also drag a notebook or folder into another folder to move it.

<Admonition type="warning" title="Check pipelines before deleting a folder">

You can delete an empty folder, or a non-empty folder when none of its notebooks is referenced by a Pipeline. Deleting a non-empty folder also deletes its subfolders and notebooks. If any notebook in the folder is referenced by a Pipeline, Zilliz Studio blocks the deletion until you delete or update those Pipelines. Pausing a Schedule does not remove the reference.

</Admonition>

## Find and open a notebook\{#find-and-open-a-notebook}

On the **Notebooks** page, use the search box to find a notebook by name, or filter by creator, last run, and last modified time. Select a notebook to open it in the editor.

If the page shows notebooks across all regions, select a region to browse and organize folders.

## Spark and Ray access\{#spark-and-ray-access}

Notebooks can run cells on Spark and Ray. To use these services, your organization needs Spark and Ray access. Select **Spark and Ray Access** to open the access dialog.

- If your organization has access, the dialog confirms it.
- If not, the dialog shows what blocks access and what to do next, such as adding a payment method, completing enterprise verification, or submitting an access request.

An access request covers Spark and Ray for all projects in your organization. Project permissions still apply. While the request is under review, the dialog shows its status. If self-service is unavailable for your organization, contact support.

## Variables and secrets\{#variables-and-secrets}

Select **Variables & Secrets** to manage project-scoped variables and encrypted secrets for the selected region. Notebooks read them at runtime.

| Item | What it does |
| --- | --- |
| **Variables** | Stored in plaintext and injected into `os.environ` for every notebook in the project and region. Use them for non-sensitive settings, such as host URLs or default table names. |
| **Secrets** | Encrypted at rest and can't be viewed after saving. Bind a secret to a notebook and read it with `zilliz.secrets.get("NAME")`. Values are automatically redacted from outputs. |

Variable names use letters, digits, and underscores, and can't start with `ZILLIZ_`, `PYTHON`, `AWS_`, or system names like `PATH`. Creating, rotating, or deleting secrets requires Secret permissions in your project role.

<Admonition type="warning" title="Keep credentials out of Variables">

Variables are stored in plaintext. Never store passwords or API keys in Variables. Store sensitive credentials in Secrets so that they are encrypted and redacted from outputs.

</Admonition>

## Rename, clone, or delete a notebook\{#rename-clone-or-delete-a-notebook}

Use the **Actions** menu for a notebook to rename, clone, move, or delete it.

![The Actions menu of a notebook with Clone Notebook, Rename Notebook, and Delete Notebook labeled](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/9a7d61f339c68c45b788f5b92e3c66f476866d0f4e116f38b0c2a42c084c7b96.png)

| Action | What it does |
| --- | --- |
| **Rename Notebook** | Changes the notebook name. Schedules and run history continue to work. |
| **Clone Notebook** | Creates an independent copy of the notebook. |
| **Delete Notebook** | Removes the notebook from the Notebooks list. |

Zilliz Studio suggests a name for a clone, such as `analysis_copy`. A clone copies the notebook's cells and default compute or environment settings, but starts fresh for run history, saved Versions, Schedules, secret bindings, and AI chats. Use a clone when you want to test changes without affecting the original notebook.

<Admonition type="warning" title="A pipeline can block deletion">

You can't delete a notebook while a Pipeline references it. Delete those Pipelines first. Pausing a Schedule does not remove the reference.

</Admonition>

## Next steps\{#next-steps}

- **Start from an example.** See [Explore the Gallery](./zilliz-studio-gallery) to find a runnable workflow.
- **Understand the lifecycle.** See [Key Concepts](./zilliz-studio-key-concepts) for how drafts, Versions, Pipelines, Schedules, and Runs relate.
- **Add and run code.** Use the notebook editor to run individual cells or the whole notebook.
