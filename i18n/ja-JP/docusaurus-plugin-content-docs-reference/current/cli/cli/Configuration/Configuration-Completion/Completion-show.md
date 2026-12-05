---
title: "show | Cloud"
slug: /cli/cli/Completion-show
sidebar_label: "show"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "この操作は指定したシェルの補完スクリプトを出力します。 | Cloud"
sidebar_position: 2
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# show

この操作は指定したシェルの補完スクリプトを出力します。

## Description\{#description}

補完スクリプトは標準出力に書き込まれます。このコマンドを使用してスクリプトを確認したり、独自に管理している設定ファイルから読み込んだりできます。

## Synopsis\{#synopsis}

```bash
zilliz completion show <SHELL>
```

## Options\{#options}

- **SHELL** (*string*) -

    **[必須]**

    補完スクリプトを出力するシェルを指定します。指定可能な値は `bash`、`zsh`、`fish`、`elvish`、`powershell` です。

## Example\{#example}

```bash
# Print the zsh completion script
zilliz completion show zsh

# Source the bash completion script in the current shell
source <(zilliz completion show bash)
```