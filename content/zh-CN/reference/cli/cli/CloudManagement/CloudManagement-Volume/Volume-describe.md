---
title: "describe | Cloud"
slug: /cli/cli/Volume-describe
sidebar_label: "describe"
beta: false
added_since: v1.4.x
last_modified: false
deprecate_since: false
description: "此操作可获取卷的详细信息。 | Cloud"
sidebar_position: 5
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# describe

此操作可获取卷的详细信息。

## 概要\{#synopsis}

```bash
zilliz volume describe [OPTIONS]
```

## 选项\{#options}

- **--name** (*string*) -

    **[必需]**

    **[必填]**

    卷名称。

## 示例\{#example}

```bash
zilliz volume describe --name my-volume
```