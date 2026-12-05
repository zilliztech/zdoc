---
title: "create | Cloud"
slug: /cli/cli/PrivateLink-create
sidebar_label: "create"
beta: false
added_since: v1.4.x
last_modified: false
deprecate_since: false
description: "This operation creates a PrivateLink endpoint. | Cloud"
sidebar_position: 2
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# create

This operation creates a PrivateLink endpoint.

## Synopsis\{#synopsis}

```bash
zilliz privatelink create [OPTIONS]
```

## Options\{#options}

- **--project-id** (*string*) -

    **[REQUIRED]**

    Project ID.

- **--region-id** (*string*) -

    **[REQUIRED]**

    Cloud region.

- **--endpoint-id** (*string*) -

    **[REQUIRED]**

    VPC endpoint ID (e.g. vpce-xxxx).

- **--gcp-project-id** (*string*) -

    GCP project ID (GCP only).

## Example\{#example}

```bash
zilliz privatelink create --project-id proj-xxxx --region-id aws-us-east-1 --endpoint-id vpce-xxxx
```