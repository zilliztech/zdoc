---
title: "get | Cloud"
slug: /cli/cli/Configure-get
sidebar_label: "get"
beta: false
added_since: v0.1.x
last_modified: false
deprecate_since: false
description: "This operation gets a configuration value. | Cloud"
sidebar_position: 2
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# get

This operation gets a configuration value.

## Synopsis\{#synopsis}

```bash
zilliz configure get <KEY>
```

## Options\{#options}

- **KEY** (*string*) -

    **[REQUIRED]**

    Indicates the name of the target configuration item.

## Example\{#example}

```bash
zilliz configure get output
```