---
title: "Zilliz Codex Plugin | Cloud"
slug: /zilliz-codex-plugin
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Codex Plugin lets OpenAI Codex operate Zilliz Cloud through natural language. After installation, Codex can help you install and use Zilliz CLI, authenticate to Zilliz Cloud, set an active cluster context, and run common cloud and data operations such as managing clusters, collections, vectors, indexes, imports, backups, users, roles, and monitoring status. | Cloud"
type: origin
displayed_sidebar: default
token: cloud-zilliz-codex-plugin
sidebar_label: "Zilliz Codex Plugin を使用すると、OpenAI Codex が自然言語で Zilliz Cloud を操作できるようになります。インストール後、Codex は Zilliz CLI のインストールと利用、Zilliz Cloud への認証、アクティブなクラスターコンテキストの設定をサポートします。さらに、クラスター、コレクション、ベクトル、インデックス、インポート、バックアップ、ユーザー、ロール、ステータス監視などの管理を含む、一般的なクラウドおよびデータ操作を実行できます。 | Cloud"
sidebar_position: 2
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/zilliz-codex-plugin/source.md"

---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
import Procedures from '@site/src/components/Procedures';

# Zilliz Codex Plugin

Zilliz Codex Plugin を使用すると、OpenAI Codex が自然言語で Zilliz Cloud を操作できるようになります。インストール後、Codex は Zilliz CLI のインストールと利用、Zilliz Cloud への認証、アクティブなクラスターコンテキストの設定をサポートします。さらに、クラスター、コレクション、ベクトル、インデックス、インポート、バックアップ、ユーザー、ロール、ステータス監視などの管理を含む、一般的なクラウドおよびデータ操作を実行できます。

## 前提条件\{#prerequisites}

- OpenAI Codex がインストールされていること。

- Zilliz Cloud アカウントを保有していること。

- ローカルの Codex 環境に Codex プラグインをインストールできること。

## セットアップ手順\{#setup-procedure}

<Procedures>

1. マーケットプレイスを追加します。

    ```plaintext
    codex plugin marketplace add zilliztech/zilliz-plugin
    ```

1. Codex で `/plugins` を開き、マーケットプレイスから `zilliz` をインストールします。

</Procedures>

[codex-marketplace](https://www.npmjs.com/package/codex-marketplace) を使用して、以下のように直接インストールすることもできます。

```plaintext
npx codex-marketplace add zilliztech/zilliz-plugin --plugins
```

## 初期セットアップ\{#initial-setup}

インストール後、Codex で `quickstart` スキルを呼び出します。たとえば、Codex に次のように依頼します。

```plaintext
Set up the Zilliz CLI.
```

セットアップフローでは、以下の手順に沿って設定を進めます。

<Procedures>

1. Zilliz CLI のインストール

    このプラグインには Zilliz CLI が必要です。未インストールの場合は、以下のコマンドを実行してください。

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

1. 認証

    Zilliz Cloud アカウントを使用して認証を行います。

    ```bash
    zilliz login
    ```

    ブラウザが起動し、認証画面が表示されます。ログイン完了後、認証情報はローカルに保存されます。

1. クラスターへの接続

    デフォルトのクラスター接続を設定します。

    ```bash
    zilliz context set --cluster-id <your-cluster-id>
    ```

    または、プラグインを利用して、利用可能なクラスター一覧から選択することもできます。

</Procedures>

## 動作確認\{#verification}

簡単なリクエストを送信して、プラグインの動作を確認します。

```plaintext
List my clusters.
```

プラグインによって Zilliz Cloud のクラスター一覧が表示されるはずです。

Codex に現在の環境状況を確認させることもできます。

```plaintext
Show my Zilliz Cloud status.
```

## トラブルシューティング\{#troubleshooting}

- **プラグインが Codex に表示されない**

    対処法: マーケットプレイスが正常に追加されているか確認してください。

    ```plaintext
    codex plugin marketplace add zilliztech/zilliz-plugin
    ```

    その後、`/plugins` を開いて `zilliz` をインストールしてください。

- **「CLI not found」と表示される**

    対処法: Zilliz CLI をインストールしてください。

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

    対処法:

    1. インターネット接続を確認してください。

    1. Zilliz Cloud アカウントが有効であることを確認してください。

    1. ログアウトしてから再度ログインを試してください。

    ```plaintext
    zilliz logout
    zilliz login
    ```

- **クラスターが設定されていない**

    対処法: デフォルトのクラスターを設定してください。

    ```plaintext
    zilliz context set --cluster-id <cluster-id>
    ```

## 次のステップ\{#next-step}

Zilliz Codex Plugin、Zilliz Claude Code Plugin、Zilliz Gemini CLI Extension はいずれも、基盤となる実行レイヤーとして Zilliz CLI を使用しています。プロンプトの作成方法については、[Zilliz Claude Code Plugin の機能](./zilliz-plugin-capabilities) および [Zilliz Claude Code Plugin の例](./zilliz-plugin-examples) を参照してください。
