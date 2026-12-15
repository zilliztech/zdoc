---
title: "外部移行の基本 | Cloud"
slug: /external-migration-basics
sidebar_label: "外部移行の基本"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "外部移行は、ベクトルデータベースや検索システムを Zilliz Cloud に移行するプロセスを簡素化します。Pinecone や Qdrant などのベクトルデータベース、または Elasticsearch や OpenSearch などのベクトル機能を備えた検索エンジンから移行する場合でも、Zilliz Cloud はデータの整合性を確保し、移行の複雑さを最小限に抑える移行ツールを提供します。 | Cloud"
type: origin
token: WZe4w7lNji6RVHkR5alcrTw8nQ2
sidebar_position: 1
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';


import Supademo from '@site/src/components/Supademo';

import Procedures from '@site/src/components/Procedures';

# 外部移行の基本

外部移行は、ベクトルデータベースや検索システムを Zilliz Cloud に移行するプロセスを簡素化します。Pinecone や Qdrant などのベクトルデータベース、または Elasticsearch や OpenSearch などのベクトル機能を備えた検索エンジンから移行する場合でも、Zilliz Cloud はデータの整合性を確保し、移行の複雑さを最小限に抑える移行ツールを提供します。

## 対応データソース\{#supported-data-sources}

Zilliz Cloud は、主要なベクトルデータベースおよび検索プラットフォームからの移行をサポートしています。

| データソース | 種類 | 主な機能 |
| --- | --- | --- |
| [Pinecone](./migrate-from-pinecone) | ベクトルデータベース | 類似検索を備えた Serverless インデックス |
| [Qdrant](./migrate-from-qdrant) | ベクトルデータベース | オープンソースエンジン、クラウドおよびセルフホストに対応 |
| [Elasticsearch](./migrate-from-elasticsearch) | 検索エンジン | 全文検索を備えた密ベクトルのサポート |
| [PostgreSQL](./migrate-from-pgvector) | リレーショナルデータベース | ベクトル拡張（pgvector）のサポート |
| [Tencent Cloud VectorDB](./migrate-from-tencent-cloud) | マネージドサービス | マネージドベクトルデータベースサービス |
| [OpenSearch](./migrate-from-opensearch) | 検索プラットフォーム | ベクトル機能を備えた KNN プラグイン |
| [Chroma](./migrate-from-chroma) | ベクトルデータベース | Chroma Cloud とセルフホスト型デプロイメント |

## コア機能\{#core-capabilities}

移行ツールには、データ構造を Zilliz Cloud に最適に適合させるための豊富な設定オプションが用意されています。

<table>
   <tr>
     <th><p>機能カテゴリ</p></th>
     <th><p>機能</p></th>
     <th><p>説明</p></th>
   </tr>
   <tr>
     <td rowspan="4"><p><strong>スキーマ制御</strong></p></td>
     <td><p>フィールド名のカスタマイズ</p></td>
     <td><p>移行中にフィールド名を変更し、好みの命名スタイルに合わせることができます。</p></td>
   </tr>
   <tr>
     <td><p>動的フィールドから固定フィールドへの変換</p></td>
     <td><p>柔軟なメタデータを固定の構造化フィールドに変換し、パフォーマンスを向上させます。</p><p>メタデータにテキストが含まれている場合、それを固定フィールドに変換すると <code>VARCHAR</code> フィールドが作成されます。これにより、そのテキストで Full Text Search を有効にできます。詳細は、<a href="./full-text-search">Full Text Search</a> を参照してください。</p></td>
   </tr>
   <tr>
     <td><p>追加フィールド</p></td>
     <td><p>変化する要件に対応するため、ソースデータ以外の新しいフィールドを追加できます。</p></td>
   </tr>
   <tr>
     <td><p>データ型マッピング</p></td>
     <td><p>Zilliz Cloud はフィールド型を自動的に検出してマッピングし、手動で調整するオプションも提供します。</p></td>
   </tr>
   <tr>
     <td rowspan="3"><p><strong>コレクション設定</strong></p></td>
     <td><p>スマート命名</p></td>
     <td><p>デフォルトでは、Zilliz Cloud はターゲットコレクションにソーステーブル名を保持します。重複する名前が検出されると、ユーザーが名前を変更できるよう、システムはエラーアラートを表示します。ソーステーブル名にハイフン（<code>-</code>）が含まれる場合などの命名規則の競合では、データソースに応じて、Zilliz Cloud がハイフン（<code>-</code>）をアンダースコア（<code>_</code>）に自動変換するか、ユーザーに調整を促すエラーを発生させます。</p></td>
   </tr>
   <tr>
     <td><p>シャード設定</p></td>
     <td><p>データのクエリ方法に合わせてデータ分散を設定します。</p></td>
   </tr>
   <tr>
     <td><p>パーティション戦略</p></td>
     <td><p>自動パーティショニングまたはカスタムグルーピングを使用してデータを整理します。</p></td>
   </tr>
   <tr>
     <td rowspan="2"><p><strong>データ整合性</strong></p></td>
     <td><p>主キーの処理</p></td>
     <td><p>レコードの一意の識別子を作成、保持、または変更します。</p></td>
   </tr>
   <tr>
     <td><p>フィールド属性</p></td>
     <td><p>フィールドで null 値を許可するかどうかを設定し、デフォルト値を定義します。</p></td>
   </tr>
   <tr>
     <td></td>
     <td><p>検証チェック</p></td>
     <td><p>移行の詳細を表示する詳細な移行レポートにアクセスできます。</p></td>
   </tr>
   <tr>
     <td><p><strong>Full Text Search</strong></p></td>
     <td><p>移行中に <strong>VARCHAR</strong> フィールドに対して Full Text Search を有効にします。</p></td>
     <td><p><strong>Advanced settings</strong> → <strong>Function</strong> で設定し、移行中に <strong>VARCHAR</strong> フィールドに対して Full Text Search を有効にします。</p><p>ソースのメタデータにテキストが含まれている場合は、<strong>Convert to Fixed Field</strong> を使用して、テキストメタデータから <strong>VARCHAR</strong> を作成します。詳細は、<a href="./full-text-search">Full Text Search</a> を参照してください。</p></td>
   </tr>
