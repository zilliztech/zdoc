---
title: "apply | Cloud"
slug: /cli/cli/Volume-apply
sidebar_label: "apply"
beta: false
added_since: v1.4.x
last_modified: false
deprecate_since: false
description: "この操作はマネージドボリュームのパスに対する一時アップロード認証情報を返します。 | Cloud"
sidebar_position: 4
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# apply

この操作はマネージドボリュームのパスに対する一時アップロード認証情報を返します。

## Description\{#description}

レスポンスには、ボリュームに直接データをアップロードするためのエンドポイント、バケット、リモートパス、STS 認証情報が含まれます。`--path` でサブディレクトリの認証情報を要求できます。デフォルトはボリュームのルートです。

## Synopsis\{#synopsis}

```bash
zilliz volume apply [OPTIONS]
[--path <value>]
```

## Options\{#options}

- **--name** (*string*) -

    **[必須]**

    ボリューム名を指定します。

- **--path** (*string*) -

    アップロード先のボリューム内ディレクトリを指定します（例: `data/2026-10/`）。デフォルトはボリュームのルートです。

## Example\{#example}

```bash
# Request credentials for a subdirectory
zilliz volume apply --name my-volume --path data/2026-10/

# Request credentials for the volume root
zilliz volume apply --name my-volume
```