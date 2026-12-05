---
title: "install | Cloud"
slug: /cli/cli/Completion-install
sidebar_label: "install"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "此操作会为 Zilliz CLI 安装 Shell 自动补全。 | Cloud"
sidebar_position: 1
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# install

此操作会为 Zilliz CLI 安装 Shell 自动补全。

## 说明\{#description}

Shell 自动补全让您可以使用 Tab 键补全 `zilliz` 子命令和选项。

支持的 Shell 包括 `bash`、`zsh`、`fish`、`elvish` 和 `powershell`。如果省略 Shell，CLI 会从 `$SHELL` 检测当前 Shell。

默认情况下，此命令会打印需要添加到 Shell RC 文件中的内容。使用 `--apply` 可将补全设置自动写入 RC 文件。

## 概要\{#synopsis}

```bash
zilliz completion install [<SHELL>]
[--apply]
```

## 选项\{#options}

- **SHELL** (*string*) -

    指定要安装自动补全的 Shell。可选值为 `bash`、`zsh`、`fish`、`elvish` 和 `powershell`。如果省略，CLI 会从 `$SHELL` 检测当前 Shell。

- **--apply** (*boolean*) -

    将补全设置写入 Shell 的 RC 文件，而不是打印出来。

## 示例\{#example}

```bash
# Print the setup line for the current shell
zilliz completion install

# Install zsh completion and write it to ~/.zshrc
zilliz completion install zsh --apply
```