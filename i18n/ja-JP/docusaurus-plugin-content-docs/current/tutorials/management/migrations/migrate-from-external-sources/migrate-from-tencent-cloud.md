---
title: "Tencent Cloud から Zilliz Cloud への移行 | Cloud"
slug: /migrate-from-tencent-cloud
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "このトピックでは、Tencent Cloud VectorDB から移行する際に、Zilliz Cloud がデータ型マッピング、JSON フィールド変換、コレクション命名規則をどのように処理するかについて説明します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-migrate-from-tencent-cloud
sidebar_label: "Tencent Cloud VectorDB"
sidebar_position: 6
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/migrate-from-tencent-cloud/source.md"

---

import Admonition from '@theme/Admonition';

# Tencent Cloud から Zilliz Cloud への移行

このトピックでは、[Tencent Cloud VectorDB](https://www.tencentcloud.com/products/vdb) から移行する際に、Zilliz Cloud がデータ型マッピング、JSON フィールド変換、コレクション命名規則をどのように処理するかについて説明します。

インデックス設定と移行後の手順については、[外部移行の基本](./external-migration-basics#index-settings) を参照してください。

## 事前準備\{#prerequisites}

Tencent Cloud VectorDB から Zilliz Cloud への移行を開始する前に、次の要件を満たしていることを確認してください。

### Tencent Cloud VectorDB の要件\{#tencent-cloud-vectordb-requirements}

| 要件 | 詳細 |
| --- | --- |
| ネットワークアクセス | ソース VectorDB インスタンスには、パブリックインターネットからアクセスできる必要があります。 |
| API アクセス | 有効なインスタンス URL と、必要な権限を持つ API キー |
| データの可用性 | ソースコレクションにはデータが含まれている必要があります。空のコレクションは移行できません。 |

### Zilliz Cloud の要件\{#zilliz-cloud-requirements}

| 要件 | 詳細 |
| --- | --- |
| ユーザーロール | Organization Owner または Project Admin |
| クラスター容量 | 十分なストレージとコンピューティングリソース（CU サイズの見積もりには、[CU 計算ツール](https://zilliz.com/pricing#calculator) を使用してください） |
| ネットワークアクセス | ネットワーク制限を使用している場合は、[Zilliz Cloud の IP](./zilliz-cloud-ips) を許可リストに追加してください。 |

## データ型マッピング\{#data-type-mapping}

移行を計画するには、Tencent Cloud VectorDB のデータ型が Zilliz Cloud でどのようにマッピングされるかを理解することが重要です。

| VectorDB のフィールド型 | Zilliz Cloud のフィールド型 | 説明 |
| --- | --- | --- |
| プライマリキー | VARCHAR (Primary key) | Tencent Cloud VectorDB のプライマリキーは、Zilliz Cloud のプライマリキーとして自動的にマッピングされます。<br/>データ移行時に Auto ID を有効にできます。ただし、有効にすると、ソースコレクションの元のプライマリキー値は破棄されます。 |
| 密ベクトル | FLOAT_VECTOR | 密ベクトルフィールドは、変更を加えずに FLOAT_VECTOR として転送されます。 |
| JSON | JSON (dynamic fields) | デフォルトでは動的スキーマとしてマッピングされます。固定フィールドに変換できます。<br/>詳細については、[動的フィールド](./enable-dynamic-field) を参照してください。 |

## JSON フィールドの変換\{#json-field-conversion}

<Admonition type="info" title="Notes">

Zilliz Cloud は JSON スキーマを検出するために 100 行をサンプリングします。必要に応じて、追加のフィールドを手動で追加できます。

</Admonition>

Tencent Cloud VectorDB の JSON フィールドは、最大限の柔軟性を確保するため、最初は Zilliz Cloud の動的スキーマにマッピングされます。JSON フィールドを固定フィールドに任意で変換すると、次のことが可能になります。

- より厳密な検証を実現するデータ型の適用

- クエリパフォーマンスを向上させるためのインデックスの最適化

- 一貫したデータ管理のための構造化スキーマ

次の JSON フィールドタイプは、動的フィールドから固定フィールドに自動的に変換できます。

| VectorDB の JSON タイプ | Zilliz の固定フィールドタイプ | 注記 |
| --- | --- | --- |
| string | VARCHAR | 最大 65,535 バイトをサポート |
| uint64 | INT32 | 型調整を伴う数値変換 |
| double | DOUBLE | 直接的な型変換 |
| array | ARRAY | 対応する要素タイプを持つ場合にサポート |

固定フィールドに変換された JSON フィールドでは、追加の属性を設定できます。

- **Nullable**: フィールドが null 値を受け入れられるかどうかを指定します。この機能はデフォルトで有効になっています。詳細については、[Nullable 属性](./nullable-fields#define-a-nullable-field-in-the-collection-schema) を参照してください。

- **Default Value**: データがない場合のフォールバック値を設定します。詳細については、[デフォルト値](./nullable-fields#insert-behavior-with-missing-or-null-values) を参照してください。

- **Partition Key**: オプションで、INT64 または VARCHAR フィールドをパーティションキーとして指定できます。各コレクションがサポートするパーティションキーは 1 つのみで、選択したフィールドを Nullable にすることはできません。詳細については、[パーティションキーの使用](./use-partition-key) を参照してください。

## Tencent Cloud VectorDB 固有の処理ルール\{#tencent-cloud-vectordb-specific-handling-rules}

### コレクションの命名規則\{#collection-naming-rules}

Tencent Cloud VectorDB のコレクション名は、次の点を考慮して Zilliz Cloud に転送されます。

| シナリオ | 影響 | 解決策 |
| --- | --- | --- |
| デフォルトの命名 | コレクション名はソースコレクション名と完全に一致します。 | 名前は Tencent Cloud VectorDB からそのまま保持されます。 |
| 命名の競合 | データベースに同じ名前のコレクションがすでに存在する場合は、移行ジョブを送信できません。 | 既存のコレクションを削除するか、別のターゲットデータベースを選択するか、移行構成時に名前を変更してください。 |
| 特殊文字 | コレクション名は Qdrant からそのまま保持されます。 | コレクション名が Zilliz Cloud の命名規則に準拠していることを確認してください。 |
