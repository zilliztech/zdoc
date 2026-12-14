---
title: "CLI とエージェント統合のクイックスタート | Cloud"
slug: /cli-and-agent-integration-guide
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "ローカルワークフローに合った Zilliz CLI とエージェント統合をインストールします。Zilliz は、Claude Code および OpenAI Codex 向けの Zilliz Plugin、スキル対応エージェント向けの Zilliz Skill、ターミナルまたは自動化ワークフローで直接使用する Zilliz CLI を通じて、エージェント統合をサポートしています。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-cli-and-agent-integration-guide
sidebar_label: "CLI とエージェント統合のクイックスタート"
sidebar_position: 1
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/cli-and-agent-integration-guide/source.md"

---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
import Procedures from '@site/src/components/Procedures';

# CLI とエージェント統合のクイックスタート

ローカルワークフローに合った Zilliz CLI とエージェント統合をインストールします。Zilliz は、Claude Code および OpenAI Codex 向けの Zilliz Plugin、スキル対応エージェント向けの Zilliz Skill、ターミナルまたは自動化ワークフローで直接使用する Zilliz CLI を通じて、エージェント統合をサポートしています。

セットアップ後は、エージェントに Zilliz Cloud の直接操作を依頼するか、スクリプトやターミナルで CLI を使用できます。

## インストール\{#installation}

開始する前に、以下を満たしていることを確認してください。

