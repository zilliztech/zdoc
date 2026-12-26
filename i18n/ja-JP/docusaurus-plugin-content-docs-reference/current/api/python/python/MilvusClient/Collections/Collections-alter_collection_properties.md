---
title: "alter_collection_properties() | Python"
slug: /python/python/Collections-alter_collection_properties
sidebar_label: "alter_collection_properties()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、指定されたコレクションのプロパティを変更します。 | Python"
type: docx
token: SJ1FdUQQnohtObxhNgpcHalMnUc
sidebar_position: 3
keywords: 
  - ベクトル DB とは
  - ベクトルデータベースとは何か
  - ベクトルデータベースの比較
  - Faiss
  - zilliz
  - zilliz cloud
  - クラウド
  - alter_collection_properties()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# alter_collection_properties()

この操作は、指定されたコレクションのプロパティを変更します。

<Admonition type="info" icon="📘" title="Notes">

これは外部コレクションには適用されません。

</Admonition>

## リクエスト構文\{#request-syntax}

```python
alter_collection_properties(
    self, 
    collection_name: str, 
    properties: dict, 
    timeout: Optional[float] = None, 
    **kwargs
)
```

**パラメーター：**

<NextChannel action="exclude">

- **collection_name** (*str*)

    対象のコレクションの名前です。

