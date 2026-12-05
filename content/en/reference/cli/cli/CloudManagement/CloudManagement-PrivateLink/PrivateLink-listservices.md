---
title: "list-services | Cloud"
slug: /cli/cli/PrivateLink-listservices
sidebar_label: "list-services"
beta: false
added_since: v1.4.x
last_modified: false
deprecate_since: false
description: "This operation lists available PrivateLink endpoint services. | Cloud"
sidebar_position: 5
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# list-services

This operation lists available PrivateLink endpoint services.

## Synopsis\{#synopsis}

```bash
zilliz privatelink list-services [OPTIONS]
```

## Options\{#options}

- **--region-id** (*string*) -

    Filter by cloud region.

## Example\{#example}

```bash
zilliz privatelink list-services
zilliz privatelink list-services --region-id aws-us-east-1
```