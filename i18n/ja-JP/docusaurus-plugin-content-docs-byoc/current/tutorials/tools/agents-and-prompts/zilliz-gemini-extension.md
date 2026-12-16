---
title: "Zilliz Gemini CLI 拡張機能 | BYOC"
slug: /zilliz-gemini-extension
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Gemini CLI 向け Zilliz Cloud 拡張機能は、Zilliz Cloud の操作を IDE 内で直接行えるようにする自然言語インターフェースです。CLI コマンドを覚えたり Web コンソールに切り替えたりする代わりに、実行したいことを平易な言葉で伝えるだけで、プラグインが処理します。 | BYOC"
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

Gemini CLI 向け Zilliz Cloud 拡張機能は、Zilliz Cloud の操作を IDE 内で直接行えるようにする自然言語インターフェースです。CLI コマンドを覚えたり Web コンソールに切り替えたりする代わりに、実行したいことを平易な言葉で伝えるだけで、プラグインが処理します。

## 機能\{#what-it-does}

- 自然言語のリクエストを `zilliz-cli` コマンドに変換します

- Zilliz Cloud のすべての主要な操作（クラスター、データベース、コレクション、パーティション、インデックス、ベクトル、インポート、バックアップ、users/roles, モニタリング、プロジェクト、請求）に対応します

- 呼び出し時に `--help` の出力を動的に組み込むため、アシスタントは常に最新のフラグ情報を利用できます

- 破壊的な操作を実行する前に、ユーザーへ明示的な確認を求めます

## 事前準備\{#prerequisites}

- Gemini CLI がインストールされていること。

## セットアップ手順\{#setup-procedure}

```bash
gemini extensions install https://github.com/zilliztech/gemini-cli-extension
```

または、[このリポジトリ](https://github.com/zilliztech/gemini-cli-extension.git) を先にローカルへクローンし、次のコマンドを実行することもできます。

```bash
gemini extensions link /path/to/gemini-cli-extension
```

## 初期セットアップ\{#initial-setup}

インストール後、クイックスタートウィザードを実行します。

```bash
/zilliz:setup
```

ウィザードでは、以下の手順を案内します。

<Procedures>

1. Zilliz CLI をインストールします。

    このプラグインには Zilliz CLI が必要です。インストールされていない場合は、次のコマンドを実行します。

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

    認証用のブラウザーが開きます。ログイン後、認証情報はローカルに保存されます。

1. クラスターに接続します。

    デフォルトのクラスター接続を構成します。

    ```bash
    zilliz context set --cluster-id <your-cluster-id>
    ```

    または、利用可能なクラスターから選択するようプラグインに任せることもできます。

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

    1. Zilliz Cloud アカウントがアクティブであることを確認します。

    1. ログアウトしてから再度ログインします。

    ```bash
    zilliz logout
    zilliz login
    ```

1. **「No クラスター configured」**

    **解決策**: デフォルトのクラスターを設定します。

    ```bash
    zilliz context set --cluster-id <cluster-id>
    ```

## 次のステップ\{#next-step}

Zilliz Claude Code Plugin と Zilliz Gemini CLI 拡張機能は、どちらも内部的に Zilliz CLI を共有しています。プロンプトの記述方法については、[Zilliz Claude Code Plugin の機能](./zilliz-plugin-capabilities) と [Zilliz Claude Code Plugin の例](./zilliz-plugin-examples) を参照してください。
