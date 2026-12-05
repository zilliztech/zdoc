---
title: "install | Cloud"
slug: /cli/cli/Completion-install
sidebar_label: "install"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "この操作は Zilliz CLI のシェル補完をインストールします。 | Cloud"
sidebar_position: 1
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# install

この操作は Zilliz CLI のシェル補完をインストールします。

## Description\{#description}

シェル補完を使用すると、Tab キーで `zilliz` のサブコマンドとオプションを補完できます。

サポートされるシェルは `bash`、`zsh`、`fish`、`elvish`、`powershell` です。シェルを省略すると、CLI は `$SHELL` から現在のシェルを検出します。

デフォルトでは、シェルの RC ファイルに追加する行が出力されます。`--apply` を指定すると、補完設定が RC ファイルに自動的に書き込まれます。

## Synopsis\{#synopsis}

```bash
zilliz completion install [<SHELL>]
[--apply]
```

## Options\{#options}

- **SHELL** (*string*) -

    補完をインストールするシェルを指定します。指定可能な値は `bash`、`zsh`、`fish`、`elvish`、`powershell` です。省略した場合、CLI は `$SHELL` から現在のシェルを検出します。

- **--apply** (*boolean*) -

    補完設定を出力する代わりに、シェルの RC ファイルに書き込みます。

## Example\{#example}

```bash
# Print the setup line for the current shell
zilliz completion install

# Install zsh completion and write it to ~/.zshrc
zilliz completion install zsh --apply
```