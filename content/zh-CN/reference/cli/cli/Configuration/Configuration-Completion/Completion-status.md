---
title: "status | Cloud"
slug: /cli/cli/Completion-status
sidebar_label: "status"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "此操作会检查 Shell 自动补全是否已安装。 | Cloud"
sidebar_position: 3
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# status

此操作会检查 Shell 自动补全是否已安装。

## 说明\{#description}

此命令会检查 Shell 的 RC 文件中是否存在由 `zilliz completion install` 写入的补全设置。

## 概要\{#synopsis}

```bash
zilliz completion status [<SHELL>]
```

## 选项\{#options}

- **SHELL** (*string*) -

    指定要检查的 Shell。可选值为 `bash`、`zsh`、`fish`、`elvish` 和 `powershell`。如果省略，CLI 会从 `$SHELL` 检测当前 Shell。

## 示例\{#example}

```bash
# Check the current shell
zilliz completion status

# Check zsh explicitly
zilliz completion status zsh
```