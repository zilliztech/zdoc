---
title: "Quickstart: Explore Zilliz Studio | Cloud"
slug: /quick-start-to-zilliz-studio
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Use a sample notebook in Zilliz Studio to inspect image embeddings, remove near-duplicate photos, and find the five images most similar to a photo you choose. | Cloud"
type: origin
displayed_sidebar: default
token: cloud-quick-start-to-zilliz-studio
sidebar_label: "Quickstart"
sidebar_position: 2
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/quick-start-to-zilliz-studio/source.md"
channel: next
sidebar_custom_props:
  channel: next

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# Quickstart: Explore Zilliz Studio

Imagine you're building a photo search app. Someone selects a photo to find similar images, but the first five results are nearly identical copies of the same shot. Which copies would you remove, and what would the search return afterward?

In Zilliz Studio, you can explore a dataset, write and run Python code to clean it, and test a search before loading the data into a cluster. You can also turn work you want to repeat into a scheduled job.

In this quickstart, you'll use a built-in example to clean a collection of photos and try two different search images. The example runs in memory and saves the cleaned dataset for later use. You don't need a cluster, a model endpoint, or a local Python installation.

<Admonition type="info" title="Do I need a credit card?">

You can run this example without a credit card if your organization still has free volume storage available. Each organization gets one 30-day trial starting on the day it's created. Creating a new project doesn't restart the trial.

If your organization has used up its free volume allowance or the trial has expired, an Organization Owner or Organization Billing Admin must [add a credit card](./subscribe-by-adding-credit-card) before you can run this example.

</Admonition>

## Open the example notebook\{#open-the-example-notebook}

<Procedures>

1. Sign in to the Zilliz Cloud console and select your project and region.

1. Open **Notebooks** in Zilliz Studio. If the list is empty in a new project, reopen **Notebooks** after a few moments. In the **examples** folder, open **01 · Deduplicate & Search Images**.

    ![The example notebook with the free sandbox selected and an outline of the three image processing steps](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/f0f00c6c481df8e082bed9a906c3e969e2194cfc0ed3ce67d57894bc1dfe1cf3.png)

1. Find the first Python code cell under **Step 1**. Leave the code unchanged for now.

</Procedures>

A **notebook** keeps instructions, code, and results together. Each block is a **cell**. You can run a single code cell and inspect its output before moving on. The three code cells in this notebook share data, so run them in order the first time.

## Load and explore the photos\{#load-and-explore-the-photos}

The **sandbox** runs your Python code. This example uses the free sandbox and creates separate storage for the sample files. Rerunning the example can overwrite those files.

<Procedures>

1. Check that the compute selector at the top of the notebook shows **1 vCPU · 2 GiB · Free**.

1. Click **Run** in the first code cell. Wait for the output table to appear. The cell downloads a sample from the public [jasperai/monet dataset](https://huggingface.co/datasets/jasperai/monet) on Hugging Face.

    The first time you run this cell, it creates a **volume**, a place to store files in your project. The notebook saves the sample as `raw/monet.parquet` in this volume. The volume name starts with `demo-visual-catalog-`.

1. In the output table, compare a few thumbnails with their captions. Each row also contains an **embedding**, a list of numbers that represents visual features of the photo. The sample already includes these vectors.

1. Click **Data Profile** above the table. Look for the summary below the **embedding** column header. The **512d** label means each image has a vector with 512 values.

    ![Data Profile showing 789 photos with captions, aesthetic scores, and 512-dimensional embeddings](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/8091de9f545f4f2c214006050bda6e9b5b88f2bcb060a706f4e1da21712ab1c7.png)

1. Click the summary below **embedding**, then select **2D Embedding Map**. Clicking the column name sorts the table. If the table is still loading, wait for the full row count to appear.

    ![The 2D Embedding Map plots the 789 photos as points based on their vectors](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/93cf5ccce0eb8730c2e83993b7fa78011b9d23de8d2d6947856156776a3df33f.png)

1. Hover over nearby points and compare their thumbnails. Can you spot photos with similar colors, subjects, or compositions?

</Procedures>

The map gives you a way to explore the images visually. The next cell compares the full vectors to decide which photos to remove.

## Remove near-duplicates\{#remove-near-duplicates}

The second code cell compares each pair of images using **cosine similarity**, a measure of how closely two vectors point in the same direction. A score close to 1 indicates a close match.

For this dataset, the example treats a pair as near-duplicates when the score exceeds `0.87`. It removes the later row in each matching pair and saves the remaining rows to `curated/monet_deduped.parquet`. The original file stays in place.

<Procedures>

1. Run the second code cell.

1. Check the counts above the output table. In the sample run, the notebook found 16 matching pairs but removed only 14 of the 789 rows. A photo can appear in more than one pair, so the cleaned file contains 775 photos.

    ![Matching pairs of images with their captions and cosine similarity scores](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/294b90308a34063c94059a5e95183dad6da0e5bf522ce08cb659c0d2a1e26f76.png)

1. Compare **img_a** and **img_b** in a few rows, then look at their **sim** scores. Would you keep both images in any of those pairs? The threshold is a choice you can revisit for your own dataset.

</Procedures>

## Search with a photo\{#search-with-a-photo}

<Procedures>

1. Run the third code cell with the default `query_idx = 554`. This value selects a row in the cleaned dataset.

1. Find the photo labeled **Query**. Compare it with **Top-1** through **Top-5**, the five closest matches ranked by cosine similarity. Look at the images as well as their scores. Do the results show different views of a similar subject?

    ![A sunset photo in the Query row and its five closest matches ranked by similarity](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/b6785f955ba99061a2e227067e85593cd92331b829b293770d0b5a8b3e3b4c7c.png)

1. Change the first line of the third cell to select the first photo in the cleaned dataset.

    ```python
    query_idx = 0
    ```

1. Run only the third cell again. In this sample, the **Query** changes from a sunset to two children in an elevator. Compare the new matches with the previous ones.

</Procedures>

You just tested a different query without downloading or cleaning the data again. The third cell reused the `deduped` table in the sandbox. If you start a fresh session and see a message that `deduped` is undefined, run the first two cells in order to rebuild it. Restarting the sandbox clears Python variables but leaves the files on the volume intact.

## Save your work\{#save-your-work}

A **version** captures the notebook code and its runtime environment. It excludes credentials and cell outputs. You can continue editing the draft while keeping that version available.

<Procedures>

1. Click **Save Version** at the top of the notebook.

1. Optionally, enter a note describing your changes.

1. Click **Save Code & Environment**. If this is your first version, check that the notebook shows **Saved as v1**.

</Procedures>

## What's next?\{#whats-next}

<Admonition type="info" title="Requirements for other examples">

Other examples that use a database cluster, Spark, or Ray require a credit card on file, even during the volume trial. Spark and Ray also require access to those services.

</Admonition>

- **Try your own analysis.** Create a blank notebook in **Notebooks**, or explore **Gallery** for examples that use other data sources and tools.
- **Reuse the cleaned data.** Learn how to [manage files in a volume](./managed-volume) and [import data into a cluster](./import-data).
- **Automate recurring work.** If new photos arrive every week, adapt the notebook to read each new batch and write to a separate output path. Publish a saved version as a **pipeline** and set a **schedule**. Each execution creates a **run** you can inspect to check the result.
