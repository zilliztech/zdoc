---
title: "switch | Cloud"
slug: /cli/cli/Switch
sidebar_label: "switch"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "This operation switches to a different organization. | Cloud"
sidebar_position: 6
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# switch

This operation switches to a different organization.

<strong>Note:</strong> `zilliz auth switch` is a deprecated alias kept for backwards compatibility. Use this command in new scripts.

## Description\{#description}

Switching organizations clears the current cluster context, so configure it again with `zilliz context set` before running cluster commands.

If you omit the organization ID, an interactive selection list is displayed. In a non-interactive shell, pass the ID explicitly.

Organization data is available after browser login. If no organization data is found, run `zilliz login` first.

## Synopsis\{#synopsis}

```bash
zilliz switch [<ORG_ID>]
```

## Options\{#options}

- **ORG_ID** (*string*) -

    Indicates the organization ID or name to switch to. If omitted, an interactive selection list is displayed.

## Example\{#example}

```bash
# Select an organization interactively
zilliz switch

# Switch to a specific organization
zilliz switch org-xxxxxxxxxxxx
```