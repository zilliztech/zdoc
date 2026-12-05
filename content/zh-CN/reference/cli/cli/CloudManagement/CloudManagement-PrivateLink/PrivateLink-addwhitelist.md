---
title: "add-whitelist | Cloud"
slug: /cli/cli/PrivateLink-addwhitelist
sidebar_label: "add-whitelist"
beta: false
added_since: v1.4.x
last_modified: false
deprecate_since: false
description: "此操作会将区域添加到 PrivateLink Endpoint 白名单中。 | Cloud"
sidebar_position: 1
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# add-whitelist

此操作会将区域添加到 PrivateLink Endpoint 白名单中。

## 概要\{#synopsis}

```bash
zilliz privatelink add-whitelist [OPTIONS]
```

## 选项\{#options}

- **--project-id** (*string*) -

    **[必需]**

    项目 ID。

- **--region-id** (*string*) -

    **[必需]**

    要加入白名单的 Cloud 区域。

## 示例\{#example}

```bash
zilliz privatelink add-whitelist --project-id proj-xxxx --region-id aws-us-east-1
```