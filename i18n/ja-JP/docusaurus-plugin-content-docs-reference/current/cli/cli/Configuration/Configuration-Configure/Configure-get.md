---
title: "get | Cloud"
slug: /cli/cli/Configure-get
sidebar_label: "get"
beta: false
added_since: v0.1.x
last_modified: false
deprecate_since: false
description: "この操作は設定値を取得します。 | Cloud"
sidebar_position: 2
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# get

この操作は設定値を取得します。

## Synopsis\{#synopsis}

```bash
zilliz configure get <KEY>
```

## Options\{#options}

- **KEY** (*string*) -

    **[必須]**

    対象の設定項目の名前を示します。

## Example\{#example}

```bash
zilliz configure get output
```