- [Zilliz Cloud アカウント](https://cloud.zilliz.com/login) があること。

- [Zilliz Claude Code Plugin](./zilliz-plugin) を使用する場合は、Claude Code があること。

- [Codex Plugin](./zilliz-codex-plugin) を使用する場合は、Codex があること。

- [Zilliz Skill](https://github.com/zilliztech/zilliz-skill) をインストールする場合は、Node.js があること。

### OpenAI Codex 用 Zilliz Plugin をインストールする\{#install-zilliz-plugin-for-openai-codex}

OpenAI Codex から Zilliz Cloud を直接操作する場合は、[Zilliz](https://github.com/zilliztech/zilliz-plugin)[ Plugin](https://github.com/zilliztech/zilliz-plugin) を使用します。

<Procedures>

1. マーケットプレイスを追加します。

    ```plaintext
    codex plugin marketplace add zilliztech/zilliz-plugin
    ```

1. Codex で `/plugins` を開き、マーケットプレイスから `zilliz` をインストールします。

</Procedures>

[codex-marketplace](https://www.npmjs.com/package/codex-marketplace) を使用して、次のように直接インストールすることもできます。

```plaintext
npx codex-marketplace add zilliztech/zilliz-plugin --plugins
```

### Claude Code 用 Zilliz Plugin をインストールする\{#install-zilliz-plugin-for-claude-code}

Claude Code から Zilliz Cloud を直接操作する場合は、[Zilliz Claude Code Plugin](./zilliz-plugin) を使用します。

<Procedures>

1. Claude Code を実行します。

    ```bash
    > claude
    ```

1. プラグインマーケットプレイスを開きます。

    ```bash
    /plugin
    ```

1. Zilliz Plugin を見つけてインストールします。

    **Discover** タブに移動し、zilliz を検索します。zilliz プラグインを選択してインストールします。

    ![TqS3b4z7Ho9xcXxHJaIc7HTZn1e](https://zdoc-images.s3.us-west-2.amazonaws.com/tqs3b4z7ho9xcxxhjaic7htzn1e.png "TqS3b4z7Ho9xcXxHJaIc7HTZn1e")

1. クイックスタートウィザードを実行します。ウィザードでは、CLI のインストール、認証、クラスター接続、最初の操作まで順を追って案内します。

    ```plaintext
    /zilliz:quickstart
    ```

</Procedures>

### 一般的なエージェントフレームワーク用 Zilliz Skill をインストールする\{#install-zilliz-skill-for-common-agent-frameworks}

Codex、Gemini CLI、Cursor などのコーディングエージェント、またはスキル対応の別のエージェントがエージェントスキルをサポートしている場合は、次のように [Zilliz Skill](https://github.com/zilliztech/zilliz-skill) をインストールします。

```bash
npx skills add zilliztech/zilliz-skill
```

このコマンドを実行すると、対象のエージェントフレームワークとインストール範囲を選択するよう求められます。

### Zilliz CLI をインストールする\{#install-zilliz-cli}

[Zilliz CLI](/reference/cli/cli/overview) は、Plugin および Skill で使用される基本のコマンドラインツールです。

<Procedures>

1. Zilliz CLI をインストールします。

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
    zilliz login
    ```

    認証用のブラウザーが開きます。ログイン後、認証情報はローカルに保存されます。

</Procedures>

## CLI、Plugin、Skill の使い分け\{#when-to-use-cli-plugin-or-skill}

次のような作業を行う場合は、これらのツールを使用します。

- ローカル環境から手動で開発およびテストします。

- 反復可能なワークフロー向けの自動運用スクリプトを作成します。

- エージェントが Serving クラスター または Lake-Search サービスを自動的に呼び出せるようにします。

### ツールの比較\{#tool-comparison}

Claude Code Plugin、Zilliz Skill、および Zilliz CLI は、同じ主要な機能をカバーするはずです。機能の範囲ではなく、ワークフローに基づいて選択してください。

|  | **OpenAI Codex plugin** | **Claude Code Plugin** | **Zilliz Skill** | **Zilliz CLI** |
| --- | --- | --- | --- | --- |
| **最適な用途** | Codex の自然言語ワークフロー | Claude Code の自然言語ワークフロー | スキル対応コーディングエージェント | ターミナルでの使用、スクリプト、CI |
| **セットアップ** | `quickstart` スキルによるガイド付きセットアップ | `/zilliz:quickstart` | `npx skills add zilliztech/zilliz-skill` | インストールスクリプト + `zilliz login` |
| **自然言語** | はい | はい | はい | いいえ |
| **自動化** | エージェント支援 | エージェント支援 | エージェント支援 | スクリプト優先 |
| **構造化出力** | エージェントが読み取れる応答 | エージェントが読み取れる応答 | エージェントが読み取れる応答 | スクリプト向けの `--output json` |

### サポートされる機能\{#supported-capabilities}

次の表は、CLI、Plugin、および Skill の機能を説明しています。

| 領域 | 実行できる操作 |
| --- | --- |
| クラスター | 作成、削除、一時停止、再開、変更 |
| コレクション | カスタムスキーマを使用した作成、ロード、リリース、名前変更、削除 |
| ベクトル | 検索、クエリ、挿入、upsert、削除、ハイブリッド検索 |
| インデックス | 作成（AUTOINDEX）、一覧表示、詳細表示、削除 |
| データベース | 作成、一覧表示、詳細表示、削除 |
| ユーザーとロール | RBAC の設定、権限の管理 |
| バックアップ | 作成、復元、エクスポート、ポリシー管理 |
| インポート | S3/GCS/Azure Blob Storage からの一括データインポート |
| パーティション | 作成、ロード、リリース、管理 |
| モニタリング | クラスターのステータス、コレクションの統計、ロード状態 |
| プロジェクト | プロジェクトとリージョンの管理 |
| 請求 | 使用量の照会、請求書 |

## エージェントに依頼できること\{#what-you-can-ask-your-agent-to-do}

インストール後、タスクを直接記述します。エージェントは、リクエストを対応する Zilliz CLI コマンドに変換する必要があります。次の例は、自然言語のリクエストが、エージェントが実行すると想定される CLI コマンドにどのように対応するかを示しています。

- **クラスターを一覧表示し、現在アクティブなものを示してください。**

    想定される CLI コマンド:

    ```bash
    zilliz cluster list
    zilliz context current
    ```

- **768 次元のベクトルフィールドを持つ、商品埋め込み用のコレクションを作成してください。**

    想定される CLI コマンド:

    ```bash
    zilliz collection create --name product_embeddings --dimension 768
    ```

- **S3 からコレクションにデータをインポートし、インポートジョブのステータスを確認してください。**

    想定される CLI コマンド:

    ```bash
    zilliz import start --cluster-id <cluster-id> --collection product_embeddings --body '{"files": [["s3://bucket/path/data.json"]]}'
    ```

- **本番クラスターのバックアップを作成してください。**

    想定される CLI コマンド:

    ```bash
    zilliz backup create --cluster-id <cluster-id>
    ```

- **メタデータフィルターを使用してコレクションを検索し、上位 10 件の結果を返してください。**

    想定される CLI コマンド:

    ```bash
    zilliz vector search --collection product_embeddings --data '[[0.1, 0.2, 0.3]]' --filter 'age > 20' --limit 10 --output-fields '["name", "age"]'
    ```

- **analytics コレクションへの読み取り専用アクセス権を持つロールを作成してください。**

    想定される CLI コマンド:

    ```bash
    zilliz role create --role analytics_readonly
    zilliz role grant-privilege --role analytics_readonly --object-type Collection --object-name analytics --privilege Search
    zilliz role grant-privilege --role analytics_readonly --object-type Collection --object-name analytics --privilege Query
    ```
