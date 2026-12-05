---
title: "apply | Cloud"
slug: /cli/cli/Volume-apply
sidebar_label: "apply"
beta: false
added_since: v1.4.x
last_modified: false
deprecate_since: false
description: "此操作会为托管 Volume 的路径返回临时上传凭据。 | Cloud"
sidebar_position: 4
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# apply

此操作会为托管 Volume 的路径返回临时上传凭据。

## 说明\{#description}

响应包含 endpoint、bucket、远程路径和 STS 凭据，可用于直接向 Volume 上传数据。使用 `--path` 请求子目录的凭据；默认使用 Volume 根目录。

## 概要\{#synopsis}

```bash
zilliz volume apply [OPTIONS]
[--path <value>]
```

## 选项\{#options}

- **--name** (*string*) -

    **[必需]**

    指定 Volume 名称。

- **--path** (*string*) -

    指定 Volume 内用于上传的目录，例如 `data/2026-10/`。默认为 Volume 根目录。

## 示例\{#example}

```bash
# Request credentials for a subdirectory
zilliz volume apply --name my-volume --path data/2026-10/

# Request credentials for the volume root
zilliz volume apply --name my-volume
```