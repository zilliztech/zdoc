---
title: "uninstall | Cloud"
slug: /cli/cli/Completion-uninstall
sidebar_label: "uninstall"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "この操作はシェルの RC ファイルから補完設定を削除します。 | Cloud"
sidebar_position: 4
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# uninstall

この操作はシェルの RC ファイルから補完設定を削除します。

## Description\{#description}

このコマンドは、`zilliz completion install` によって書き込まれた補完設定をシェルの RC ファイルから削除します。設定が見つからない場合は、何も削除されなかったことが報告されます。

## Synopsis\{#synopsis}

```bash
zilliz completion uninstall [<SHELL>]
```

## Options\{#options}

- **SHELL** (*string*) -

    補完を削除するシェルを指定します。指定可能な値は `bash`、`zsh`、`fish`、`elvish`、`powershell` です。省略した場合、CLI は `$SHELL` から現在のシェルを検出します。

## Example\{#example}

```bash
# Remove completion for the current shell
zilliz completion uninstall

# Remove zsh completion explicitly
zilliz completion uninstall zsh
```