---
title: "Quickstart to CLI & Agent Integration | Cloud"
slug: /cli-and-agent-integration-guide
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Install Zilliz CLI and the agent integration that matches your local workflow. Zilliz supports agent integration through the Zilliz Plugin for Claude Code and OpenAI Codex, the Zilliz Skill for skill-compatible agents, and the Zilliz CLI for direct terminal or automation workflows. | Cloud"
type: origin
displayed_sidebar: default
token: cloud-cli-and-agent-integration-guide
sidebar_label: "Quickstart to CLI & Agent Integration"
sidebar_position: 1
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/cli-and-agent-integration-guide/source.md"

---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
import Procedures from '@site/src/components/Procedures';

# Quickstart to CLI & Agent Integration

Install Zilliz CLI and the agent integration that matches your local workflow. Zilliz supports agent integration through the Zilliz Plugin for Claude Code and OpenAI Codex, the Zilliz Skill for skill-compatible agents, and the Zilliz CLI for direct terminal or automation workflows.

After setup, you can ask your agent to operate Zilliz Cloud directly, or use the CLI in scripts and terminals.

## Installation\{#installation}

Before you start, ensure that you have:

- A [Zilliz Cloud account](https://cloud.zilliz.com/login).

- Claude Code, if you want to use the [Zilliz Claude Code Plugin](./zilliz-plugin).

- Codex, if you want to use the [Codex Plugin](./zilliz-codex-plugin).

- Node.js, if you want to install [Zilliz Skill](https://github.com/zilliztech/zilliz-skill).

### Install Zilliz Plugin for OpenAI Codex\{#install-zilliz-plugin-for-openai-codex}

Use the [Zilliz](https://github.com/zilliztech/zilliz-plugin)[ Plugin](https://github.com/zilliztech/zilliz-plugin) if you want to operate Zilliz Cloud directly from OpenAI Codex.

<Procedures>

1. Add the marketplace.

    ```plaintext
    codex plugin marketplace add zilliztech/zilliz-plugin
    ```

1. Open `/plugins` in Codex and install `zilliz` from the marketplace.

</Procedures>

You can also install directly with [codex-marketplace](https://www.npmjs.com/package/codex-marketplace) as follows.

```plaintext
npx codex-marketplace add zilliztech/zilliz-plugin --plugins
```

### Install Zilliz Plugin for Claude Code\{#install-zilliz-plugin-for-claude-code}

Use the [Zilliz Claude Code Plugin](./zilliz-plugin) if you want to operate Zilliz Cloud directly from Claude Code.

<Procedures>

1. Run Claude Code

    ```bash
    > claude
    ```

1. Open the plugin marketplace

    ```bash
    /plugin
    ```

1. Find and install the Zilliz Plugin

    Go to the **Discover** tab and search for zilliz. Select the zilliz plugin to install it.

    ![TqS3b4z7Ho9xcXxHJaIc7HTZn1e](https://zdoc-images.s3.us-west-2.amazonaws.com/tqs3b4z7ho9xcxxhjaic7htzn1e.png "TqS3b4z7Ho9xcXxHJaIc7HTZn1e")

1. Run the quickstart wizard. The wizard guides you through CLI installation, authentication, cluster connection, and first operations.

    ```plaintext
    /zilliz:quickstart
    ```

</Procedures>

### Install Zilliz Skill for common agent frameworks\{#install-zilliz-skill-for-common-agent-frameworks}

If your coding agent, such as Codex, Gemini CLI, Cursor, or another skill-compatible agent, supports agent skills, install [Zilliz Skill](https://github.com/zilliztech/zilliz-skill) as follows:

```bash
npx skills add zilliztech/zilliz-skill
```

This command will prompt you to choose the target agent framework and installation scope.

### Install Zilliz CLI\{#install-zilliz-cli}

The [Zilliz CLI](/reference/cli/cli/overview) is the base command-line tool used by the Plugin and Skill.

<Procedures>

1. Install Zilliz CLI.

    <Tabs groupId="cli-install" defaultValue='linux' values={[{"label":"macOS / Linux","value":"linux"},{"label":"Windows","value":"windows"}]}>

    <TabItem value="linux">

    ```bash
    curl -fsSL https://zilliz.com/cli/install.sh | bash
    ```

    </TabItem>

    <TabItem value="windows">

    ```bash
    irm https://zilliz.com/cli/install.ps1 | iex
    ```

    </TabItem>

    </Tabs>

    Verify installation:

    ```bash
    zilliz --version
    ```

1. Authenticate.

    Authenticate with your Zilliz Cloud account:

    ```bash
    zilliz login
    ```

    This opens a browser for authentication. After login, your credentials are stored locally.

</Procedures>

## When to use CLI, Plugin, or Skill\{#when-to-use-cli-plugin-or-skill}

Use these tools when you need to:

- Develop and test manually from your local environment.

- Write automated operations scripts for repeatable workflows.

- Enable your agent to call Serving Cluster or Lake-Search services automatically.

### Tool comparison\{#tool-comparison}

The Claude Code Plugin, Zilliz Skill, and Zilliz CLI should cover the same main capabilities. Choose based on workflow, not feature scope.

|  | **OpenAI Codex plugin** | **Claude Code Plugin** | **Zilliz Skill** | **Zilliz CLI** |
| --- | --- | --- | --- | --- |
| **Best for** | Codex natural-language workflows | Claude Code natural-language workflows | Skill-compatible coding agents | Terminal use, scripts, and CI |
| **Setup** | Guided setup through the `quickstart` skill | `/zilliz:quickstart` | `npx skills add zilliztech/zilliz-skill` | Install script + `zilliz login` |
| **Natural language** | Yes | Yes | Yes | No |
| **Automation** | Agent-assisted | Agent-assisted | Agent-assisted | Script-first |
| **Structured output** | Agent-readable responses | Agent-readable responses | Agent-readable responses | `--output json` for scripts |

### Supported capabilities\{#supported-capabilities}

The following table explains the capabilities of the CLI, Plugin and Skill.

| Area | What You Can Do |
| --- | --- |
| Clusters | Create, delete, suspend, resume, modify |
| Collections | Create with custom schema, load, release, rename, drop |
| Vectors | Search, query, insert, upsert, delete, hybrid search |
| Indexes | Create (AUTOINDEX), list, describe, drop |
| Databases | Create, list, describe, drop |
| Users & Roles | RBAC setup, privilege management |
| Backups | Create, restore, export, policy management |
| Import | Bulk data import from S3/GCS/Azure Blob Storage |
| Partitions | Create, load, release, manage |
| Monitoring | Cluster status, collection stats, load states |
| Projects | Project and region management |
| Billing | Usage queries, invoices |

## What you can ask your agent to do\{#what-you-can-ask-your-agent-to-do}

After installation, describe the task directly. Your agent should translate the request into the corresponding Zilliz CLI commands. The following examples show how a natural-language request maps to the CLI commands your agent is expected to run.

- **List my clusters and show which one is currently active.**

    Expected CLI commands:

    ```bash
    zilliz cluster list
    zilliz context current
    ```

- **Create a collection for product embeddings with a 768-dimensional vector field.**

    Expected CLI command:

    ```bash
    zilliz collection create --name product_embeddings --dimension 768
    ```

- **Import data from S3 into my collection and check the import job status.**

    Expected CLI command:

    ```bash
    zilliz import start --cluster-id <cluster-id> --collection product_embeddings --body '{"files": [["s3://bucket/path/data.json"]]}'
    ```

- **Create a backup for my production cluster.**

    Expected CLI command:

    ```bash
    zilliz backup create --cluster-id <cluster-id>
    ```

- **Search my collection with a metadata filter and return the top 10 results.**

    Expected CLI command:

    ```bash
    zilliz vector search --collection product_embeddings --data '[[0.1, 0.2, 0.3]]' --filter 'age > 20' --limit 10 --output-fields '["name", "age"]'
    ```

- **Create a role with read-only access to the analytics collection.**

    Expected CLI commands:

    ```bash
    zilliz role create --role analytics_readonly
    zilliz role grant-privilege --role analytics_readonly --object-type Collection --object-name analytics --privilege Search
    zilliz role grant-privilege --role analytics_readonly --object-type Collection --object-name analytics --privilege Query
    ```
