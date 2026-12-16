---
title: "外部移行の基本 | Cloud"
slug: /external-migration-basics
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "外部移行は、ベクトルデータベースと検索システムを Zilliz Cloud に移行するプロセスを簡素化します。Pinecone や Qdrant などのベクトルデータベース、または Elasticsearch や OpenSearch などのベクトル機能を備えた検索エンジンから移行する場合でも、Zilliz Cloud はデータ整合性を確保しながら移行の複雑さを最小限に抑える移行ツールを提供します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-external-migration-basics
sidebar_label: "外部移行の基本"
sidebar_position: 32
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/external-migration-basics/source.md"

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# 外部移行の基本

外部移行は、ベクトルデータベースと検索システムを Zilliz Cloud に移行するプロセスを簡素化します。Pinecone や Qdrant などのベクトルデータベース、または Elasticsearch や OpenSearch などのベクトル機能を備えた検索エンジンから移行する場合でも、Zilliz Cloud はデータ整合性を確保しながら移行の複雑さを最小限に抑える移行ツールを提供します。

## サポートされているデータソース\{#supported-data-sources}

Zilliz Cloud は、主要なベクトルデータベースおよび検索プラットフォームからの移行をサポートしています：

| データソース | 種類 | 主な機能 |
| --- | --- | --- |
| [Pinecone](./migrate-from-pinecone) | ベクトルデータベース | 類似検索を備えた Serverless インデックス |
| [Qdrant](./migrate-from-qdrant) | ベクトルデータベース | オープンソースエンジン、クラウドおよびセルフホスト |
| [Elasticsearch](./migrate-from-elasticsearch) | 検索エンジン | 全文検索を備えた高密度ベクトルのサポート |
| [PostgreSQL](./migrate-from-pgvector) | リレーショナルデータベース | ベクトル拡張（pgvector）のサポート |
| [Tencent Cloud VectorDB](./migrate-from-tencent-cloud) | マネージドサービス | マネージドベクトルデータベースサービス |
| [OpenSearch](./migrate-from-opensearch) | 検索プラットフォーム | ベクトル機能を備えた KNN プラグイン |
| [Chroma](./migrate-from-chroma) | ベクトルデータベース | Chroma Cloud およびセルフホスト型デプロイ |

## 主な機能\{#core-capabilities}

当社の移行ツールは、データ構造が Zilliz Cloud に完全に適合するよう、豊富な構成オプションを提供します：

<table>
   <tr>
     <th><p>機能カテゴリ</p></th>
     <th><p>機能</p></th>
     <th><p>説明</p></th>
   </tr>
   <tr>
     <td rowspan="4"><p><strong>スキーマ制御</strong></p></td>
     <td><p>フィールド名のカスタマイズ</p></td>
     <td><p>移行中にフィールド名を変更し、好みの命名スタイルに合わせます</p></td>
   </tr>
   <tr>
     <td><p>動的フィールドから固定フィールドへの変換</p></td>
     <td><p>柔軟なメタデータを固定の構造化フィールドに変換し、パフォーマンスを向上させます。</p><p>メタデータにテキストが含まれている場合、固定フィールドに変換すると <code>VARCHAR</code> フィールドが作成されます。これにより、そのテキストで全文検索を有効にできます。詳細は、<a href="./full-text-search">全文検索</a>を参照してください。</p></td>
   </tr>
   <tr>
     <td><p>追加フィールド</p></td>
     <td><p>変化する要件に対応するため、ソースデータ以外の新しいフィールドを追加します</p></td>
   </tr>
   <tr>
     <td><p>データ型マッピング</p></td>
     <td><p>Zilliz Cloud はフィールド型を自動的に検出してマッピングします。手動で調整することもできます</p></td>
   </tr>
   <tr>
     <td rowspan="3"><p><strong>コレクション設定</strong></p></td>
     <td><p>スマート命名</p></td>
     <td><p>デフォルトでは、Zilliz Cloud はソースのテーブル名をターゲットコレクションに保持します。重複する名前が検出されると、システムはエラーアラートを発行し、ユーザーが名前を変更できるようにします。ソースのテーブル名にハイフン（<code>-</code>）が含まれている場合など、命名規則との競合については、データソースに応じて、Zilliz Cloud がハイフン（<code>-</code>）をアンダースコア（<code>_</code>）に自動変換するか、ユーザーに調整を求めるエラーを発生させます</p></td>
   </tr>
   <tr>
     <td><p>シャード構成</p></td>
     <td><p>データのクエリ方法に合わせて、データ分散を設定します</p></td>
   </tr>
   <tr>
     <td><p>パーティション戦略</p></td>
     <td><p>自動パーティションまたはカスタムグループ化を使用してデータを整理します</p></td>
   </tr>
   <tr>
     <td rowspan="2"><p><strong>データ整合性</strong></p></td>
     <td><p>主キーの処理</p></td>
     <td><p>レコードの一意の識別子を作成、保持、または変更します</p></td>
   </tr>
   <tr>
     <td><p>フィールド属性</p></td>
     <td><p>フィールドが null 値を含めることができるかどうかを設定し、デフォルト値を定義します</p></td>
   </tr>
   <tr>
     <td></td>
     <td><p>検証チェック</p></td>
     <td><p>移行の詳細を確認できる詳細な移行レポートにアクセスできます</p></td>
   </tr>
   <tr>
     <td><p><strong>全文検索</strong></p></td>
     <td><p>移行中に <strong>VARCHAR</strong> フィールドの全文検索を有効にします</p></td>
     <td><p>移行中に <strong>VARCHAR</strong> フィールドの全文検索を有効にするには、<strong>Advanced settings</strong> → <strong>Function</strong> で構成します。</p><p>メタデータにテキストが含まれている場合は、<strong>Convert to Fixed Field</strong> を使用して、テキストメタデータから <strong>VARCHAR</strong> を作成します。詳細は、<a href="./full-text-search">全文検索</a>を参照してください。</p></td>
   </tr>
