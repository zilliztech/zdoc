---
title: "Tencent Cloud から Zilliz Cloud への移行 | Cloud"
slug: /migrate-from-tencent-cloud
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "このトピックでは、Tencent Cloud VectorDB から移行する際に、Zilliz Cloud がデータ型のマッピング、JSON フィールドの変換、コレクションの命名規則をどのように処理するかについて説明します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-migrate-from-tencent-cloud
sidebar_label: "Tencent Cloud VectorDB"
sidebar_position: 118
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/migrate-from-tencent-cloud/source.md"

---

import Admonition from '@theme/Admonition';

# Tencent Cloud から Zilliz Cloud への移行

このトピックでは、[Tencent Cloud VectorDB](https://www.tencentcloud.com/products/vdb) から移行する際に、Zilliz Cloud がデータ型のマッピング、JSON フィールドの変換、コレクションの命名規則をどのように処理するかについて説明します。

インデックス設定と移行後の手順については、[外部移行の基本](./external-migration-basics#index-settings) を参照してください。

## 事前準備\{#prerequisites}

Tencent Cloud VectorDB から Zilliz Cloud への移行を開始する前に、以下の要件を満たしていることを確認してください。

### Tencent Cloud VectorDB の要件\{#tencent-cloud-vectordb-requirements}

| 要件 | 詳細 |
| --- | --- |
| ネットワークアクセス | ソースの VectorDB インスタンスがパブリックインターネットからアクセス可能である必要があります。 |
| API アクセス | 有効なインスタンス URL と、必要な権限を持つ API キーが必要です。 |
| データの可用性 | ソースコレクションにはデータが含まれている必要があります。空のコレクションは移行できません。 |

### Zilliz Cloud の要件\{#zilliz-cloud-requirements}

| 要件 | 詳細 |
| --- | --- |
| ユーザーロール | Organization Owner または Project Admin |
| クラスター容量 | 十分なストレージとコンピューティングリソースが必要です（[CU 計算ツール](https://zilliz.com/pricing#calculator) を使用して CU サイズを見積もります）。 |
| ネットワークアクセス | ネットワーク制限を使用している場合は、[Zilliz Cloud IP アドレス](./zilliz-cloud-ips) を許可リストに追加してください。 |

## データ型のマッピング\{#data-type-mapping}

移行を計画するには、Tencent Cloud VectorDB のデータ型が Zilliz Cloud にどのようにマッピングされるかを理解することが重要です。

| VectorDB のフィールド型 | Zilliz Cloud のフィールド型 | 説明 |
| --- | --- | --- |
| プライマリキー | VARCHAR (Primary key) | Tencent Cloud VectorDB のプライマリキーは、Zilliz Cloud のプライマリキーとして自動的にマッピングされます。<br/>データの移行時に Auto ID を有効にできます。ただし、有効にすると、ソースコレクションの元のプライマリキー値は破棄されます。 |
| 密ベクトル | FLOAT_VECTOR | 密ベクトルフィールドは、変更なしで FLOAT_VECTOR として転送されます。 |
| JSON | JSON（動的フィールド） | デフォルトでは動的スキーマとしてマッピングされ、固定フィールドに変換できます。<br/>詳細については、[動的フィールド](./enable-dynamic-field) を参照してください。 |

## JSON フィールドの変換\{#json-field-conversion}

<Admonition type="info" title="Notes">

Zilliz Cloud は、JSON スキーマを検出するために 100 行をサンプリングします。必要に応じて、追加のフィールドを手動で追加できます。

</Admonition>

Tencent Cloud VectorDB の JSON フィールドは、最大限の柔軟性を実現するために、初期状態では Zilliz Cloud の動的スキーマにマッピングされます。JSON フィールドを固定フィールドに変換して、次の利点を得ることもできます。

- より強力な検証のためのデータ型の適用

- クエリパフォーマンス向上のためのインデックスの最適化

- 一貫したデータ管理のための構造化スキーマ

次の JSON フィールド型は、動的フィールドから固定フィールドに自動的に変換できます。

| VectorDB の JSON 型 | Zilliz の固定フィールド型 | 注記 |
| --- | --- | --- |
| string | VARCHAR | 最大 65,535 バイトをサポートします。 |
| uint64 | INT32 | 型の調整を伴う数値変換です。 |
| double | DOUBLE | 型を直接変換します。 |
| array | ARRAY | 対応する要素型でサポートされます。 |

固定フィールドに変換した JSON フィールドでは、次の追加属性を構成できます。

- **Nullable**: フィールドが null 値を受け入れられるかどうかを指定します。この機能はデフォルトで有効になります。詳細については、[Nullable 属性](./nullable-fields#define-a-nullable-field-in-the-collection-schema) を参照してください。

- **Default Value**: データが欠落している場合に使用するフォールバック値を設定します。詳細については、[デフォルト値](./nullable-fields#insert-behavior-with-missing-or-null-values) を参照してください。

- **Partition Key**: 任意で、INT64 または VARCHAR フィールドをパーティションキーとして指定できます。各コレクションがサポートするパーティションキーは 1 つだけであり、選択したフィールドを Nullable にできないことに注意してください。詳細については、[Partition Key の使用](./use-partition-key) を参照してください。

## Tencent Cloud VectorDB 固有の処理ルール\{#tencent-cloud-vectordb-specific-handling-rules}

### コレクションの命名規則\{#collection-naming-rules}

Tencent Cloud VectorDB のコレクション名は、次の考慮事項に基づいて Zilliz Cloud に転送されます。

| シナリオ | 影響 | 解決策 |
| --- | --- | --- |
| デフォルトの命名 | コレクション名はソースのコレクション名と完全に一致します。 | 名前は Tencent Cloud VectorDB からそのまま保持されます。 |
| 命名の競合 | データベースに同じ名前のコレクションがすでに存在する場合、移行ジョブを送信できません。 | 既存のコレクションを削除するか、別のターゲットデータベースを選択するか、移行の構成時に名前を変更してください。 |
| 特殊文字 | コレクション名は Qdrant からそのまま保持されます。 | コレクション名が Zilliz Cloud の命名規則に準拠していることを確認してください。 |
