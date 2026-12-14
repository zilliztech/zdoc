---
title: "Zilliz Claude Code Plugin Setup | Cloud"
slug: /zilliz-plugin-setup
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "This guide explains how to install and set up the Zilliz Plugin in Claude Code. | Cloud"
type: origin
displayed_sidebar: default
token: cloud-zilliz-plugin-setup
sidebar_label: "Setup"
sidebar_position: 1
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/zilliz-plugin-setup/source.md"

---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
import Procedures from '@site/src/components/Procedures';

# Zilliz Claude Code Plugin Setup

This guide explains how to install and set up the Zilliz Plugin in Claude Code.

## Prerequisites\{#prerequisites}

- You have already installed [Claude Code](https://code.claude.com/).

## Setup Procedure\{#setup-procedure}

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

</Procedures>

If your environment does not support marketplace discovery, you may still be able to install the plugin by adding the Zilliz plugin marketplace manually.

<details>

<summary>Install by adding Zilliz Cloud plugin marketplace</summary>

1. Run Claude Code

    ```bash
    > claude
    ```

1. Add the Zilliz Plugin marketplace.

    ```bash
    /plugin marketplace add zilliztech/zilliz-plugin
    ```

1. Install the plugin

    ```bash
    /plugin install zilliz@zilliztech/zilliz-plugin
    ```

</details>

## Initial Setup\{#initial-setup}

After installation, run the quickstart wizard:

```bash
/zilliz:setup
```

The wizard will guide you through:

<Procedures>

1. Install Zilliz CLI.

    The plugin requires the Zilliz CLI. If not installed, run:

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
    zilliz auth login
    ```

    This opens a browser for authentication. After login, your credentials are stored locally.

1. Connect to your cluster.

    Configure your default cluster connection:

    ```bash
    zilliz context set --cluster-id <your-cluster-id>
    ```

    Or let the plugin help you select from available clusters.

</Procedures>

## Verification\{#verification}

Test the plugin with a simple command:

```plaintext
You: "List my clusters"
```

The plugin should display your Zilliz Cloud clusters.

## Troubleshooting\{#troubleshooting}

- **Plugin shows "CLI not found"**

    **Solution**: Install the Zilliz CLI:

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

- **Authentication fails**

    **Solution**:

    1. Check your internet connection

    1. Verify your Zilliz Cloud account is active

    1. Try logging out and back in:

    ```bash
    zilliz logout
    zilliz login
    ```

1. **"No cluster configured"**

    **Solution**: Set a default cluster:

    ```bash
    zilliz context set --cluster-id <cluster-id>
    ```

## Next Steps\{#next-steps}

- [Capabilities Reference](./zilliz-plugin-capabilities)

- [Examples](./zilliz-plugin-examples)
