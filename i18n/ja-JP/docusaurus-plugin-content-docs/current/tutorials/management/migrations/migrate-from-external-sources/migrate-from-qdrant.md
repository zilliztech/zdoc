---
title: "Qdrant から Zilliz Cloud への移行 | Cloud"
slug: /migrate-from-qdrant
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "このトピックでは、Qdrant から移行する際に Zilliz Cloud がデータ型マッピング、payload フィールド変換、コレクション命名規則をどのように処理するかを説明します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-migrate-from-qdrant
sidebar_label: "Qdrant"
sidebar_position: 3
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/migrate-from-qdrant/source.md"

---

import Admonition from '@theme/Admonition';

# Qdrant から Zilliz Cloud への移行

このトピックでは、[Qdrant](https://qdrant.tech/) からの移行時に、Zilliz Cloud がデータ型マッピング、payload フィールド変換、コレクション命名規則をどのように処理するかについて説明します。

インデックス設定と移行後の手順については、[外部移行の基本](./external-migration-basics#index-settings) を参照してください。

## 事前準備\{#prerequisites}

Qdrant から Zilliz Cloud への移行を開始する前に、以下の要件を満たしていることを確認してください。

### Qdrant の要件\{#qdrant-requirements}

| 要件 | 詳細 |
| --- | --- |
| ネットワークアクセス | ソース Qdrant クラスターには、パブリックインターネットからアクセスできる必要があります。 |
| API アクセス | クラスターのエンドポイントと、アクセス権限を持つ API キー |
| データの可用性 | ソースのコレクションにはデータが含まれている必要があります。空のコレクションは移行できません。 |

### Zilliz Cloud の要件\{#zilliz-cloud-requirements}

| 要件 | 詳細 |
| --- | --- |
| ユーザーロール | Organization Owner または Project Admin |
| クラスター容量 | 十分なストレージとコンピューティングリソースが必要です（[CU 計算ツール](https://zilliz.com/pricing#calculator) を使用して CU サイズを見積もります）。 |
| ネットワークアクセス | ネットワーク制限を使用している場合は、[Zilliz Cloud の IP アドレス](./zilliz-cloud-ips) を許可リストに追加します。 |

## データ型マッピング\{#data-type-mapping}

移行を計画するには、Qdrant のデータ型が Zilliz Cloud にどのようにマッピングされるかを理解することが重要です。

| Qdrant フィールド型 | Zilliz Cloud フィールド型 | 注記 |
| --- | --- | --- |
| 主キー | VARCHAR（主キー） | 自動的にマッピングされます。新しい ID を生成するには Auto ID を有効にします（元の値は破棄されます）。 |
| 密ベクトル | FLOAT_VECTOR | 次元は正確に維持され、変更は不要です。 |
| 疎ベクトル | SPARSE_FLOAT_VECTOR | サンプルデータ内で空でない場合にのみマッピングされます。 |
| payload | JSON（動的フィールド） | デフォルトでは動的スキーマとしてマッピングされ、固定フィールドに変換できます。<br/>詳細については、[動的フィールド](./enable-dynamic-field) を参照してください。 |

## payload フィールド変換\{#payload-field-conversion}

<Admonition type="info" title="Notes">

Zilliz Cloud は payload スキーマを検出するために 100 行をサンプリングします。必要に応じて、追加のフィールドを手動で追加できます。

</Admonition>

Qdrant の payload は、最大限の柔軟性を確保するため、最初は Zilliz Cloud の動的スキーマにマッピングされます。必要に応じて、payload フィールドを固定フィールドに変換すると、次の利点を得られます。

- より強力な検証を実現するデータ型の適用

- クエリパフォーマンスを向上させるためのインデックスの最適化

- 一貫したデータ管理を実現する構造化スキーマ

payload を固定フィールドに変換する場合：

| Qdrant の payload 型 | Zilliz の固定フィールド型 | 注記 |
| --- | --- | --- |
| 整数 | INT64 | 型を直接変換します。 |
| 浮動小数点数 | DOUBLE | すべての浮動小数点数は DOUBLE になります。 |
| ブール値 | BOOL | 直接マッピングされます。 |
| キーワード | VARCHAR | 最大 65,535 バイトをサポートします。 |
| 地理情報 | JSON | JSON 構造として保持され、固定フィールドには変換できません。 |
| 日時 | VARCHAR | 最大 65,535 バイトをサポートします。 |
| UUID | VARCHAR | 最大 65,535 バイトをサポートします。 |

### 配列型のサポート\{#array-type-support}

既存の payload データでは配列型は検出されず、動的フィールドから変換できません。ただし、ほとんどの配列型は、移行設定中に新しいフィールドとして手動で追加できます。

| Qdrant 配列型 | Zilliz Cloud 配列型 | 手動追加の可否 |
| --- | --- | --- |
| Array&lt;Integer&gt; | ARRAY&lt;INT64&gt; | ✅ 新しいフィールドとして追加できます |
| Array&lt;Float&gt; | ARRAY&lt;DOUBLE&gt; | ✅ 新しいフィールドとして追加できます |
| Array&lt;Bool&gt; | ARRAY&lt;BOOL&gt; | ✅ 新しいフィールドとして追加できます |
| Array&lt;Keyword&gt; | ARRAY&lt;VARCHAR&gt; | ✅ 新しいフィールドとして追加できます |
| Array&lt;Geo&gt; | サポートされていません | ❌ 利用できません |
| Array&lt;Datetime&gt; | ARRAY&lt;VARCHAR&gt; | ✅ 新しいフィールドとして追加できます |
| Array&lt;UUID&gt; | ARRAY&lt;VARCHAR&gt; | ✅ 新しいフィールドとして追加できます |

固定フィールドに変換された payload フィールドでは、次の追加属性を設定できます。

- **Nullable**: フィールドが null 値を受け入れられるかどうかを決定します。この機能はデフォルトで有効になっています。詳細については、[Nullable 属性](./nullable-fields#define-a-nullable-field-in-the-collection-schema) を参照してください。

- **Default Value**: データがない場合のフォールバック値を設定します。詳細については、[デフォルト値](./nullable-fields#insert-behavior-with-missing-or-null-values) を参照してください。

- **Partition Key**: 必要に応じて、INT64 または VARCHAR フィールドをパーティションキーとして指定できます。各コレクションがサポートするパーティションキーは 1 つだけであり、選択したフィールドは null 許容にできないことに注意してください。詳細については、[パーティションキーの使用](./use-partition-key) を参照してください。

## Qdrant 固有の処理ルール\{#qdrant-specific-handling-rules}

### コレクション命名規則\{#collection-naming-rules}

Qdrant のコレクション名は、次の点に留意して Zilliz Cloud に引き継がれます。

| シナリオ | 影響 | 解決策 |
| --- | --- | --- |
| 命名の競合 | データベースに同じ名前のコレクションがすでに存在する場合、移行ジョブを送信できません。 | 既存のコレクションを削除するか、別のターゲットデータベースを選択するか、移行設定中に名前を変更します。 |
| 特殊文字 | コレクション名は Qdrant のまま保持されます。 | コレクション名が Zilliz Cloud の命名規則に準拠していることを確認してください。 |
