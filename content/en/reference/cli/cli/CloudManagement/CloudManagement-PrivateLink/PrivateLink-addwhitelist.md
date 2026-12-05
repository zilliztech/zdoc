---
title: "add-whitelist | Cloud"
slug: /cli/cli/PrivateLink-addwhitelist
sidebar_label: "add-whitelist"
beta: false
added_since: v1.4.x
last_modified: false
deprecate_since: false
description: "This operation adds region to PrivateLink endpoint whitelist. | Cloud"
sidebar_position: 1
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# add-whitelist

This operation adds region to PrivateLink endpoint whitelist.

## Synopsis\{#synopsis}

```bash
zilliz privatelink add-whitelist [OPTIONS]
```

## Options\{#options}

- **--project-id** (*string*) -

    **[REQUIRED]**

    Project ID.

- **--region-id** (*string*) -

    **[REQUIRED]**

    Cloud region to whitelist.

## Example\{#example}

```bash
zilliz privatelink add-whitelist --project-id proj-xxxx --region-id aws-us-east-1
```