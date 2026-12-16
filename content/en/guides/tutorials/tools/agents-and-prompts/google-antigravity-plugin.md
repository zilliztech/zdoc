---
title: "Zilliz Antigravity Plugin | Cloud"
slug: /google-antigravity-plugin
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "The official Zilliz Cloud plugin for Google Antigravity (zilliz) brings full-lifecycle management of Zilliz Cloud and Milvus vector databases directly across the Antigravity App, Antigravity IDE extensions, and the agy CLI. | Cloud"
type: origin
displayed_sidebar: default
token: cloud-google-antigravity-plugin
sidebar_label: "Google Antigravity Plugin"
sidebar_position: 15
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/google-antigravity-plugin/source.md"
channel: next
sidebar_custom_props:
  channel: next

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# Zilliz Antigravity Plugin

The official **Zilliz Cloud** plugin for **Google Antigravity** (**zilliz**) brings full-lifecycle management of Zilliz Cloud and Milvus vector databases directly across the Antigravity App, Antigravity IDE extensions, and the **agy** CLI.

## Overview\{#overview}

Instead of switching across cloud consoles, object-storage scripts, evaluation notebooks, and monitoring dashboards, you can describe your goal in plain language and let Antigravity orchestrate everything end to end.

Powered by **24 progressive-disclosure Agent Skills** and the standalone **zilliz-cli** binary, Antigravity loads only the exact skill needed for your current task—keeping your context window lean while executing verified control-plane and data-plane operations.

The following table lists what you can do with this plugin in detail.

| **Lifecycle Area** | **Included Skills** | **Example Natural-Language Tasks** |
| --- | --- | --- |
| **Onboarding & Setup** | quickstart, setup, status | Install and verify zilliz-cli, guide browser OAuth login, bind active cluster context, and inspect overall workspace health. |
| **Cloud Compute & Projects** | cluster, on-demand-cluster, project-region, billing | Provision Free, Serverless, Dedicated, or Vector Lake clusters (for example on **gcp-us-west1**), scale CUs/replicas, suspend/resume clusters, and check usage or invoices. |
| **Schema, Index & Hybrid Search** | database, collection, partition, index, vector, external-collection | Design multi-vector schemas with AUTOINDEX and native BM25 functions, insert/upsert data, and benchmark dense vs. RRF/weighted hybrid search. |
| **Volumes & Bulk Ingest** | volume, storage-integration, import, job | Create managed Volumes, upload multi-shard Parquet datasets concurrently, connect GCS/S3/Azure buckets, and monitor async import jobs. |
| **Day-2 Ops, Diagnostics & Backup** | monitoring, diagnose, backup | Audit collection load states, inspect **SEARCH_LATENCY_P99** metrics, troubleshoot slow queries, and create pre-change cluster backups. |
| **Security, Networking & Architecture** | acl, user-role, privatelink, ask-zilliz | Configure cloud-level RBAC and Milvus database roles, manage PrivateLink endpoints, size CUs, and generate idiomatic **pymilvus** RAG & Agent Memory code. |

## Prerequisites\{#prerequisites}

- **Google Antigravity** installed (Antigravity App 2.0+, IDE extension, or **agy** CLI).

