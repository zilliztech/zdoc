---
title: "show | Cloud"
slug: /cli/cli/Completion-show
sidebar_label: "show"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "此操作会打印指定 Shell 的自动补全脚本。 | Cloud"
sidebar_position: 2
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# show

此操作会打印指定 Shell 的自动补全脚本。

## 说明\{#description}

补全脚本会写入标准输出。您可以使用此命令查看脚本，或在自行管理的配置文件中 source 它。

## 概要\{#synopsis}

```bash
zilliz completion show <SHELL>
```

## 选项\{#options}

- **SHELL** (*string*) -

    **[必需]**

    指定要打印补全脚本的 Shell。可选值为 `bash`、`zsh`、`fish`、`elvish` 和 `powershell`。

## 示例\{#example}

```bash
# Print the zsh completion script
zilliz completion show zsh

# Source the bash completion script in the current shell
source <(zilliz completion show bash)
```