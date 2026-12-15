---
title: "Zilliz Claude Code プラグインのセットアップ | Cloud"
slug: /zilliz-plugin-setup
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "このガイドでは、Claude Code に Zilliz プラグインをインストールしてセットアップする方法を説明します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-zilliz-plugin-setup
sidebar_label: "セットアップ"
sidebar_position: 1
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/zilliz-plugin-setup/source.md"

---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
import Procedures from '@site/src/components/Procedures';

# Zilliz Claude Code プラグインのセットアップ

このガイドでは、Claude Code に Zilliz プラグインをインストールしてセットアップする方法を説明します。

## 事前準備\{#prerequisites}

- [Claude Code](https://code.claude.com/) がすでにインストールされていること。

## セットアップ手順\{#setup-procedure}

<Procedures>

1. Claude Code を実行します。

    ```bash
    > claude
    ```

1. プラグインのマーケットプレイスを開きます。

    ```bash
    /plugin
    ```

1. Zilliz プラグインを検索してインストールします。

    **Discover** タブに移動し、zilliz を検索します。zilliz プラグインを選択してインストールします。

    ![TqS3b4z7Ho9xcXxHJaIc7HTZn1e](https://zdoc-images.s3.us-west-2.amazonaws.com/tqs3b4z7ho9xcxxhjaic7htzn1e.png "TqS3b4z7Ho9xcXxHJaIc7HTZn1e")

</Procedures>

環境がマーケットプレイスの検出に対応していない場合でも、Zilliz プラグインのマーケットプレイスを手動で追加してプラグインをインストールできる場合があります。

<details>

<summary>Zilliz Cloud プラグインのマーケットプレイスを追加してインストールする</summary>

1. Claude Code を実行します。

    ```bash
    > claude
    ```

1. Zilliz プラグインのマーケットプレイスを追加します。

    ```bash
    /plugin marketplace add zilliztech/zilliz-plugin
    ```

1. プラグインをインストールします。

    ```bash
    /plugin install zilliz@zilliztech/zilliz-plugin
    ```

</details>

## 初期セットアップ\{#initial-setup}

インストール後、クイックスタートウィザードを実行します。

```bash
/zilliz:setup
```

ウィザードでは、次の手順を案内します。

<Procedures>

1. Zilliz CLI をインストールします。

    このプラグインを使用するには、Zilliz CLI が必要です。インストールされていない場合は、次のコマンドを実行します。

    <Tabs groupId="cli-install" defaultValue='linux' values={[{"label":"macOS / Linux","value":"linux"},{"label":"Windows","value":"windows"}]}>

    <TabItem value="linux">

    ```bash
    curl -fsSL https://zilliz.com/cli/install.sh | bash
    ```

    </TabItem>

    <TabItem value="windows">

    ```bash
    irm https://zilliz.com/cli/install.ps1 | iex
    ```

    </TabItem>

    </Tabs>

    インストールを確認します。

    ```bash
    zilliz --version
    ```

1. 認証します。

    Zilliz Cloud アカウントで認証します。

    ```bash
    zilliz auth login
    ```

    認証用のブラウザが開きます。ログイン後、認証情報はローカルに保存されます。

1. クラスターに接続します。

    デフォルトのクラスター接続を構成します。

    ```bash
    zilliz context set --cluster-id <your-cluster-id>
    ```

    または、プラグインのサポートを受けて、利用可能なクラスターから選択することもできます。

</Procedures>

## 確認\{#verification}

簡単なコマンドでプラグインをテストします。

```plaintext
You: "List my clusters"
```

プラグインに Zilliz Cloud クラスターが表示されるはずです。

## トラブルシューティング\{#troubleshooting}

- **プラグインに「CLI not found」と表示される**

    **解決策**：Zilliz CLI をインストールします。

    <Tabs groupId="cli-install" defaultValue='linux' values={[{"label":"macOS / Linux","value":"linux"},{"label":"Windows","value":"windows"}]}>

    <TabItem value="linux">

    ```bash
    curl -fsSL https://zilliz.com/cli/install.sh | bash
    ```

    </TabItem>

    <TabItem value="windows">

    ```bash
    irm https://zilliz.com/cli/install.ps1 | iex
    ```

    </TabItem>

    </Tabs>

- **認証に失敗する**

    **解決策**：

    1. インターネット接続を確認します。

    1. Zilliz Cloud アカウントが有効であることを確認します。

    1. ログアウトしてから再度ログインします。

    ```bash
    zilliz logout
    zilliz login
    ```

1. **「No クラスター configured」**

    **解決策**：デフォルトのクラスターを設定します。

    ```bash
    zilliz context set --cluster-id <cluster-id>
    ```

## 次のステップ\{#next-steps}

- [Capabilities Reference](./zilliz-plugin-capabilities)

- [Examples](./zilliz-plugin-examples)
