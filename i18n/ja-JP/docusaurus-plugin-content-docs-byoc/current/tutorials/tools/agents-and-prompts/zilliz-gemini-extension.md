---
title: "Zilliz Gemini CLI 拡張機能 | BYOC"
slug: /zilliz-gemini-extension
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Gemini CLI 用の Zilliz Cloud 拡張機能は、Zilliz Cloud の操作を IDE に直接持ち込む自然言語インターフェースです。CLI コマンドを覚えたり Web コンソールに切り替えたりする代わりに、実行したい内容を平易な言葉で説明すると、プラグインが処理します。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-zilliz-gemini-extension
sidebar_label: "Gemini CLI 拡張機能"
sidebar_position: 13
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/zilliz-gemini-extension/source.md"

---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
import Procedures from '@site/src/components/Procedures';

# Zilliz Gemini CLI 拡張機能

Gemini CLI 用の Zilliz Cloud 拡張機能は、Zilliz Cloud の操作を IDE に直接持ち込む自然言語インターフェースです。CLI コマンドを覚えたり Web コンソールに切り替えたりする代わりに、実行したい内容を平易な言葉で説明すると、プラグインが処理します。

## できること\{#what-it-does}

- 自然言語のリクエストを `zilliz-cli` コマンドに変換します

- Zilliz Cloud の主要な操作をすべてカバーします: クラスター、データベース、コレクション、パーティション、インデックス、ベクトル、インポート、バックアップ、users/roles, モニタリング、プロジェクト、請求

- 呼び出し時に `--help` のライブ出力を埋め込むため、アシスタントは常に最新のフラグ情報を利用できます

- 破壊的な操作の前には、ユーザーによる明示的な確認を必須とします

## 事前準備\{#prerequisites}

- Gemini CLI がインストールされていること。

## セットアップ手順\{#setup-procedure}

```bash
gemini extensions install https://github.com/zilliztech/gemini-cli-extension
```

または、先に[このリポジトリ](https://github.com/zilliztech/gemini-cli-extension.git) をローカルにクローンしてから、次のコマンドを実行します。

```bash
gemini extensions link /path/to/gemini-cli-extension
```

## 初期設定\{#initial-setup}

インストール後、クイックスタートウィザードを実行します。

```bash
/zilliz:setup
```

ウィザードでは、次の手順を案内します。

<Procedures>

1. Zilliz CLI をインストールします。

    プラグインを使用するには Zilliz CLI が必要です。インストールされていない場合は、次のコマンドを実行します。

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

    ブラウザーが開き、認証が行われます。ログイン後、認証情報はローカルに保存されます。

1. クラスターに接続します。

    既定のクラスター接続を構成します。

    ```bash
    zilliz context set --cluster-id <your-cluster-id>
    ```

    または、プラグインの支援を受けて、利用可能なクラスターから選択することもできます。

</Procedures>

## 検証\{#verification}

簡単なコマンドでプラグインをテストします。

```plaintext
You: "List my clusters"
```

プラグインに Zilliz Cloud のクラスターが表示されるはずです。

## トラブルシューティング\{#troubleshooting}

- **プラグインに「CLI not found」と表示される**

    **解決策**: Zilliz CLI をインストールします。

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

    **解決策**:

    1. インターネット接続を確認します。

    1. Zilliz Cloud アカウントが有効であることを確認します。

    1. ログアウトしてから再度ログインします。

    ```bash
    zilliz logout
    zilliz login
    ```

1. **「No クラスター configured」**

    **解決策**: 既定のクラスターを設定します。

    ```bash
    zilliz context set --cluster-id <cluster-id>
    ```

## 次のステップ\{#next-step}

Zilliz Claude Code Plugin と Zilliz Gemini CLI Extension は、どちらも内部で Zilliz CLI を共有しています。プロンプトの作成方法については、[Zilliz Claude Code Plugin Capabilities](./zilliz-plugin-capabilities) および [Zilliz Claude Code Plugin Examples](./zilliz-plugin-examples) を参照してください。
