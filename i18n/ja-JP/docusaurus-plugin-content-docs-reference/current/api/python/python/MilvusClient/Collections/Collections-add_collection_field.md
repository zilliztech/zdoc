---
title: "add_collection_field() | Python"
slug: /python/python/Collections-add_collection_field
sidebar_label: "add_collection_field()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"この操作では、既存のコレクションを再作成せずに、新しいスカラーフィールドを追加します。内部スキーマの同期により、このフィールドはほぼ即座に、最小限の遅延で利用可能になります。 | Python"
type: docx
token: MJmwdWRwgoLKtExkF6bcKBPTnQh
sidebar_position: 20
keywords: 
  - マルチモーダル RAG
  - LLM ハルシネーション
  - ハイブリッド検索
  - レキシカル検索
  - zilliz
  - zilliz cloud
  - クラウド
  - add_collection_field()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# add_collection_field()

この操作では、既存のコレクションを再作成せずに、新しいスカラーフィールドを追加します。内部スキーマの同期により、このフィールドはほぼ即座に、最小限の遅延で利用可能になります。

<Admonition type="info" icon="📘" title="Notes">

コレクションで動的フィールドが有効になっており、既存の動的フィールドキーと同じ名前の静的フィールドを追加すると、静的フィールドが動的フィールドキーをマスクします。元の動的値には、`$meta['field_name']` 構文を使用して引き続きアクセスできます。

</Admonition>

<Admonition type="info" icon="📘" title="Notes">

これは外部コレクションには適用されません。

</Admonition>

## リクエスト構文\{#request-syntax}

```python
add_collection_field(
    collection_name: str,
    field_name: str,
    data_type: DataType,
    desc: str = "",
    timeout: Optional[float] = None,
    **kwargs
)
```

**パラメーター：**

- **collection_name** *（string）* –

    **[必須]**

    対象コレクションの名前です。

- **field_name** *（string）* –

    **[必須]**

    新しいフィールドの名前です。

    既存の struct にサブフィールドを追加するには、`field_name="clips[lang]"` を使用します。この型は 1 つの struct 要素を記述し、`nullable=True` が必要です。PyMilvus v3.0.3 以降で使用できます。

- **data_type** （*[DataType](./Collections-DataType)*） –

    **[必須]**

    新しいフィールドのデータ型です。サポートされている型については、[DataType](./Collections-DataType) を参照してください。

- **desc** *（string、任意）* –

    フィールドの簡単な説明です。

- **timeout** *（float）* –

    RPC リクエストのタイムアウト（秒）です。`None` の場合は、呼び出しが無期限に待機します。

- **kwargs** *（dict、任意）* –

    追加のパラメーターには以下が含まれます：

    - **nullable** *（bool）*：

        新しいフィールドの値を持たない既存のエンティティに対応するため、動的に追加するフィールドでは `True` に設定する必要があります。

    - **default_value** *（DataType 固有）*：

        データ挿入時に値が指定されていない場合に、フィールドに使用するデフォルト値です。

    - **max_length** *（int）*：

        `DataType.VARCHAR` フィールドでは必須です。文字列に許可される最大バイト長を設定します（1 から 65,535）。

    - **element_type** （*[DataType](./Collections-DataType)*）：

        `DataType.ARRAY` フィールドでは必須です。配列内の要素のデータ型を指定します。

    - **max_capacity** *（int）*：

        `DataType.ARRAY` フィールドでは必須です。配列内の要素の最大数を定義します。struct に追加する配列サブフィールドの場合、これは内側の配列容量を設定します。

    - **element_nullable** *（bool）*：

        struct に追加する配列サブフィールドについて、配列のスカラーリーフを null にできるかどうかを制御します。PyMilvus v3.0.3 以降で使用できます。

**戻り値の型：**

*None*

**戻り値：**

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中に何らかのエラーが発生した場合、この例外がスローされます。

## 例\{#examples}

**例 1：** 基本的な null 許容フィールドを追加する

```python
from pymilvus import MilvusClient, DataType

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

# Create a collection
client.create_collection(
    collection_name="product_catalog",
    dimension=4,
)

client.add_collection_field(
    collection_name="product_catalog",
    field_name="created_timestamp",
    data_type=DataType.INT64,
    nullable=True  # Required for added fields
)
```

**例 2：** デフォルト値を持つフィールドを追加する

```python
from pymilvus import MilvusClient, DataType

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

# Create a collection
client.create_collection(
    collection_name="product_catalog_2",
    dimension=4,
)

client.add_collection_field(
    collection_name="product_catalog_2",
    field_name="priority_level",
    data_type=DataType.VARCHAR,
    max_length=20,
    nullable=True,          # Required for added fields
    default_value="standard"  # Default value for existing entities
)
```
