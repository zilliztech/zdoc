---
title: "switch | Cloud"
slug: /cli/cli/Switch
sidebar_label: "switch"
beta: false
added_since: v2.0.x
last_modified: false
deprecate_since: false
description: "この操作は別の organization に切り替えます。 | Cloud"
sidebar_position: 6
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# switch

この操作は別の organization に切り替えます。

<strong>Note:</strong> `zilliz auth switch` は後方互換性のために残された非推奨のエイリアスです。新しいスクリプトではこのコマンドを使用してください。

## Description\{#description}

organization を切り替えると現在のクラスターコンテキストがクリアされるため、クラスターコマンドを実行する前に `zilliz context set` で再設定してください。

organization ID を省略すると、対話形式の選択リストが表示されます。非対話型シェルでは、organization ID を明示的に指定してください。

organization データはブラウザログイン後に利用できます。organization データが見つからない場合は、先に `zilliz login` を実行してください。

## Synopsis\{#synopsis}

```bash
zilliz switch [<ORG_ID>]
```

## Options\{#options}

- **ORG_ID** (*string*) -

    切り替え先の organization ID または名前を指定します。省略した場合、対話形式の選択リストが表示されます。

## Example\{#example}

```bash
# Select an organization interactively
zilliz switch

# Switch to a specific organization
zilliz switch org-xxxxxxxxxxxx
```