</table>

**インデックス作成の制御**：移行後にインデックスを自動的に作成するか、インデックス作成をスキップして後でインデックスを構築できます。最終確認ステップの **インデックス settings** で、移行ジョブに対してこれを構成します。

## 移行プロセス\{#migration-process}

移行は、データ整合性を確保し、プロセス全体を通じて可視性を提供するように設計された 3 フェーズのアプローチに従います：

![TlBawqVufhMN4BbNzdXcNQjpnVb](https://zdoc-images.s3.us-west-2.amazonaws.com/TlBawqVufhMN4BbNzdXcNQjpnVb.png)

### フェーズ 1: 接続して構成する\{#phase-1-connect-and-configure}

1. **接続を確立する**：認証情報（API キー、接続文字列）を指定してソースシステムにアクセスし、接続をテストします

1. **ソースデータを選択する**：移行する特定のインデックス、コレクション、またはテーブルを選択します

1. **ターゲットを構成する**：宛先として Zilliz Cloud クラスターとデータベースを選択します

### フェーズ 2: 確認して構成する\{#phase-2-review-and-configure}

スキーママッピングとシャード設定を確認し、移行ジョブを送信する前にインデックス作成設定を選択します。

#### スキーママッピング\{#schema-mapping}

- **自動検出**：システムはベクトルフィールド、スカラーフィールド、メタデータを識別します

- **フィールドのカスタマイズ**：必要に応じてフィールド名と型を調整します

- **型変換**：ソースとターゲット間のデータ型マッピングを確認して確定します

- **詳細オプション**：要件に合わせて、シャード、パーティションキー、null 許容フィールドを構成します

#### シャード設定\{#shard-setting}

最適なパフォーマンスを得るには、データ量に基づいてシャードを構成します：

- **小規模データセット**（≤100M 行）：通常は単一シャードで十分です

- **大規模データセット**（>1B 行）：最適なシャード構成については、[サポート窓口](https://zilliz.com/contact-sales) にお問い合わせください

#### インデックス設定\{#index-settings}

最終確認ステップで、**インデックス settings** を使用して、この移行ジョブがターゲットコレクションのインデックスを処理する方法を選択します。

- **Create インデックス after migration** はデフォルトで有効になっています。これをオンのままにすると、既存の移行ルールに従ってインデックスが自動的に作成されます。

- オフにするとインデックス作成をスキップし、たとえば計画メンテナンス時間中に後でインデックスを構築できます。

<Admonition type="info" title="Note">

Create インデックス after migration をオフにすると、移行ジョブではベクトルインデックスもスカラーインデックスも作成されません。移行されたコレクションは Unloaded のままとなり、手動でインデックスを作成してコレクションをロードするまで、検索やクエリを実行できません。

</Admonition>

**Migrate** をクリックする前に、確認情報でインデックス設定を確認してください。

### フェーズ 3: 移行して検証する\{#phase-3-migrate-and-verify}

構成が完了したら、移行を実行し、進行状況を追跡します：

- **リアルタイム監視**：Jobs ページで移行ステータスを追跡します

- **進行状況インジケーター**：移行された行数、エラー数、完了予定時刻を表示します

- **エラー処理**：問題が発生した場合は、詳細なコードログを確認します

- **検証**：行数の自動検証により、データの完全性を確保します

## 移行後\{#post-migration}

移行が正常に完了したら、検索またはクエリを実行する前に次の手順に従ってください。インデックス作成をスキップした場合、ジョブの詳細には **インデックス skipped** と表示されます。

1. **インデックスを確認します。** **Create indexes after migration** をオンのままにした場合は、インデックスの自動作成が成功したことを確認してください。オフにした場合は、すべてのベクトルフィールドに手動でインデックスを作成してください。ワークロードに合わせて、必要に応じてスカラーインデックスを作成します。インデックス構成については、[AUTOINDEX の説明](./autoindex-explained) を参照してください。

1. **コレクションをロードします。** インデックス作成が完了したら、コレクションを手動でロードし、ロードが完了するまで待ちます。この手順は、インデックスを自動で作成した場合でも手動で作成した場合でも必要です。詳細は、[ロードとリリース](./load-release-collections) を参照してください。

1. **移行されたデータを検証します。** ターゲットにアプリケーショントラフィックを振り向ける前に、コレクションとエンティティの数をソースと比較し、サンプル検索またはクエリを実行します。

## 制限事項\{#limitations}

移行を開始する前に、サポートされているすべてのデータソースに適用される次の一般的な制限事項に注意してください：

| 考慮事項 | 影響 | 解決策 |
| --- | --- | --- |
| 空のソースデータ | 空のインデックス/tables は選択できません | 移行する前に、ソースにデータが含まれていることを確認してください |
| ベクトルフィールドの要件 | コレクションにはベクトルデータが含まれている必要があります | 移行する前に、ソースにベクトルフィールドがあることを確認してください |
| サポートされていないデータ型 | 一部の特殊なデータ型は転送できない場合があります | データ型マッピングについては、プラットフォーム固有のガイドを確認してください |

## はじめに\{#getting-started}

Zilliz Cloud へのデータ移行を開始する準備はできていますか？

### 移行ポータルにアクセスする\{#access-migration-portal}

<Procedures>

1. [Zilliz Cloud コンソール](https://cloud.zilliz.com/login) にログインします

1. **Migrations** に移動し、ソースプラットフォームを選択します

1. ガイド付きワークフローに従って移行を完了します

</Procedures>

<Supademo id="cmvrvm4tz0qmaqmpsb3co5opk" title=""  />

### テキストデータの全文検索を構成する\{#configure-full-text-search-for-text-data}

ソースにテキストが含まれている場合は、移行中に全文検索を構成してテキスト検索を改善できます。詳細は、[全文検索](./full-text-search) を参照してください。

<Supademo id="cmhmruu9p0cp7dqxahn1vdnbb" title="Zilliz Cloud - Configure Full Text Search" />

<Procedures>

1. コレクションスキーマに `VARCHAR` フィールドと `SPARSE_FLOAT_VECTOR` フィールドを追加します。

1. 下にスクロールして **Advanced Settings** を選択し、**+ Full Text Search** をクリックします。

1. 全文検索設定を構成します：

    - `VARCHAR` フィールドを入力フィールドとして選択します。

    - アナライザーを選択します。

    - 関数タイプを選択します。

    - `SPARSE_FLOAT_VECTOR` フィールドを出力フィールドとして選択します。

</Procedures>

## プラットフォーム固有の移行ガイド\{#platform-specific-migration-guides}

ソース固有の前提条件、データ型マッピング、処理ルールについては、次のガイドを参照してください：

- [Pinecone から Zilliz Cloud への移行](./migrate-from-pinecone)

- [Qdrant から Zilliz Cloud への移行](./migrate-from-qdrant)

- [Elasticsearch から Zilliz Cloud への移行](./migrate-from-elasticsearch)

- [PostgreSQL から Zilliz Cloud への移行](./migrate-from-pgvector)

- [Tencent Cloud から Zilliz Cloud への移行](./migrate-from-tencent-cloud)

- [OpenSearch から Zilliz Cloud への移行](./migrate-from-opensearch)

- [Chroma から Zilliz Cloud への移行](./migrate-from-chroma)
