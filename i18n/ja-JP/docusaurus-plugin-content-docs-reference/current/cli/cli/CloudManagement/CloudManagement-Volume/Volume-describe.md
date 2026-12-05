---
title: "describe | Cloud"
slug: /cli/cli/Volume-describe
sidebar_label: "describe"
beta: false
added_since: v1.4.x
last_modified: false
deprecate_since: false
description: "この操作はボリュームの詳細を取得します。 | Cloud"
sidebar_position: 5
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# describe

この操作はボリュームの詳細を取得します。

## Synopsis\{#synopsis}

```bash
zilliz volume describe [OPTIONS]
```

## Options\{#options}

- **--name** (*string*) -

    **[必須]**

    ボリューム名。

## Example\{#example}

```bash
zilliz volume describe --name my-volume
```