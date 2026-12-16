---
title: "Zilliz Antigravity プラグイン | BYOC"
slug: /google-antigravity-plugin
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Google Antigravity 向けの公式 Zilliz Cloud プラグイン（zilliz）は、Antigravity App、Antigravity IDE 拡張機能、agy CLI 全体で、Zilliz Cloud と Milvus ベクトルデータベースのライフサイクル全体の管理を直接実現します。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-google-antigravity-plugin
sidebar_label: "Google Antigravity プラグイン"
sidebar_position: 5
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/google-antigravity-plugin/source.md"
channel: next
sidebar_custom_props:
  channel: next

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# Zilliz Antigravity プラグイン

**Google Antigravity** 向けの公式 **Zilliz Cloud** プラグイン（**zilliz**）は、Antigravity App、Antigravity IDE 拡張機能、および **agy** CLI 全体で、Zilliz Cloud と Milvus ベクトルデータベースのライフサイクル全体の管理を直接実現します。

## 概要\{#overview}

クラウドコンソール、オブジェクトストレージのスクリプト、評価用ノートブック、監視ダッシュボードを切り替える代わりに、目的を自然言語で説明するだけで、Antigravity がすべてをエンドツーエンドでオーケストレーションします。

**24 個のプログレッシブ・ディスクロージャー対応 Agent Skills** とスタンドアロンの **zilliz-cli** バイナリを基盤として、Antigravity は現在のタスクに必要なスキルだけを読み込みます。これにより、検証済みのコントロールプレーンおよびデータプレーン操作を実行しながら、コンテキストウィンドウを無駄にせずに済みます。

次の表に、このプラグインでできることを詳しく示します。

| **ライフサイクル領域** | **含まれるスキル** | **自然言語タスクの例** |
| --- | --- | --- |
| **オンボーディングとセットアップ** | quickstart, setup, status | zilliz-cli をインストールして検証し、ブラウザーでの OAuth ログインを案内し、アクティブなクラスターコンテキストをバインドし、ワークスペース全体の状態を確認します。 |
| **クラウドコンピューティングとプロジェクト** | クラスター、オンデマンドクラスター、project-region, billing | Free、Serverless、Dedicated、または Vector Lake のクラスターをプロビジョニングし（例: **gcp-us-west1**）、CU とレプリカのスケール（CUs/replicas,）、クラスターの一時停止と再開（suspend/resume）、使用量や請求書の確認を行います。 |
| **スキーマ、インデックス、ハイブリッド検索** | データベース、コレクション、パーティション、インデックス、ベクトル、外部コレクション | AUTOINDEX とネイティブ BM25 関数を使用してマルチベクトルスキーマを設計し、データを insert/upsert し、密ベクトル検索と RRF/weighted ハイブリッド検索をベンチマークします。 |
| **ボリュームと一括取り込み** | ボリューム、storage-integration, import, job | マネージドボリュームを作成し、マルチシャードの Parquet データセットを並行してアップロードし、GCS/S3/Azure バケットに接続し、非同期インポートジョブを監視します。 |
| **Day-2 運用、診断、バックアップ** | monitoring, diagnose, backup | コレクションのロード状態を監査し、**SEARCH_LATENCY_P99** メトリクスを確認し、低速なクエリをトラブルシューティングし、変更前のクラスターバックアップを作成します。 |
| **セキュリティ、ネットワーキング、アーキテクチャ** | acl, user-role, privatelink, ask-zilliz | クラウドレベルの RBAC と Milvus データベースのロールを構成し、PrivateLink エンドポイントを管理し、CU をサイジングし、慣用的な **pymilvus** RAG および Agent Memory コードを生成します。 |

## 事前準備\{#prerequisites}

- **Google Antigravity** がインストールされていること（Antigravity App 2.0 以降、IDE 拡張機能、または **agy** CLI）。

