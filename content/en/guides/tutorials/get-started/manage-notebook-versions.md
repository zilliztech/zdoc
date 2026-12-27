---
title: "Manage Notebook Versions | Cloud"
slug: /manage-notebook-versions
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Save, view, and restore versions of a Zilliz Studio notebook, and see how versions relate to drafts, Pipelines, and Schedules. | Cloud"
type: origin
displayed_sidebar: default
token: cloud-manage-notebook-versions
sidebar_label: "Manage Notebook Versions"
sidebar_position: 7
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/manage-notebook-versions/source.md"
channel: next
sidebar_custom_props:
  channel: next

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# Manage Notebook Versions

A Version is a numbered snapshot of a notebook, such as `v1`. Save a version when the draft reaches a state you want to keep, and publish that Version as a Pipeline to run it without the editor. The draft can keep changing after you save, and the saved Version stays fixed, so you can always return to it. For how Versions fit with drafts, Pipelines, Schedules, and Runs, see [Key Concepts](./zilliz-studio-key-concepts).

## Before you start\{#before-you-start}

You need:

- A notebook in a project and region. To create one, see [Create and Manage Notebooks](./create-and-manage-notebooks).
- Write access to the project if you want to save or restore versions. Members with read-only access can open a notebook and view its versions, but they cannot save or restore.

## What a version captures\{#what-a-version-captures}

Saving a version captures the state of the notebook at that moment:

- The notebook's cells and code.
- The runtime environment, as it was when you saved.
- The parameters detected in the notebook.

The snapshot does not include credentials or cell outputs, and saving does not run the code. A version stays fixed while you continue editing the draft, and each save creates a new numbered version.

## Save a version\{#save-a-version}

![The Save Version dialog of a notebook, with the Save Version button and the dialog labeled](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/d3038efd260ed729699fcc9b0fbaae0318b4da016aa844b7e803e3fcae462c74.png)

<Procedures>

1. Run the cells you want to keep and confirm the outputs. Saving does not run the code, so verify the draft works before you save.

1. Select **Save Version** at the top of the notebook editor.

1. Optionally, enter a note describing your changes. Notes make it easier to find the right version later.

1. Select **Save Code & Environment**. The version status at the top of the editor shows the saved version, such as **Saved as v1**.

</Procedures>

The next save creates `v2`, then `v3`, and so on. Save a version at every point you may want to return to: after a working step, a fix, or the final state before publication. Saving a version does not change the Version that an existing Pipeline runs.

## How versions relate to drafts and Pipelines\{#how-versions-relate-to-drafts-and-pipelines}

After you save a version, the notebook keeps two separate states:

- **The draft keeps changing.** Every edit and interactive run updates it, so the draft can move ahead of the last saved version.
- **Saved versions stay fixed.** Each one keeps the cells, environment, and parameters it captured.

A Pipeline is bound to one saved Version and keeps its own execution settings, such as the Run As identity and default parameter values. Editing the draft or saving a new version does not change the Version the Pipeline runs. When a Schedule fires, it starts the Pipeline, and the Pipeline still runs its bound Version.

| Action | Effect |
| --- | --- |
| Edit or run cells | Updates the draft. Saved versions, Pipelines, and Schedules stay unchanged. |
| Save Version | Adds a new numbered version. Does not run the code or change a Pipeline's bound Version. |
| Publish a saved version | Creates a Pipeline bound to that version. The draft and other versions stay unchanged. |

## View versions\{#view-versions}

<Procedures>

1. Open the notebook in the editor.

1. Open the version history from the version status at the top of the editor, such as **Saved as v1**.

1. Review the list. Versions appear newest first, and each entry shows the version number, the note you entered, and when it was saved.

1. Select a version to inspect its cells, runtime environment, and detected parameters.

</Procedures>

## Restore a draft from a version\{#restore-a-draft-from-a-version}

Restoring replaces the current draft with the content of a saved Version. Use it to undo experiments or go back to the state you published.

<Procedures>

1. Open the notebook and open the version history.

1. Select the version you want to restore. Check its note and save time to confirm it is the right one.

1. Restore the version and confirm.

</Procedures>

Zilliz Studio replaces the draft's cells and the notebook's default environment with the saved Version's content. The restored draft becomes the editable state again: you can change it, run cells, and save it as a new version.

<Admonition type="warning" title="Restoring overwrites the current draft">

Restore replaces the draft's cells and default environment, including edits you have not saved. If you want to keep the current draft, select **Save Version** before you restore. Restoring does not create a version: the previous draft content is only kept if you saved it as a version first.

</Admonition>

Restoring changes only the current draft:

- **Changed:** the draft's cells and the notebook's default environment.
- **Not changed:** saved versions, Pipelines and the Versions they run, Schedules, and past Runs.
- **Nothing runs:** restoring does not run the code and does not create a version. Run the restored cells to verify the result.

## Pipelines and Schedules keep their bound version\{#pipelines-and-schedules-keep-their-bound-version}

A Pipeline runs the Version it was bound to when it was created, not the current draft. Saving a new version or restoring the draft does not switch the Pipeline. A Schedule starts the Pipeline, so scheduled Runs also use the bound Version.

To move an existing Pipeline to a newer Version, update the Pipeline through the API with `PATCH /v2/pipelines/{pipelineId}` and the `notebookVersionId` field. In the current Studio interface, Pipeline details do not include a control for changing the bound Version. The change applies to future Runs; past Runs keep the Version, settings, and parameters they recorded. For details, see [Key Concepts](./zilliz-studio-key-concepts).

## Check before you publish or restore\{#check-before-you-publish-or-restore}

Before you publish a version as a Pipeline:

- Run the cells end to end from the draft and confirm the outputs. A Pipeline runs without the editor, so interactive results are the best predictor of the automated run.
- Save a version after your final checks, and enter a note that says what the version does.
- Review the detected parameters. A Pipeline keeps its own default parameter values, so make sure the defaults make sense for unattended runs.
- Keep credentials out of cells. Store them as Secrets so they stay encrypted and redacted from outputs, because versions do not capture credentials.

Before you restore a draft from a version:

- Save the current draft as a version if you may need it later. Restoring overwrites the draft, including unsaved edits.
- Check the version's note and save time to pick the right one.
- Remember that restoring does not run the code. Run the restored cells to verify the result.

## Next steps\{#next-steps}

- **Add and run code.** See [Write and Run Code](./write-and-run-code) to build and test the draft before you save it.
- **Understand the lifecycle.** See [Key Concepts](./zilliz-studio-key-concepts) for how Versions, Pipelines, Schedules, and Runs relate.
