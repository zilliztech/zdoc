---
title: "upload | Cloud"
slug: /cli/cli/Volume-upload
sidebar_label: "upload"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "此操作会将本地文件或目录上传到 Volume。 | Cloud"
sidebar_position: 6
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# upload

此操作会将本地文件或目录上传到 Volume。

## 说明\{#description}

文件会上传到 Volume 根目录，或上传到 `--path` 指定的目录。大文件会以分片方式上传，`--part-size` 用于设置分片大小（MiB）。

`--policy` 用于控制目标位置已存在文件时的行为：`overwrite`、`skip-if-exists`、`skip-if-same-size` 或 `size-and-mtime`。

## 概要\{#synopsis}

```bash
zilliz volume upload
--name <value>
--source <value>
[--path <value>]
[--concurrency <value>]
[--part-size <value>]
[--policy <value>]
[--max-retries <value>]
[--api-key <value>]
[--no-header]
[--query <value>]
[--output <value>]
```

## 选项\{#options}

- **--name** (*string*) -

    **[必需]**

    指定 Volume 名称。

- **--source** (*string*) -

    **[必需]**

    指定要上传的本地文件或目录。

- **--path** (*string*) -

    指定 Volume 内的目录。默认为 Volume 根目录。

- **--concurrency** (*integer*) -

    指定并发上传请求数。

- **--part-size** (*integer*) -

    指定分片大小（MiB），范围为 5 到 5120。默认自动选择。

- **--policy** (*string*) -

    指定已存在文件的处理方式：`overwrite`、`skip-if-exists`、`skip-if-same-size` 或 `size-and-mtime`。

- **--max-retries** (*integer*) -

    指定存储请求失败时的重试次数。

- **--api-key** (*string*) -

    指定 API Key，优先于环境变量和配置文件。

- **--no-header** (*boolean*) -

    指定当输出格式为 `table` 或 `csv` 时是否省略表头行。

- **--query, -q** (*string*) -

    指定用于筛选输出的 JMESPath 表达式。

- **--output, -o** (*string*) -

    指定输出格式。可选值为 `json`、`table`、`text`、`yaml` 和 `csv`。

## 示例\{#example}

```bash
# Upload a directory to the volume root
zilliz volume upload --name my-volume --source ./data

# Upload into a subdirectory and skip files that already exist
zilliz volume upload --name my-volume --source ./data --path imports/2026-12 --policy skip-if-exists
```