- A **Zilliz Cloud account.**

    <Admonition type="info" title="Notes">

    - [Click here to sign up for a free Zilliz Cloud account.](https://cloud.zilliz.com)

        A free-tier cluster becomes available immediately with no credit card required

    - Before running Zilliz CLI login, sign in once at [https://cloud.zilliz.com](https://cloud.zilliz.com) in your browser so that Zilliz Cloud can initialize the default organization for you.

    </Admonition>

- **No local Python runtime required**: The plugin bundles audited installer scripts for macOS, Linux, and Windows that install the standalone **zilliz-cli** binary with mandatory SHA-256 checksum verification.

## First few steps\{#first-few-steps}

In this section, you are going to learn how to install the Zilliz Cloud plugin for Google Antigravity, initiate automated CLI setup, and complete OAuth 2.0 login.

<Procedures>

1. Install the Zilliz Cloud plugin for Google Antigravity.

    You can install the plugin from the Antigravity Marketplace UI, the interactive TUI, or your terminal:

    - **Option A — Antigravity App (Recommended)**

        <Procedures>

        1. Open the left sidebar.

        1. Click **Customizations**.

        1. Select the **Marketplace** tab.

        1. Search for **Zilliz Cloud**.

        1. Click **Add**.

        </Procedures>

    - **Option B — Antigravity CLI Interactive Prompt**

         Run **/plugin** inside an active session, switch to **Discover**, highlight **zilliz**, and press **Ctrl + S** (or run the inline command below).

    - **Option C — Shell CLI (agy)**

        Install directly from the official Marketplace or GitHub repository:

        ```bash
        # Install from the official Antigravity Marketplace
        agy plugin install zilliz

        # Or install directly from the official GitHub repository subdirectory
        agy plugin install https://github.com/zilliztech/zilliz-plugin/tree/main/plugins/zilliz

        # Verify installation
        agy plugin list
        ```

1. Initiate automated CLI setup and complete OAuth 2.0 login.

    <Procedures>

    1. In the Antigravity App, open **Customizations > Installed > Zilliz Cloud** and click the first starter prompt chip:
*"Set up zilliz-cli, check my authentication status, and select a Zilliz Cloud cluster"*

    1. If **zilliz** is not yet on your PATH, Antigravity automatically runs the bundled local installer script (**skills/setup/scripts/install-cli.sh** on macOS/Linux or **install-cli.ps1** on Windows), verifies the archive against the official GitHub Release **sha256sums.txt**, and installs **zilliz** to **~/.local/bin/zilliz**.

    1. **Complete OAuth login in your own terminal** (by design, **zilliz login** blocks non-interactive agent stdin so credentials never enter chat logs):

        ```bash
        # Run in your own terminal window
        zilliz login
        # Select "Login with browser (recommended)" and approve the Auth0 Device Code prompt
        ```

        Your OAuth session credentials are saved locally at **~/.zilliz/credentials** with strict **0600** file permissions. Return to Antigravity and say *"Done, verify my login and list my clusters"*—Antigravity will confirm via **zilliz whoami** and bind your active cluster context.

    </Procedures>

</Procedures>

## End-to-end workflows in Antigravity\{#end-to-end-workflows-in-antigravity}

In this section, you are going to learn several workflows for using natural language to provision clusters, ingest data, conduct searches, tune recall rates, and diagnose slow queries or high latency.

### Workflow 1: Day-0 GCP Provisioning & Bulk Parquet Ingestion\{#workflow-1-day-0-gcp-provisioning-and-bulk-parquet-ingestion}

**Prompt**

```plaintext
Create a Serverless cluster in gcp-us-west1, create a managed Volume, upload my local ./gcp_kb/*.parquet shards, and bulk-import them into a hybrid collection named gcp_engineering_kb with 768-dim COSINE dense vectors and native BM25 sparse vectors.
```

**Effects**

With the above prompt, Antigravity chains the **cluster**, **volume**, **collection**, **import**, and **job** skills to provision the cluster, upload the Parquet shards concurrently, monitor the async import job to completion, and verify exact entity counts with **zilliz collection get-stats**.

### Workflow 2: Interactive Hybrid-Search Recall Tuning with Antigravity Artifacts\{#workflow-2-interactive-hybrid-search-recall-tuning-with-antigravity-artifacts}

**Prompt**

```plaintext
Benchmark dense-only COSINE search vs. unfiltered RRF hybrid search on gcp_engineering_kb for "How to handle Vertex AI Gemini batch prediction throttling and ERR_DSQ_429?", render an Interactive Artifact comparing Top-5 rankings, and generate production pymilvus code.
```

**Effects**

With the above prompt, Antigravity executes both queries with `--output json` and renders a side-by-side comparison Artifact. You can leave an inline comment directly on the Artifact—for example, *"Shift hybrid weights to [0.7, 0.3] and filter year >= 2025 to drop deprecated SDK docs"*—and Antigravity automatically re-runs the `zilliz vector hybrid-search` command, promotes the target runbook to Rank #1, and updates your ready-to-ship **pymilvus** snippet.

### Workflow 3: Day-2 P99 Latency Triage & Pre-Change Safety Snapshot\{#workflow-3-day-2-p99-latency-triage-and-pre-change-safety-snapshot}

**Prompt**

```plaintext
Diagnose slow queries or high latency on my active Zilliz Cloud cluster, check SEARCH_LATENCY_P99, and create a safety backup snapshot before we modify indexes.
```

**Effects**

With the above prompt, Antigravity runs read-only health checks across cluster status, collection load state, index coverage, and P99 latency metrics; presents an actionable diagnosis; and, upon your confirmation, creates and verifies a cluster backup upon your confirmation via the `zilliz backup create` and `zilliz backup describe` commands.

## Troubleshooting\{#troubleshooting}

- **OAuth callback error (HTTP 400 / code 20014) on first login.**

    Your email has not initialized a Zilliz Cloud organization yet. Sign in once at [https://cloud.zilliz.com](https://cloud.zilliz.com) in your browser to complete free account initialization, then re-run **zilliz login**.

- **Command not found: zilliz**

    Ensure **~/.local/bin** is in your shell PATH (**export PATH="&#36;HOME/.local/bin:&#36;PATH"**), or ask Antigravity to run the **setup** skill check.

- **Upgrading zilliz-cli**

    Run **zilliz upgrade** in your terminal at any time to fetch the latest checksum-verified binary release.