- **Zilliz Cloud アカウント**があること。

    <Admonition type="info" title="Notes">

    - [無料の Zilliz Cloud アカウントにサインアップするには、こちらをクリックしてください。](https://cloud.zilliz.com)

        クレジットカードは不要で、無料枠のクラスターをすぐに利用できます。

    - Zilliz CLI のログインを実行する前に、ブラウザーで [https://cloud.zilliz.com](https://cloud.zilliz.com) に一度サインインして、Zilliz Cloud がデフォルトの組織を初期化できるようにしてください。

    </Admonition>

- **ローカル Python ランタイムは不要**: プラグインには、macOS、Linux、Windows 用の監査済みインストーラースクリプトが同梱されており、必須の SHA-256 チェックサム検証を伴ってスタンドアロンの **zilliz-cli** バイナリをインストールします。

## 最初の数ステップ\{#first-few-steps}

このセクションでは、Google Antigravity 用の Zilliz Cloud プラグインをインストールし、自動 CLI セットアップを開始して、OAuth 2.0 ログインを完了する方法を説明します。

<Procedures>

1. Google Antigravity 用の Zilliz Cloud プラグインをインストールします。

    プラグインは、Antigravity Marketplace の UI、インタラクティブ TUI、またはターミナルからインストールできます。

    - **オプション A — Antigravity App（推奨）**

        <Procedures>

        1. 左側のサイドバーを開きます。

        1. **Customizations** をクリックします。

        1. **Marketplace** タブを選択します。

        1. **Zilliz Cloud** を検索します。

        1. **Add** をクリックします。

        </Procedures>

    - **オプション B — Antigravity CLI のインタラクティブプロンプト**

         アクティブなセッションで **/plugin** を実行し、**Discover** に切り替え、**zilliz** をハイライトして **Ctrl + S** を押します（または、以下のインラインコマンドを実行します）。

    - **オプション C — シェル CLI（agy）**

        公式 Marketplace または GitHub リポジトリから直接インストールします。

        ```bash
        # Install from the official Antigravity Marketplace
        agy plugin install zilliz

        # Or install directly from the official GitHub repository subdirectory
        agy plugin install https://github.com/zilliztech/zilliz-plugin/tree/main/plugins/zilliz

        # Verify installation
        agy plugin list
        ```

1. 自動 CLI セットアップを開始し、OAuth 2.0 ログインを完了します。

    <Procedures>

    1. Antigravity App で **Customizations > Installed > Zilliz Cloud** を開き、最初のスタータープロンプトチップをクリックします:
*「zilliz-cli をセットアップし、認証ステータスを確認して、Zilliz Cloud クラスターを選択する」*

    1. **zilliz** がまだ PATH にない場合、Antigravity は同梱のローカルインストーラースクリプト（macOS/Linux では **skills/setup/scripts/install-cli.sh**、Windows では **install-cli.ps1**）を自動的に実行し、アーカイブを公式 GitHub Release の **sha256sums.txt** と照合して、**zilliz** を **~/.local/bin/zilliz**. にインストールします。

    1. **ご自身のターミナルで OAuth ログインを完了します**（仕様により、**zilliz login** は非対話型エージェントの標準入力をブロックするため、認証情報がチャットログに入ることはありません）:

        ```bash
        # Run in your own terminal window
        zilliz login
        # Select "Login with browser (recommended)" and approve the Auth0 Device Code prompt
        ```

        OAuth セッションの認証情報は、厳格な **0600** のファイル権限で **~/.zilliz/credentials** にローカル保存されます。Antigravity に戻り、*「完了しました。ログインを確認して、クラスターを一覧表示してください」* と伝えると、Antigravity は **zilliz whoami** で確認し、アクティブなクラスターコンテキストをバインドします。

    </Procedures>

</Procedures>

## Antigravity でのエンドツーエンドワークフロー\{#end-to-end-workflows-in-antigravity}

このセクションでは、自然言語を使用してクラスターをプロビジョニングし、データを取り込み、検索を実行し、再現率を調整し、低速なクエリや高レイテンシーを診断するためのいくつかのワークフローを説明します。

### ワークフロー 1: Day-0 GCP プロビジョニングと Parquet の一括取り込み\{#workflow-1-day-0-gcp-provisioning-and-bulk-parquet-ingestion}

**プロンプト**

```plaintext
Create a Serverless cluster in gcp-us-west1, create a managed Volume, upload my local ./gcp_kb/*.parquet shards, and bulk-import them into a hybrid collection named gcp_engineering_kb with 768-dim COSINE dense vectors and native BM25 sparse vectors.
```

**効果**

上記のプロンプトでは、Antigravity が **クラスター**、**volume**、**コレクション**、**import**、**job** スキルを連携させてクラスターをプロビジョニングし、Parquet シャードを並行してアップロードし、非同期インポートジョブの完了まで監視し、コレクションの正確なエンティティ数を **zilliz collection get-stats** で検証します。

### ワークフロー 2: Antigravity Artifacts を使用した対話型ハイブリッド検索の再現率調整\{#workflow-2-interactive-hybrid-search-recall-tuning-with-antigravity-artifacts}

**プロンプト**

```plaintext
Benchmark dense-only COSINE search vs. unfiltered RRF hybrid search on gcp_engineering_kb for "How to handle Vertex AI Gemini batch prediction throttling and ERR_DSQ_429?", render an Interactive Artifact comparing Top-5 rankings, and generate production pymilvus code.
```

**効果**

上記のプロンプトでは、Antigravity が `--output json` を使用して両方のクエリを実行し、並べて比較する Artifact を表示します。Artifact に直接インラインコメントを残すことができます。たとえば、*「ハイブリッドの重みを [0.7, 0.3] に変更し、year >= 2025 でフィルタリングして非推奨の SDK ドキュメントを除外する」* と入力すると、Antigravity は `zilliz vector hybrid-search` コマンドを自動的に再実行し、対象のランブックをランク 1 に引き上げ、本番投入可能な **pymilvus** スニペットを更新します。

### ワークフロー 3: Day-2 の P99 レイテンシートリアージと変更前の安全スナップショット\{#workflow-3-day-2-p99-latency-triage-and-pre-change-safety-snapshot}

**プロンプト**

```plaintext
Diagnose slow queries or high latency on my active Zilliz Cloud cluster, check SEARCH_LATENCY_P99, and create a safety backup snapshot before we modify indexes.
```

**効果**

上記のプロンプトでは、Antigravity がクラスターのステータス、コレクションのロード状態、インデックスのカバレッジ、P99 レイテンシーのメトリクスにわたって読み取り専用のヘルスチェックを実行し、実行可能な診断結果を提示します。そして、確認に基づいて、`zilliz backup create` および `zilliz backup describe` コマンドを介してクラスターバックアップを作成および検証します。

## トラブルシューティング\{#troubleshooting}

- **初回ログイン時の OAuth コールバックエラー（HTTP 400 / code 20014）。**

    メールアドレスで Zilliz Cloud 組織がまだ初期化されていません。ブラウザーで [https://cloud.zilliz.com](https://cloud.zilliz.com) に一度サインインして無料アカウントの初期化を完了してから、**zilliz login** を再実行してください。

- **コマンドが見つかりません: zilliz**

    **~/.local/bin** がシェル PATH に含まれていることを確認するか（**export PATH="&#36;HOME/.local/bin:&#36;PATH"**）、Antigravity に **setup** スキルのチェックを実行するよう依頼してください。

- **zilliz-cli のアップグレード**

    ターミナルでいつでも **zilliz upgrade** を実行すると、チェックサム検証済みの最新バイナリリリースを取得できます。
