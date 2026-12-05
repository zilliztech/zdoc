---
title: "get | Cloud"
slug: /cli/cli/Configure-get
sidebar_label: "get"
beta: false
added_since: v0.1.x
last_modified: false
deprecate_since: false
description: "此操作获取一个配置值。 | Cloud"
sidebar_position: 2
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# get

此操作获取一个配置值。

## 概要\{#synopsis}

```bash
zilliz configure get <KEY>
```

## 选项\{#options}

- **KEY** (*string*) -

    **[必需]**

    表示目标配置项的名称。

## 示例\{#example}

```bash
zilliz configure get output
```