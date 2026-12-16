---
title: "Elasticsearch から Zilliz Cloud への移行 | Cloud"
slug: /migrate-from-elasticsearch
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "このトピックでは、Elasticsearch から移行する際に、Zilliz Cloud がデータ型マッピング、コレクションの命名規則、および考慮事項をどのように扱うかを説明します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-migrate-from-elasticsearch
sidebar_label: "Elasticsearch"
sidebar_position: 87
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/migrate-from-elasticsearch/source.md"

---

# Elasticsearch から Zilliz Cloud への移行

このトピックでは、[Elasticsearch](https://www.elastic.co/elasticsearch) から移行する際に、Zilliz Cloud がデータ型マッピング、コレクションの命名規則、および考慮事項をどのように扱うかを説明します。

インデックス設定と移行後の手順については、[External Migration Basics](./external-migration-basics#index-settings) を参照してください。

## 事前準備\{#prerequisites}

Elasticsearch から Zilliz Cloud への移行を開始する前に、以下の要件を満たしていることを確認してください。

### Elasticsearch の要件\{#elasticsearch-requirements}

| 要件 | 詳細 |
| --- | --- |
| バージョン互換性 | Elasticsearch 7.x 以降 |
| ネットワークアクセス | ソースクラスターにパブリックインターネットからアクセスできる必要があります。 |
| API アクセス | 適切な認証情報を持つ有効なクラスターエンドポイントまたはクラウド ID が必要です。 |
| ベクトルフィールドの要件 | 各ソースインデックスには、少なくとも 1 つの密ベクトルフィールドが含まれている必要があります。 |

### Zilliz Cloud の要件\{#zilliz-cloud-requirements}

| 要件 | 詳細 |
| --- | --- |
| ユーザーロール | Organization Owner または Project Admin |
| クラスター容量 | 十分なストレージおよびコンピュートリソース（CU サイズの見積もりには [CU 計算ツール](https://zilliz.com/pricing#calculator) を使用してください） |
| ネットワークアクセス | ネットワーク制限を使用している場合は、[Zilliz Cloud IP アドレス](./zilliz-cloud-ips) を許可リストに追加してください。 |

## データ型マッピング\{#data-type-mapping}

移行を計画するには、Elasticsearch のデータ型が Zilliz Cloud にどのようにマッピングされるかを理解することが重要です。

| **Elasticsearch のフィールド型** | **Zilliz Cloud のフィールド型** | **説明** |
| --- | --- | --- |
| Primary key | Primary key | 自動的にマッピングされます。新しい ID を生成するには Auto ID を有効にします（元の値は破棄されます）。 |
| dense_vector | FLOAT_VECTOR | ベクトルの次元は変更されません。メトリクスタイプとして **L2** または **IP** を指定します。 |
| text, string, keyword, ip, date, timestamp | VARCHAR | 最大長を設定します（1 ～ 65,535 バイト）。制限を超える文字列は、移行エラーを引き起こす可能性があります。 |
| long | INT64 | - |
| integer | INT32 | - |
| short | INT16 | - |
| byte | INT8 | - |
| double | DOUBLE | - |
| float | FLOAT | - |
| boolean | BOOL | - |
| object | JSON | - |
| arrays | ARRAY | - |

## Elasticsearch 固有の処理ルール\{#elasticsearch-specific-handling-rules}

### コレクションの命名規則\{#collection-naming-rules}

Elasticsearch のインデックス名は、次の考慮事項を踏まえて Zilliz Cloud に引き継がれます。

| シナリオ | 影響 | 解決策 |
| --- | --- | --- |
| デフォルトの命名 | コレクション名はソースインデックス名と完全に一致します。 | 名前は OpenSearch からそのまま保持されます。 |
| 特殊文字 | ハイフン（-）またはドット（.）を含むインデックス名はエラーの原因となり、ジョブを送信できなくなります。 | インデックス名を手動で変更し、アンダースコアまたはその他の有効な文字を使用してください。 |
| 命名の競合 | 同じ名前のコレクションがすでに存在する場合、ジョブを送信できません。 | 既存のコレクションを削除するか、別のデータベースを選択するか、移行設定時に名前を変更してください。 |

### 移行時の考慮事項\{#migration-considerations}

Elasticsearch からの移行では、次の機能は **サポートされていません**。

| 制限 | 影響 | 代替案 |
| --- | --- | --- |
| 動的フィールドから固定フィールドへの変換 | 既存の動的フィールドを固定型に変換できません。 | フィールドは元の動的な性質を維持します。 |
| フィールドの追加 | 移行中に新しいフィールドを追加できません。 | 既存の Elasticsearch フィールドのみが移行されます。 |
| スパースベクトル | 現在のリリースではサポートされていません。 | 密ベクトルによる代替を検討するか、ロードマップについてサポートにお問い合わせください。 |
