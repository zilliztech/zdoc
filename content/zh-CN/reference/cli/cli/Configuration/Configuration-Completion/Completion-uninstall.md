---
title: "uninstall | Cloud"
slug: /cli/cli/Completion-uninstall
sidebar_label: "uninstall"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "此操作会从 Shell 的 RC 文件中移除自动补全。 | Cloud"
sidebar_position: 4
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# uninstall

此操作会从 Shell 的 RC 文件中移除自动补全。

## 说明\{#description}

此命令会从 Shell 的 RC 文件中移除由 `zilliz completion install` 写入的补全设置。如果未找到补全设置，则会提示未移除任何内容。

## 概要\{#synopsis}

```bash
zilliz completion uninstall [<SHELL>]
```

## 选项\{#options}

- **SHELL** (*string*) -

    指定要移除自动补全的 Shell。可选值为 `bash`、`zsh`、`fish`、`elvish` 和 `powershell`。如果省略，CLI 会从 `$SHELL` 检测当前 Shell。

## 示例\{#example}

```bash
# Remove completion for the current shell
zilliz completion uninstall

# Remove zsh completion explicitly
zilliz completion uninstall zsh
```