</table>

**インデックス作成の制御**: 移行後にインデックスを自動的に作成するか、インデックス作成をスキップして後でインデックスを構築できます。最終確認ステップの **インデックス settings** で、この移行ジョブに対して設定します。

## 移行プロセス\{#migration-process}

移行は、データの整合性を確保し、プロセス全体を通じて可視性を提供するように設計された 3 フェーズのアプローチに従います。

![TlBawqVufhMN4BbNzdXcNQjpnVb](https://zdoc-images.s3.us-west-2.amazonaws.com/TlBawqVufhMN4BbNzdXcNQjpnVb.png)

### フェーズ 1: 接続と設定\{#phase-1-connect-and-configure}

1. **接続の確立**: ソースシステムにアクセスして接続をテストするための認証情報（API キー、接続文字列）を指定します。

1. **ソースデータの選択**: 移行する特定のインデックス、コレクション、またはテーブルを選択します。

1. **ターゲットの設定**: 移行先として Zilliz Cloud クラスターとデータベースを選択します。

### フェーズ 2: 確認と設定\{#phase-2-review-and-configure}

移行ジョブを送信する前に、スキーママッピングとシャード設定を確認し、インデックス作成の設定を選択します。

#### スキーママッピング\{#schema-mapping}

- **自動検出**: システムはベクトルフィールド、スカラーフィールド、およびメタデータを識別します。

- **フィールドのカスタマイズ**: 必要に応じてフィールド名と型を調整します。

- **型変換**: ソースとターゲット間のデータ型マッピングを確認して確定します。

- **詳細オプション**: 要件に応じて、シャード、パーティションキー、null 許容フィールドを設定します。

#### シャード設定\{#shard-setting}

最適なパフォーマンスを得るには、データ量に基づいてシャードを設定します。

- **小規模データセット**（≤100M 行）: 通常は単一シャードで十分です。

- **大規模データセット**（>1B 行）: 最適なシャード構成については、[サポートにお問い合わせください](https://zilliz.com/contact-sales)。

#### インデックス設定\{#index-settings}

最終確認ステップで、**インデックス settings** を使用して、この移行ジョブがターゲットコレクションのインデックスをどのように処理するかを選択します。

- **Create インデックス after migration** はデフォルトで有効です。オンにしたままにすると、既存の移行ルールに従ってインデックスが自動的に作成されます。

- オフにするとインデックス作成をスキップし、たとえば計画メンテナンス中に後でインデックスを構築できます。

<Admonition type="info" title="Note">

Create インデックス after migration をオフにすると、移行ジョブではベクトルインデックスもスカラーインデックスも作成されません。移行されたコレクションは Unloaded のままで、手動でインデックスを作成してコレクションをロードするまで、検索やクエリを実行できません。

</Admonition>

**Migrate** をクリックする前に、確認情報でインデックス設定を確認します。

### フェーズ 3: 移行と検証\{#phase-3-migrate-and-verify}

設定が完了したら、移行を実行して進行状況を追跡します。

- **リアルタイム監視**: Jobs ページで移行ステータスを追跡します。

- **進行状況インジケーター**: 移行済みの行数、エラー数、推定完了時間を表示します。

- **エラー処理**: 問題が発生した場合は、詳細なコードログを確認します。

- **検証**: 自動行数検証によりデータの完全性を確保します。

## 移行後\{#post-migration}

移行が正常に完了したら、検索またはクエリを実行する前に、以下の手順に従ってください。インデックス作成をスキップした場合、ジョブの詳細に **インデックス skipped** と表示されます。

1. **インデックスを確認します。** **Create indexes after migration** をオンのままにした場合は、自動インデックス作成が成功したことを確認してください。オフにした場合は、すべてのベクトルフィールドにインデックスを手動で作成します。ワークロードに応じて必要なスカラーインデックスを作成します。インデックスの設定については、[AUTOINDEX Explained](/docs/autoindex-explained) を参照してください。

1. **コレクションをロードします。** インデックス作成が完了したら、コレクションを手動でロードし、ロードが完了するまで待ちます。この手順は、インデックスが自動で作成された場合でも手動で作成された場合でも必要です。詳細は、[Load & Release](./load-release-collections) を参照してください。

1. **移行したデータを検証します。** コレクションとエンティティの件数をソースと比較し、アプリケーションのトラフィックをターゲットに転送する前に、サンプルの検索またはクエリを実行します。

## 制限事項\{#limitations}

移行を開始する前に、サポートされているすべてのデータソースに共通して適用される以下の一般的な制限事項を確認してください。

| 考慮事項 | 影響 | 対処方法 |
| --- | --- | --- |
| ソースデータが空 | 空のインデックス/tables は選択できません。 | 移行前にソースにデータが含まれていることを確認してください。 |
| ベクトルフィールドの要件 | コレクションにはベクトルデータが含まれている必要があります。 | 移行前にソースにベクトルフィールドがあることを確認してください。 |
| 未対応のデータ型 | 一部の特殊なデータ型は転送されない場合があります。 | データ型マッピングについては、プラットフォーム固有のガイドを確認してください。 |

## はじめに\{#getting-started}

Zilliz Cloud へのデータ移行を開始する準備はできていますか？

### 移行ポータルへのアクセス\{#access-migration-portal}

<Procedures>

1. [Zilliz Cloud コンソール](https://cloud.zilliz.com/login) にログインします。

1. **Migrations** に移動し、ソースプラットフォームを選択します。

1. ガイド付きワークフローに従って移行を完了します。

</Procedures>

<Supademo id="cmvrvm4tz0qmaqmpsb3co5opk" title=""  />

### テキストデータ向けに Full Text Search を設定\{#configure-full-text-search-for-text-data}

ソースにテキストが含まれている場合は、移行中に Full Text Search を設定してテキスト取得を改善できます。詳細は、[Full Text Search](./full-text-search) を参照してください。

<Supademo id="cmhmruu9p0cp7dqxahn1vdnbb" title="Zilliz Cloud - Configure Full Text Search" />

<Procedures>

1. コレクションスキーマに `VARCHAR` フィールドと `SPARSE_FLOAT_VECTOR` フィールドを追加します。

1. **Advanced Settings** までスクロールし、**+ Full Text Search** をクリックします。

1. Full Text Search の設定を行います。

    - `VARCHAR` フィールドを入力フィールドとして選択します。

    - アナライザーを選択します。

    - 関数のタイプを選択します。

    - `SPARSE_FLOAT_VECTOR` フィールドを出力フィールドとして選択します。

</Procedures>

## プラットフォーム別の移行ガイド\{#platform-specific-migration-guides}

ソース固有の前提条件、データ型マッピング、処理ルールについては、以下のガイドを参照してください。

- [Pinecone から Zilliz Cloud へ移行](./migrate-from-pinecone)

- [Qdrant から Zilliz Cloud へ移行](./migrate-from-qdrant)

- [Elasticsearch から Zilliz Cloud へ移行](./migrate-from-elasticsearch)

- [PostgreSQL から Zilliz Cloud へ移行](./migrate-from-pgvector)

- [Tencent Cloud から Zilliz Cloud へ移行](./migrate-from-tencent-cloud)

- [OpenSearch から Zilliz Cloud へ移行](./migrate-from-opensearch)

- [Chroma から Zilliz Cloud へ移行](./migrate-from-chroma)
