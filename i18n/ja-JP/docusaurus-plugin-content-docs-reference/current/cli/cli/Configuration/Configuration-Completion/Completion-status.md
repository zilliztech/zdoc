---
title: "status | Cloud"
slug: /cli/cli/Completion-status
sidebar_label: "status"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "この操作はシェル補完がインストールされているかどうかを確認します。 | Cloud"
sidebar_position: 3
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# status

この操作はシェル補完がインストールされているかどうかを確認します。

## Description\{#description}

このコマンドは、`zilliz completion install` によって書き込まれた補完設定がシェルの RC ファイルに存在するかどうかを確認します。

## Synopsis\{#synopsis}

```bash
zilliz completion status [<SHELL>]
```

## Options\{#options}

- **SHELL** (*string*) -

    確認するシェルを指定します。指定可能な値は `bash`、`zsh`、`fish`、`elvish`、`powershell` です。省略した場合、CLI は `$SHELL` から現在のシェルを検出します。

## Example\{#example}

```bash
# Check the current shell
zilliz completion status

# Check zsh explicitly
zilliz completion status zsh
```