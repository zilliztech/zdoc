---
title: "apply | Cloud"
slug: /cli/cli/Volume-apply
sidebar_label: "apply"
beta: false
added_since: v1.4.x
last_modified: false
deprecate_since: false
description: "This operation returns temporary upload credentials for a managed volume path. | Cloud"
sidebar_position: 4
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# apply

This operation returns temporary upload credentials for a managed volume path.

## Description\{#description}

The response includes the endpoint, bucket, remote path, and STS credentials that you can use to upload data directly to the volume. Use `--path` to request credentials for a subdirectory; the volume root is used by default.

## Synopsis\{#synopsis}

```bash
zilliz volume apply [OPTIONS]
[--path <value>]
```

## Options\{#options}

- **--name** (*string*) -

    **[REQUIRED]**

    Volume name.

- **--path** (*string*) -

    Indicates the directory inside the volume to upload into, for example `data/2026-10/`. Defaults to the volume root.

## Example\{#example}

```bash
# Request credentials for a subdirectory
zilliz volume apply --name my-volume --path data/2026-10/

# Request credentials for the volume root
zilliz volume apply --name my-volume
```