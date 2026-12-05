---
title: "list-services | Cloud"
slug: /cli/cli/PrivateLink-listservices
sidebar_label: "list-services"
beta: false
added_since: v1.4.x
last_modified: false
deprecate_since: false
description: "此操作列出可用的 PrivateLink Endpoint 服务。 | Cloud"
sidebar_position: 5
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# list-services

此操作列出可用的 PrivateLink Endpoint 服务。

## 概要\{#synopsis}

```bash
zilliz privatelink list-services [OPTIONS]
```

## 选项\{#options}

- **--region-id** (*string*) -

    按云区域筛选。

## 示例\{#example}

```bash
zilliz privatelink list-services
zilliz privatelink list-services --region-id aws-us-east-1
```