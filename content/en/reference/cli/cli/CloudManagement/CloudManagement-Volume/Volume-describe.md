---
title: "describe | Cloud"
slug: /cli/cli/Volume-describe
sidebar_label: "describe"
beta: false
added_since: v1.4.x
last_modified: false
deprecate_since: false
description: "This operation gets details of a volume. | Cloud"
sidebar_position: 5
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# describe

This operation gets details of a volume.

## Synopsis\{#synopsis}

```bash
zilliz volume describe [OPTIONS]
```

## Options\{#options}

- **--name** (*string*) -

    **[REQUIRED]**

    Volume name.

## Example\{#example}

```bash
zilliz volume describe --name my-volume
```