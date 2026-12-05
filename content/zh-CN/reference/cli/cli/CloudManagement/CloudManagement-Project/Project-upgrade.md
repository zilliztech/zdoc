---
title: "upgrade | Cloud"
slug: /cli/cli/Project-upgrade
sidebar_label: "upgrade"
beta: false
added_since: v0.1.x
last_modified: false
deprecate_since: false
description: "此操作会升级项目的订阅计划。 | Cloud"
sidebar_position: 4
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# upgrade

此操作会升级项目的订阅计划。

## 概要\{#synopsis}

```bash
zilliz project upgrade [OPTIONS]
```

## 选项\{#options}

- **--project-id** (*string*) -

    **[必需]**

    **[必填]**

    表示项目 ID，类似于 `proj-xxxxx`。

- **--plan** (*string*) -

    **[必需]**

    表示目标订阅计划。可能的值包括：<include lang="en-US">`Serverless`、`Standard`、</include>`Enterprise`。

## 示例\{#example}

```bash
zilliz project upgrade --project-id proj-xxxxxxxxxxxx --plan Enterprise
```