- **properties** (*dict*)

    プロパティとその新しい値を辞書形式で指定します。指定できる辞書のキーは以下の通りです。

    - **コレクション.ttl.seconds** (*int*)

        コレクションの有効期間（TTL）を秒単位で指定します。

    - **ttl_field** (*str*)

        エンティティレベルの TTL 有効期限の論理タイムスタンプとして使用する `TIMESTAMPTZ` フィールドの名前です。

    - **mmap.enabled** (*bool*)

        コレクション内のすべてのフィールドの生データとインデックスに対して mmap を有効にするかどうかを指定します。詳細については、[Mmap-enabled Data Storage](https://milvus.io/docs/mmap.md) を参照してください。

    - **partitionkey.isolation** (bool)

        パーティションキー分離を有効にするかどうかを指定します。詳細については、[Use Partition Key](https://milvus.io/docs/use-partition-key.md) を参照してください。

    - **dynamicfield.enabled** (bool)

        動的フィールドを有効にするかどうかを指定します。詳細については、[Dynamic Field](https://milvus.io/docs/enable-dynamic-field.md) を参照してください。

    - **allow_insert_auto_id** (*str*)

        コレクションで AutoID が有効になっている場合に、そのコレクションがユーザーが指定した主キー値を受け入れることを許可するかどうかを指定します。

        - **"true"** に設定した場合、挿入、アップサート、および一括インポートでは、ユーザーが指定した主キーが存在すればその値を使用し、存在しない場合は主キー値を自動生成します。

        - **"false"** に設定した場合、ユーザーが指定した主キー値は拒否または無視され、主キー値は常に自動生成されます。デフォルトは **"false"** です。

    - **timezone** (*str*)

        コレクションのデフォルトのタイムゾーンを設定します。値には、有効な [IANA time zone identifier](https://en.wikipedia.org/wiki/List_of_tz_database_time_zones) を指定する必要があります（例：**Asia/Shanghai**, **America/Chicago**, **UTC**）。詳細については、[TIMESTAMPZ Field](https://milvus.io/docs/timestamptz-field.md) および [Query](https://milvus.io/docs/get-and-scalar-query.md) を参照してください。

- **timeout** (*Optional[float]*)

    この操作のタイムアウト時間です。

    これを None に設定すると、何らかの応答が到着したとき、または何らかのエラーが発生したときに、この操作がタイムアウトすることを示します。

</NextChannel>

<NextChannel action="include">

- **collection_name** (*str*)

    対象のコレクションの名前です。

- **properties** (*dict*)

    プロパティとその新しい値を辞書形式で指定します。指定できる辞書のキーは以下の通りです。

    - **コレクション.ttl.seconds** (*int*)

        コレクションの有効期間（TTL）を秒単位で指定します。

    - **ttl_field** (*str*)

        エンティティレベルの TTL 有効期限の論理タイムスタンプとして使用する `TIMESTAMPTZ` フィールドの名前です。

    - **mmap.enabled** (*bool*)

        コレクション内のすべてのフィールドの生データとインデックスに対して mmap を有効にするかどうかを指定します。詳細については、[Mmap-enabled Data Storage](https://milvus.io/docs/mmap.md) を参照してください。

    - **partitionkey.isolation** (bool)

        パーティションキー分離を有効にするかどうかを指定します。詳細については、[Use Partition Key](https://milvus.io/docs/use-partition-key.md) を参照してください。

    - **dynamicfield.enabled** (bool)

        動的フィールドを有効にするかどうかを指定します。詳細については、[Dynamic Field](https://milvus.io/docs/enable-dynamic-field.md) を参照してください。

    - **allow_insert_auto_id** (*str*)

        コレクションで AutoID が有効になっている場合に、そのコレクションがユーザーが指定した主キー値を受け入れることを許可するかどうかを指定します。

        - **"true"** に設定した場合、挿入、アップサート、および一括インポートでは、ユーザーが指定した主キーが存在すればその値を使用し、存在しない場合は主キー値を自動生成します。

        - **"false"** に設定した場合、ユーザーが指定した主キー値は拒否または無視され、主キー値は常に自動生成されます。デフォルトは **"false"** です。

    - **timezone** (*str*)

        コレクションのデフォルトのタイムゾーンを設定します。値には、有効な [IANA time zone identifier](https://en.wikipedia.org/wiki/List_of_tz_database_time_zones) を指定する必要があります（例：**Asia/Shanghai**, **America/Chicago**, **UTC**）。詳細については、[TIMESTAMPZ Field](https://milvus.io/docs/timestamptz-field.md) および [Query](https://milvus.io/docs/get-and-scalar-query.md) を参照してください。

    - **コレクション.replica.number** (*int*)

        コレクションのレプリカ数です。Milvus は、コレクションをロードする際のデフォルトのレプリカ数としてこの値を使用します。また、ロード済みのコレクションでこの値を変更すると、コレクションをリリースして再ロードすることなく、レプリカ数がその場で変更されます。

    - **コレクション.resource_groups** (*str*)

        コレクションのレプリカをホストするリソースグループです。スペースを含まないカンマ区切りの文字列で指定します（例：**rg1,rg2**）。Milvus はレプリカをこれらのリソースグループにロードし、ロード済みのコレクションでこのプロパティを変更すると、指定したリソースグループ間でレプリカがその場で再配分されます。詳細については、[Manage Resource Groups](https://milvus.io/docs/resource_group.md) を参照してください。

- **timeout** (*Optional[float]*)

    この操作のタイムアウト時間です。

    これを None に設定すると、何らかの応答が到着したとき、または何らかのエラーが発生したときに、この操作がタイムアウトすることを示します。

</NextChannel>

**戻り値の型：**

*NoneType*

**戻り値：**

*None*

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中に何らかのエラーが発生した場合、特に指定されたエイリアスが存在しない場合に、この例外が発生します。

## 例\{#example}

```python
from pymilvus import MilvusClient

# 1. Create a milvus client
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# Create a collection
client.create_collection(
    collection_name="my_collection",
    dimension=5
)
client.release_collection(collection_name="my_collection")

# upsert properties
properties = {"collection.ttl.seconds": 500, "mmap.enabled": True}

client.alter_collection_properties(
    collection_name="my_collection", 
    properties = properties
)
```

<NextChannel action="include">

次の例では、ロード済みのコレクションを、リソースグループ **rg1** および **rg2** でホストされる2つのレプリカにスケールします。Milvus がレプリカのサイズ変更と再配分を行う間も、コレクションはロードされたまま維持されるため、実行中のクエリは中断されません。

```python
# alter load properties of a loaded collection
properties = {"collection.replica.number": 2, "collection.resource_groups": "rg1,rg2"}

client.alter_collection_properties(
    collection_name="my_collection", 
    properties = properties
)
```

</NextChannel>
