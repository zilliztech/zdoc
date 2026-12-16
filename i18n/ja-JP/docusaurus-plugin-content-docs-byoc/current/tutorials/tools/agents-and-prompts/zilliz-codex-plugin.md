---
title: "Zilliz Codex Plugin | BYOC"
slug: /zilliz-codex-plugin
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Codex Plugin を使用すると、OpenAI Codex が自然言語で Zilliz Cloud を操作できるようになります。インストール後、Codex は Zilliz CLI のインストールと使用、Zilliz Cloud への認証、アクティブなクラスターコンテキストの設定、および一般的なクラウド操作やデータ操作（クラスター、コレクション、ベクトル、インデックス、インポート、バックアップ、ユーザー、ロールの管理、ステータスの監視など）の実行を支援できます。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-zilliz-codex-plugin
sidebar_label: "Codex Plugin"
sidebar_position: 8
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/zilliz-codex-plugin/source.md"

---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
import Procedures from '@site/src/components/Procedures';

# Zilliz Codex Plugin

Zilliz Codex Plugin を使用すると、OpenAI Codex が自然言語で Zilliz Cloud を操作できるようになります。インストール後、Codex は Zilliz CLI のインストールと使用、Zilliz Cloud への認証、アクティブなクラスターコンテキストの設定、および一般的なクラウド操作やデータ操作（クラスター、コレクション、ベクトル、インデックス、インポート、バックアップ、ユーザー、ロールの管理、ステータスの監視など）の実行を支援できます。

## 事前準備\{#prerequisites}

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

以下のように、[codex-marketplace](https://www.npmjs.com/package/codex-marketplace) を使用して直接インストールすることもできます。

```plaintext
npx codex-marketplace add zilliztech/zilliz-plugin --plugins
```

## 初期セットアップ\{#initial-setup}

インストール後、Codex で `quickstart` スキルを呼び出します。たとえば、Codex に次のように依頼します。

```plaintext
Set up the Zilliz CLI.
```

セットアップフローでは、以下の手順を案内します。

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

1. 認証を行います。

    Zilliz Cloud アカウントで認証します。

    ```bash
    zilliz login
    ```

    認証用のブラウザーが開きます。ログイン後、認証情報はローカルに保存されます。

1. クラスターに接続します。

    デフォルトのクラスター接続を設定します。

    ```bash
    zilliz context set --cluster-id <your-cluster-id>
    ```

    または、プラグインの支援を受けて、利用可能なクラスターから選択することもできます。

</Procedures>

## 動作確認\{#verification}

簡単なリクエストでプラグインをテストします。

```plaintext
List my clusters.
```

プラグインに Zilliz Cloud のクラスターが表示されるはずです。

Codex に現在の環境を確認させることもできます。

```plaintext
Show my Zilliz Cloud status.
```

## トラブルシューティング\{#troubleshooting}

- **プラグインが Codex に表示されない**

    対処法：マーケットプレイスが正常に追加されたことを確認します。

    ```plaintext
    codex plugin marketplace add zilliztech/zilliz-plugin
    ```

    その後、`/plugins` を開いて `zilliz` をインストールします。

- **プラグインに「CLI not found」と表示される**

    対処法：Zilliz CLI をインストールします。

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

    対処法：

    1. インターネット接続を確認します。

    1. Zilliz Cloud アカウントが有効であることを確認します。

    1. ログアウトして、再度ログインします。

    ```plaintext
    zilliz logout
    zilliz login
    ```

- **クラスターが設定されていない**

    対処法：デフォルトのクラスターを設定します。

    ```plaintext
    zilliz context set --cluster-id <cluster-id>
    ```

## 次のステップ\{#next-step}

Zilliz Codex Plugin、Zilliz Claude Code Plugin、Zilliz Gemini CLI Extension はすべて、基盤となる実行レイヤーとして Zilliz CLI を使用しています。プロンプトの作成方法については、[Zilliz Claude Code Plugin の機能](./zilliz-plugin-capabilities) および [Zilliz Claude Code Plugin の例](./zilliz-plugin-examples) を参照してください。
