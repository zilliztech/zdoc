---
title: "Qdrant から Zilliz Cloud への移行 | Cloud"
slug: /migrate-from-qdrant
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "このトピックでは、Qdrant から移行する際に、Zilliz Cloud がデータ型のマッピング、ペイロードフィールドの変換、コレクションの命名規則をどのように処理するかについて説明します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-migrate-from-qdrant
sidebar_label: "Qdrant"
sidebar_position: 75
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/migrate-from-qdrant/source.md"

---

import Admonition from '@theme/Admonition';

# Qdrant から Zilliz Cloud への移行

このトピックでは、[Qdrant](https://qdrant.tech/) から移行する際に、Zilliz Cloud がデータ型のマッピング、ペイロードフィールドの変換、コレクションの命名規則をどのように処理するかについて説明します。

インデックス設定と移行後の手順については、[外部移行の基本](./external-migration-basics#index-settings) を参照してください。

## 事前準備\{#prerequisites}

Qdrant から Zilliz Cloud への移行を開始する前に、以下の要件を満たしていることを確認してください。

### Qdrant の要件\{#qdrant-requirements}

| 要件 | 詳細 |
| --- | --- |
| ネットワークアクセス | ソースの Qdrant クラスターにパブリックインターネットからアクセスできる必要があります。 |
| API アクセス | クラスターエンドポイントと、アクセス権限を持つ API キー |
| データの可用性 | ソースのコレクションにデータが含まれている必要があります。空のコレクションは移行できません。 |

### Zilliz Cloud の要件\{#zilliz-cloud-requirements}

| 要件 | 詳細 |
| --- | --- |
| ユーザーロール | Organization Owner または Project Admin |
| クラスター容量 | 十分なストレージとコンピューティングリソース（CU サイズを見積もるには、[CU 計算ツール](https://zilliz.com/pricing#calculator) を使用してください） |
| ネットワークアクセス | ネットワーク制限を使用する場合は、[Zilliz Cloud の IP アドレス](./zilliz-cloud-ips) を許可リストに追加してください。 |

## データ型のマッピング\{#data-type-mapping}

移行を計画するうえで、Qdrant のデータ型が Zilliz Cloud にどのようにマッピングされるかを理解することが重要です。

| Qdrant のフィールド型 | Zilliz Cloud のフィールド型 | 注意 |
| --- | --- | --- |
| プライマリキー | VARCHAR（プライマリキー） | 自動的にマッピングされます。新しい ID を生成するには Auto ID を有効にします（元の値は破棄されます）。 |
| 密ベクトル | FLOAT_VECTOR | 次元は正確に保持され、変更は不要です。 |
| スパースベクトル | SPARSE_FLOAT_VECTOR | サンプルデータ内で空でない場合にのみマッピングされます。 |
| ペイロード | JSON（動的フィールド） | デフォルトでは動的スキーマとしてマッピングされ、固定フィールドに変換できます。<br/>詳細については、[動的フィールド](./enable-dynamic-field) を参照してください。 |

## ペイロードフィールドの変換\{#payload-field-conversion}

<Admonition type="info" title="Notes">

Zilliz Cloud は、ペイロードスキーマを検出するために 100 行をサンプリングします。必要に応じて、フィールドを手動で追加できます。

</Admonition>

Qdrant のペイロードは、最大限の柔軟性を確保するために、最初は Zilliz Cloud の動的スキーマにマッピングされます。必要に応じて、ペイロードフィールドを固定フィールドに変換し、次の利点を得ることもできます。

- データ型を強制することで、検証を強化できます。

- インデックスを最適化することで、クエリパフォーマンスを向上できます。

- スキーマを構造化することで、一貫したデータ管理を実現できます。

ペイロードを固定フィールドに変換する場合:

| Qdrant のペイロード型 | Zilliz の固定フィールド型 | 注意 |
| --- | --- | --- |
| Integer | INT64 | 直接型変換 |
| Float | DOUBLE | すべての浮動小数点数は DOUBLE になります。 |
| Bool | BOOL | 直接マッピング |
| Keyword | VARCHAR | 最大 65,535 バイトまでサポートされます。 |
| Geo | JSON | JSON 構造として保持され、固定フィールドに変換できません。 |
| Datetime | VARCHAR | 最大 65,535 バイトまでサポートされます。 |
| UUID | VARCHAR | 最大 65,535 バイトまでサポートされます。 |

### 配列型のサポート\{#array-type-support}

配列型は既存のペイロードデータで検出されず、動的フィールドから変換することはできません。ただし、ほとんどの配列型は、移行設定中に新しいフィールドとして手動で追加できます。

| Qdrant の配列型 | Zilliz Cloud の配列型 | 手動追加の可否 |
| --- | --- | --- |
| Array&lt;Integer&gt; | ARRAY&lt;INT64&gt; | ✅ 新しいフィールドとして追加できます |
| Array&lt;Float&gt; | ARRAY&lt;DOUBLE&gt; | ✅ 新しいフィールドとして追加できます |
| Array&lt;Bool&gt; | ARRAY&lt;BOOL&gt; | ✅ 新しいフィールドとして追加できます |
| Array&lt;Keyword&gt; | ARRAY&lt;VARCHAR&gt; | ✅ 新しいフィールドとして追加できます |
| Array&lt;Geo&gt; | サポートされていません | ❌ 利用できません |
| Array&lt;Datetime&gt; | ARRAY&lt;VARCHAR&gt; | ✅ 新しいフィールドとして追加できます |
| Array&lt;UUID&gt; | ARRAY&lt;VARCHAR&gt; | ✅ 新しいフィールドとして追加できます |

固定フィールドに変換されたペイロードフィールドに対しては、追加の属性を設定できます。

- **Nullable**: フィールドが null 値を受け入れられるかどうかを指定します。この機能はデフォルトで有効になっています。詳細については、[Nullable 属性](./nullable-fields#define-a-nullable-field-in-the-collection-schema) を参照してください。

- **Default Value**: データが欠落している場合に使用するフォールバック値を設定します。詳細については、[デフォルト値](./nullable-fields#insert-behavior-with-missing-or-null-values) を参照してください。

- **Partition Key**: 必要に応じて、INT64 または VARCHAR フィールドをパーティションキーとして指定できます。各コレクションは 1 つのパーティションキーのみをサポートし、選択したフィールドを null 許容にすることはできません。詳細については、[パーティションキーの使用](./use-partition-key) を参照してください。

## Qdrant 固有の処理ルール\{#qdrant-specific-handling-rules}

### コレクションの命名規則\{#collection-naming-rules}

Qdrant のコレクション名は、次の考慮事項とともに Zilliz Cloud に引き継がれます。

| シナリオ | 影響 | 解決策 |
| --- | --- | --- |
| 命名の競合 | 同じ名前のコレクションがデータベースにすでに存在する場合、移行ジョブを送信できません。 | 既存のコレクションを削除するか、別のターゲットデータベースを選択するか、移行設定時に名前を変更します。 |
| 特殊文字 | コレクション名は Qdrant からそのまま保持されます。 | コレクション名が Zilliz Cloud の命名規則に準拠していることを確認してください。 |
