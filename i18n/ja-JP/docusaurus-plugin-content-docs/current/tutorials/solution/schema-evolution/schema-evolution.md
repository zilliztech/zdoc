---
title: "スキーマの進化 | Cloud"
slug: /schema-evolution
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "スキーマの進化では、既存のコレクションを再構築したり本番トラフィックを停止したりすることなく、フィールドを追加できます。ただし、フィールドを追加すると変更されるのはコレクションのスキーマのみです。既存のエンティティには新しいフィールドの値が自動的に付与されません。一方、移行中は、新規エンティティや更新されたエンティティが引き続き到着する可能性があります。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-schema-evolution
sidebar_label: "スキーマの進化"
sidebar_position: 2
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/schema-evolution/source.md"

---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
import DocCardList from '@theme/DocCardList';

# スキーマの進化

スキーマの進化では、既存のコレクションを再構築したり本番トラフィックを停止したりすることなく、フィールドを追加できます。ただし、フィールドを追加すると変更されるのはコレクションのスキーマのみです。既存のエンティティには新しいフィールドの値が自動的に付与されません。一方、移行中は、新規エンティティや更新されたエンティティが引き続き到着する可能性があります。

この記事では、スキーマの進化の一般的な手順を説明します。

## ワークフローを理解する\{#understand-the-workflow}

稼働中のコレクションのスキーマを安全に進化させるには、次の連携した一連の手順に従います。

![OQbQwegIUhOoBXbDgfAcMfw0n5e](https://zdoc-images.s3.us-west-2.amazonaws.com/OQbQwegIUhOoBXbDgfAcMfw0n5e.png)

上記のシーケンスに示すとおり、移行フローの全体は次のとおりです。

1. **[読み取り側と書き込み側を準備する](./schema-evolution#step-1-prepare-readers-and-writers).**

    アプリケーションが新しいフィールドの書き込みと読み取りに対応できることを確認します。

1. **[新しいフィールドを追加する](./schema-evolution#step-2-add-the-new-fields).**

    必要なフィールドでコレクションのスキーマを拡張します。

1. **[書き込みを切り替える](./schema-evolution#step-3-switch-writes).**

    新規および更新されたすべてのエンティティに新しいフィールドを設定します。

1. **[既存のエンティティをバックフィルする](./schema-evolution#step-4-backfill-existing-entities).**

    履歴データに新しいフィールドを設定します。

1. **[移行を検証する](./schema-evolution#step-5-validate-migration).**

    履歴エンティティと新しく書き込まれたエンティティの両方に、期待される値が含まれていることを確認します。

1. **[読み取りを切り替える](./schema-evolution#step-6-switch-reads).**

    本番の読み取りで新しいフィールドの使用を開始します。

順序は重要です。バックフィルを開始する前にアプリケーションの書き込みを切り替えることで、移行中に作成または更新されたエンティティに新しいフィールドの値がすでに含まれるようにします。バックフィルの完了後、読み取りを新しいフィールドに切り替える前に、履歴データと新しく書き込まれたデータの両方を検証します。

## 事前準備\{#before-you-start}

稼働中のコレクションのスキーマを進化させる前に、次の条件を満たしていることを確認してください。

- アプリケーションを更新して、新しいフィールドの読み取りと書き込みを行えること。

- 既存のエンティティの新しいフィールドを設定するために必要なソースデータが利用可能であること。

- 各ソースレコードをプライマリキーによって既存のエンティティと照合できること。

- 移行が検証されるまで、既存のフィールドが利用可能なままであること。

## ステップ 1: 読み取り側と書き込み側を準備する\{#step-1-prepare-readers-and-writers}

コレクションのスキーマを変更する前に、アプリケーションが新しいフィールドを読み取り、書き込みできるように準備します。これらの変更は構成または機能フラグで制御した状態でデプロイしますが、新しいフィールドがコレクションに追加されるまでは無効にしておきます。

たとえば、`category` フィールドを追加することを計画しているとします。新しいスキーマが有効になったときにフィールドを含めるように、書き込み側を準備できます。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"}]}>
<TabItem value='python'>

```python
# Pseudocode
def build_entity(document, use_new_schema=False):
    entity = {
        "id": document["id"],
        "text": document["text"],
        "embedding": document["embedding"],
    }

    if use_new_schema:
        entity["category"] = document["category"]

    return entity
```

</TabItem>

<TabItem value='java'>

```java
private static JsonObject buildEntity(JsonObject document, boolean useNewSchema) {
    JsonObject entity = new JsonObject();
    entity.add("id", document.get("id"));
    entity.add("text", document.get("text"));
    entity.add("embedding", document.get("embedding"));

    if (useNewSchema) {
        entity.add("category", document.get("category"));
    }

    return entity;
}
```

</TabItem>

<TabItem value='go'>

```go
func buildEntity(document map[string]any, useNewSchema bool) map[string]any {
    entity := map[string]any{
        "id":        document["id"],
        "text":      document["text"],
        "embedding": document["embedding"],
    }

    if useNewSchema {
        entity["category"] = document["category"]
    }

    return entity
}
```

</TabItem>

<TabItem value='rust'>

```rust
fn build_entity(document: serde_json::Value, use_new_schema: bool) -> serde_json::Value {
    let mut entity = serde_json::Map::new();
    entity.insert("id".into(), document["id"].clone());
    entity.insert("text".into(), document["text"].clone());
    entity.insert("embedding".into(), document["embedding"].clone());

    if use_new_schema {
        entity.insert("category".into(), document["category"].clone());
    }

    serde_json::Value::Object(entity)
}
```

</TabItem>

<TabItem value='c++'>

```c++
milvus::EntityRow buildEntity(const milvus::EntityRow& document, bool useNewSchema) {
    milvus::EntityRow entity;
    entity["id"] = document.at("id");
    entity["text"] = document.at("text");
    entity["embedding"] = document.at("embedding");

    if (useNewSchema) {
        entity["category"] = document.at("category");
    }

    return entity;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
function buildEntity(document, useNewSchema) {
    const entity = {
        id: document.id,
        text: document.text,
        embedding: document.embedding,
    };

    if (useNewSchema) {
        entity.category = document.category;
    }

    return entity;
}
```

</TabItem>

<TabItem value='csharp'>

```csharp
Dictionary<string, object?> buildEntity(Dictionary<string, object?> document, bool useNewSchema)
{
    var entity = new Dictionary<string, object?>
    {
        ["id"] = document["id"],
        ["text"] = document["text"],
        ["embedding"] = document["embedding"],
    };

    if (useNewSchema)
    {
        entity["category"] = document["category"];
    }

    return entity;
}
```

</TabItem>
</Tabs>

移行の検証後に新しいフィールドを利用できるように、読み取り側も同じ方法で準備します。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"}]}>
<TabItem value='python'>

```python
# Pseudocode
def get_output_fields(use_new_schema=False):
    fields = ["id", "text"]

    if use_new_schema:
        fields.append("category")

    return fields
```

</TabItem>

<TabItem value='java'>

```java
private static List<String> getOutputFields(boolean useNewSchema) {
    List<String> fields = new ArrayList<>(Arrays.asList("id", "text"));

    if (useNewSchema) {
        fields.add("category");
    }

    return fields;
}
```

</TabItem>

<TabItem value='go'>

```go
func getOutputFields(useNewSchema bool) []string {
    fields := []string{"id", "text"}

    if useNewSchema {
        fields = append(fields, "category")
    }

    return fields
}
```

</TabItem>

<TabItem value='rust'>

```rust
fn get_output_fields(use_new_schema: bool) -> Vec<&'static str> {
    let mut fields = vec!["id", "text"];

    if use_new_schema {
        fields.push("category");
    }

    fields
}
```

</TabItem>

<TabItem value='c++'>

```c++
std::vector<std::string> getOutputFields(bool useNewSchema) {
    std::vector<std::string> fields = {"id", "text"};

    if (useNewSchema) {
        fields.push_back("category");
    }

    return fields;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
function getOutputFields(useNewSchema) {
    const fields = ["id", "text"];

    if (useNewSchema) {
        fields.push("category");
    }

    return fields;
}
```

</TabItem>

<TabItem value='csharp'>

```csharp
List<string> getOutputFields(bool useNewSchema)
{
    var fields = new List<string> { "id", "text" };

    if (useNewSchema)
    {
        fields.Add("category");
    }

    return fields;
}
```

</TabItem>
</Tabs>

この段階では、両方のスイッチを無効にしておきます。新しいフィールドが追加されるまでは、本番の読み取りと書き込みで既存のスキーマを引き続き使用する必要があります。

## ステップ 2: 新しいフィールドを追加する\{#step-2-add-the-new-fields}

更新された読み取り側と書き込み側の準備ができたら、必要なフィールドを既存のコレクションのスキーマに追加します。この時点では、新しいアプリケーションパスを無効にしておきます。

たとえば、次のコードは NULL を許容する `category` フィールドを追加します。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
from pymilvus import DataType

client.add_collection_field(
    collection_name="documents",
    field_name="category",
    data_type=DataType.VARCHAR,
    max_length=64,
    nullable=True,
)
```

</TabItem>

<TabItem value='java'>

```java
import com.google.gson.JsonObject;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddCollectionFieldReq;
import io.milvus.v2.service.vector.request.InsertReq;
import java.util.Collections;
import com.google.gson.Gson;
import io.milvus.v2.service.vector.request.UpsertReq;
import io.milvus.v2.service.snapshot.request.CreateSnapshotReq;
import io.milvus.v2.service.snapshot.request.DescribeSnapshotReq;
import io.milvus.v2.service.snapshot.response.DescribeSnapshotResp;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.index.request.CreateIndexReq;
import io.milvus.v2.service.vector.request.QueryReq;
import io.milvus.v2.service.vector.response.QueryResp;

MilvusClientV2 client = new MilvusClientV2(ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build());

client.addCollectionField(AddCollectionFieldReq.builder()
        .collectionName("documents")
        .fieldName("category")
        .dataType(DataType.VarChar)
        .maxLength(64)
        .isNullable(true)
        .build());
```

</TabItem>

<TabItem value='go'>

```go
import (
    "context"
    "fmt"
    "github.com/milvus-io/milvus/client/v3/entity"
    "github.com/milvus-io/milvus/client/v3/milvusclient"
    "github.com/milvus-io/milvus/client/v3/index"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

client, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
    Address: "YOUR_CLUSTER_ENDPOINT",
    APIKey:  "YOUR_CLUSTER_TOKEN",
})
if err != nil {
    fmt.Println(err.Error())
    // handle error
}
defer client.Close(ctx)

err = client.AddCollectionField(ctx, milvusclient.NewAddCollectionFieldOption("documents",
    entity.NewField().
        WithName("category").
        WithDataType(entity.FieldTypeVarChar).
        WithMaxLength(64).
        WithNullable(true)))
if err != nil {
    fmt.Println(err.Error())
    // handle error
}
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;
use serde_json::json;

let config = ConnectConfig::new()
    .uri("YOUR_CLUSTER_ENDPOINT")
    .token("YOUR_CLUSTER_TOKEN");
let client = ClientV2::new(&config).await?;

client
    .add_collection_field(
        AddCollectionFieldRequest::builder()
            .collection_name("documents")
            .field(
                FieldSchema::new()
                    .name("category")
                    .data_type(DataType::VarChar)
                    .max_length(64)
                    .nullable(true),
            )
            .build()?,
    )
    .await?;
```

</TabItem>

<TabItem value='c++'>

```c++
#include <iostream>
#include <utility>
#include "milvus/MilvusClientV2.h"
#include <vector>
#include <string>

auto client = milvus::MilvusClientV2::Create();
auto status = client->Connect(milvus::ConnectParam("YOUR_CLUSTER_ENDPOINT").WithToken("YOUR_CLUSTER_TOKEN"));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

status = client->AddCollectionField(milvus::AddCollectionFieldRequest()
    .WithCollectionName("documents")
    .WithField(std::move(milvus::FieldSchema("category", milvus::DataType::VARCHAR).WithMaxLength(64).WithNullable(true))));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
import { MilvusClient, DataType } from "@zilliz/milvus2-sdk-node";

const client = new MilvusClient({ address: "YOUR_CLUSTER_ENDPOINT", token: "YOUR_CLUSTER_TOKEN" });

await client.addCollectionField({
    collection_name: "documents",
    field: {
        name: "category",
        data_type: DataType.VarChar,
        max_length: 64,
        nullable: true,
    },
});
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2;
using Milvus.Client.V2.Requests.Collection;
using Milvus.Client.V2.Types;
using Milvus.Client.V2.Requests.Dml;
using Milvus.Client.V2.Requests.Snapshot;
using Milvus.Client.V2.Responses.Snapshot;
using Milvus.Client.V2.Requests.Index;
using Milvus.Client.V2.Requests.Dql;
using Milvus.Client.V2.Responses.Dql;

MilvusClientV2 client = new(new ConnectConfig
{
    Uri = "YOUR_CLUSTER_ENDPOINT",
    Username = "root",
    Password = "Milvus"
});

await client.AddCollectionFieldAsync(new AddCollectionFieldReq
{
    CollectionName = "documents",
    Field = FieldSchema.CreateVarchar("category", 64, nullable: true)
});
```

</TabItem>

<TabItem value='bash'>

```bash
export CLUSTER_ENDPOINT="YOUR_CLUSTER_ENDPOINT"
export TOKEN="YOUR_CLUSTER_TOKEN"

curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/collections/fields/add" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
--header "Request-Timeout: 10" \
-d '{
    "collectionName": "documents",
    "schema": {
        "fieldName": "category",
        "dataType": "VarChar",
        "elementTypeParams": {
            "max_length": 64
        },
        "nullable": true
    }
}'
```

</TabItem>
</Tabs>

フィールドを追加すると変更されるのはコレクションのスキーマのみです。既存のエンティティは書き換えられず、移行の後半でフィールドに値が設定されるまで、新しいフィールドには `NULL` が入ります。

スキーマの変更が成功したら、新しく挿入または更新されたすべてのエンティティに新しいフィールドが設定されるように、アプリケーションの書き込みの切り替えに進みます。

## ステップ 3: 書き込みを切り替える\{#step-3-switch-writes}

新しいフィールドがコレクションのスキーマで利用可能になったら、更新された書き込み側を有効にして、すべての新規挿入と行全体の Upsert で新しいフィールドが設定されるようにします。

たとえば、先ほど準備した書き込み側のパスを有効にします。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
USE_NEW_SCHEMA = True

entity = build_entity(document, use_new_schema=USE_NEW_SCHEMA)

client.insert(
    collection_name="documents",
    data=[entity],
)
```

</TabItem>

<TabItem value='java'>

```java
boolean USE_NEW_SCHEMA = true;
JsonObject entity = buildEntity(document, USE_NEW_SCHEMA);

client.insert(InsertReq.builder()
        .collectionName("documents")
        .data(Collections.singletonList(entity))
        .build());
```

</TabItem>

<TabItem value='go'>

```go
useNewSchema := true
entity := buildEntity(document, useNewSchema)

_, err = client.Insert(ctx, milvusclient.NewRowBasedInsertOption("documents", entity))
if err != nil {
    fmt.Println(err.Error())
    // handle error
}
```

</TabItem>

<TabItem value='rust'>

```rust
let use_new_schema = true;
let entity = build_entity(document, use_new_schema);

client
    .insert(
        InsertRequest::builder()
            .collection_name("documents")
            .rows(vec![entity])
            .build()?,
    )
    .await?;
```

</TabItem>

<TabItem value='c++'>

```c++
bool USE_NEW_SCHEMA = true;
milvus::EntityRow entity = buildEntity(document, USE_NEW_SCHEMA);

milvus::InsertResponse insert_response;
milvus::InsertRequest insert_request;
insert_request.WithCollectionName("documents");
insert_request.WithRowsData({entity});
auto status = client->Insert(insert_request, insert_response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
const USE_NEW_SCHEMA = true;
const entity = buildEntity(document, USE_NEW_SCHEMA);

await client.insert({
    collection_name: "documents",
    data: [entity],
});
```

</TabItem>

<TabItem value='csharp'>

```csharp
bool USE_NEW_SCHEMA = true;
var entity = buildEntity(document, USE_NEW_SCHEMA);

await client.InsertAsync(new InsertReq
{
    CollectionName = "documents",
    RowsData = new[] { entity }
});
```

</TabItem>

<TabItem value='bash'>

```bash
export CLUSTER_ENDPOINT="YOUR_CLUSTER_ENDPOINT"
export TOKEN="YOUR_CLUSTER_TOKEN"

curl --request POST \\
--url "${CLUSTER_ENDPOINT}/v2/vectordb/entities/insert" \\
--header "Authorization: Bearer ${TOKEN}" \\
--header "Content-Type: application/json" \\
--header "Request-Timeout: 10" \\
-d '{
    "collectionName": "documents",
    "data": [
        {"id": 1001, "text": "sample text", "embedding": [0.1, 0.2, 0.3, 0.4], "category": "tutorial"}
    ]
}'
```

</TabItem>
</Tabs>

行全体の Upsert では、ペイロードにも新しいフィールドを含めます。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
client.upsert(
    collection_name="documents",
    data=[{
        "id": document["id"],
        "text": document["text"],
        "embedding": document["embedding"],
        "category": document["category"],
    }],
)
```

</TabItem>

<TabItem value='java'>

```java
JsonObject entity = new JsonObject();
entity.addProperty("id", 1001);
entity.addProperty("text", "example text");
entity.add("embedding", new Gson().toJsonTree(new float[]{0.3580376395471989f, -0.6023495712049978f, 0.18414012509913835f, -0.26286205330961354f, 0.9029438446296592f}));
entity.addProperty("category", "electronics");

client.upsert(UpsertReq.builder()
        .collectionName("documents")
        .data(Collections.singletonList(entity))
        .build());
```

</TabItem>

<TabItem value='go'>

```go
_, err = client.Upsert(ctx, milvusclient.NewRowBasedInsertOption("documents",
    map[string]any{
        "id":        int64(1001),
        "text":      "example text",
        "embedding": []float32{0.3580376395471989, -0.6023495712049978, 0.18414012509913835, -0.26286205330961354, 0.9029438446296592},
        "category":  "electronics",
    }))
if err != nil {
    fmt.Println(err.Error())
    // handle error
}
```

</TabItem>

<TabItem value='rust'>

```rust
let config = ConnectConfig::new()
    .uri("YOUR_CLUSTER_ENDPOINT")
    .token("YOUR_CLUSTER_TOKEN");
client
    .upsert(
        UpsertRequest::builder()
            .insert(
                InsertRequest::builder()
                    .collection_name("documents")
                    .rows(vec![
                        json!({
                            "id": 1001,
                            "text": "example text",
                            "embedding": [0.3580376395471989_f32, -0.6023495712049978_f32, 0.18414012509913835_f32, -0.26286205330961354_f32, 0.9029438446296592_f32],
                            "category": "electronics",
                        }),
                    ])
                    .build()?,
            )
            .build()?,
    )
    .await?;
```

</TabItem>

<TabItem value='c++'>

```c++
milvus::UpsertResponse upsertResponse;
status = client->Upsert(milvus::UpsertRequest()
    .WithCollectionName("documents")
    .AddRowData({{"id", 1001}, {"text", "example text"}, {"embedding", std::vector<float>{0.35803764F, -0.60234958F, 0.18414013F, -0.26286206F, 0.90294385F}}, {"category", "electronics"}}), upsertResponse);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
await client.upsert({
    collection_name: "documents",
    data: [{
        id: 1001,
        text: "example text",
        embedding: [0.3580376395471989, -0.6023495712049978, 0.18414012509913835, -0.26286205330961354, 0.9029438446296592],
        category: "electronics",
    }],
});
```

</TabItem>

<TabItem value='csharp'>

```csharp
await client.UpsertAsync(new UpsertReq
{
    CollectionName = "documents",
    RowsData =
    [
        new Dictionary<string, object?> { ["id"] = 1001L, ["text"] = "example text", ["embedding"] = new[] { 0.3580376395471989f, -0.6023495712049978f, 0.18414012509913835f, -0.26286205330961354f, 0.9029438446296592f }, ["category"] = "electronics" }
    ]
});
```

</TabItem>

<TabItem value='bash'>

```bash
export CLUSTER_ENDPOINT="YOUR_CLUSTER_ENDPOINT"
export TOKEN="YOUR_CLUSTER_TOKEN"

curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/entities/upsert" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
--header "Request-Timeout: 10" \
-d '{
    "collectionName": "documents",
    "data": [
        {
            "id": 1001,
            "text": "example text",
            "embedding": [0.3580376395471989, -0.6023495712049978, 0.18414012509913835, -0.26286205330961354, 0.9029438446296592],
            "category": "electronics"
        }
    ]
}'
```

</TabItem>
</Tabs>

バックフィルを開始する前に、書き込みの切り替えを完了します。これ以降、新しく挿入または更新されたエンティティには新しいフィールドの値がすでに含まれ、既存のエンティティにはバックフィルによって値が設定されます。この順序により、移行中に行われた書き込みがどちらのパスからも取りこぼされるギャップを防ぎます。

バックフィルが完了し、移行が検証されるまで、本番の読み取りでは既存のフィールドを使用し続けます。

## ステップ 4: 既存のエンティティをバックフィルする\{#step-4-backfill-existing-entities}

すべてのアプリケーションの書き込み側が新しいスキーマに切り替わったら、切り替え前に存在していたエンティティの新しいフィールドをバックフィルします。

プライマリキーと新しいフィールドに書き込む値を含むデータファイルを準備します。オンライン移行では、`coalesce` を使用して、アプリケーションによってすでに書き込まれた値を保持しつつ、履歴エンティティに不足している値を設定します。

Zilliz Cloud では、データバックフィルジョブを送信します。Zilliz Cloud は、コレクションスナップショット、Spark の実行、バックフィルのコミットをジョブの一部として管理します。

バックフィルを送信する前に、オプションで事前チェックを実行し、入力データとフィールドマッピングを検証できます。

次のスニペットは、データバックフィルジョブを送信する方法を示しています。入力の準備、データに対する事前チェックの実行、バックフィルモードの選択、バックフィルジョブの送信、ジョブの監視の詳細については、[データバックフィル](./data-backfill) を参照してください。

```bash
export API_KEY="xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"

curl --request POST \
    --url "https://api.cloud.zilliz.com/v2/projects/{projectId}/jobs/backfill" \
    --header "Authorization: Bearer ${API_KEY}" \
    --header "Idempotency-Key: schema-evolution-backfill-001" \
    --header "Content-Type: application/json" \
    --data '{
      "description": "Backfill category for existing documents",
      "clusterId": "in-xxxxxxxx",
      "dbName": "default",
      "collectionName": "documents",
      "fields": ["category"],
      "input": {
        "type": "volume",
        "volumeName": "migration-data",
        "path": "schema-evolution/category-backfill.parquet",
        "format": "parquet"
      },
      "columnMapping": {
        "source_id": "id",
        "source_category": "category"
      },
      "mode": "coalesce",
      "resourceSize": "SMALL",
      "timeoutSeconds": 3600
    }'
```

## ステップ 5: 移行を検証する\{#step-5-validate-migration}

バックフィルが完了したら、本番の読み取りを新しいフィールドに切り替える前に、新しいフィールドに正しい値が設定されていることを確認します。

まず、バックフィルで処理された履歴エンティティと、書き込み側の切り替え後に挿入または更新されたエンティティの両方を含む、代表的なエンティティのセットをクエリします。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
results = client.query(
    collection_name="documents",
    filter="id in [1001, 1002, 1003]",
    output_fields=["id", "category"],
)

for result in results:
    print(result)
```

</TabItem>

<TabItem value='java'>

```java
QueryResp queryResp = client.query(QueryReq.builder()
        .collectionName("documents")
        .filter("id in [1001, 1002, 1003]")
        .outputFields(Arrays.asList("id", "category"))
        .build());

for (QueryResp.QueryResult result : queryResp.getQueryResults()) {
    System.out.println(result.getEntity());
}
```

</TabItem>

<TabItem value='go'>

```go
results, err := client.Query(ctx, milvusclient.NewQueryOption("documents").
    WithFilter("id in [1001, 1002, 1003]").
    WithOutputFields("id", "category"))
if err != nil {
    fmt.Println(err.Error())
    // handle error
}
```

</TabItem>

<TabItem value='rust'>

```rust
let config = ConnectConfig::new()
    .uri("YOUR_CLUSTER_ENDPOINT")
    .token("YOUR_CLUSTER_TOKEN");
let results = client
    .query(
        QueryRequest::builder()
            .collection_name("documents")
            .filter("id in [1001, 1002, 1003]")
            .output_fields(["id", "category"])
            .build()?,
    )
    .await?;
```

</TabItem>

<TabItem value='c++'>

```c++
milvus::QueryResponse queryResponse;
status = client->Query(milvus::QueryRequest()
    .WithCollectionName("documents")
    .WithFilter("id in [1001, 1002, 1003]")
    .WithOutputFields({"id", "category"}), queryResponse);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
const results = await client.query({
    collection_name: "documents",
    filter: "id in [1001, 1002, 1003]",
    output_fields: ["id", "category"],
});
```

</TabItem>

<TabItem value='csharp'>

```csharp
QueryResp results = await client.QueryAsync(new QueryReq
{
    CollectionName = "documents",
    Expression = "id in [1001, 1002, 1003]",
    Parameters = new QueryParameters { OutputFields = { "id", "category" } }
});
```

</TabItem>

<TabItem value='bash'>

```bash
export CLUSTER_ENDPOINT="YOUR_CLUSTER_ENDPOINT"
export TOKEN="YOUR_CLUSTER_TOKEN"

curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/entities/query" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
--header "Request-Timeout: 10" \
-d '{
    "collectionName": "documents",
    "filter": "id in [1001, 1002, 1003]",
    "outputFields": ["id", "category"]
}'
```

</TabItem>
</Tabs>

次の点を確認します。

- 履歴エンティティの新しいフィールドに、期待される値が含まれていることを確認します。

- 書き込み側の切り替え後に書き込まれたエンティティにも、有効な値が含まれていることを確認します。

- 提供する予定のデータに、予期しない `NULL` 値や不一致が残っていないことを確認します。

大規模なコレクションでは、少数のサンプルエンティティだけに依存するのではなく、全体的なカバレッジと、代表的なデータセグメントまたはアプリケーションコホートの両方を検証します。

新しいフィールドがアプリケーションの要件を満たしてから、本番の読み取りの切り替えに進みます。

## ステップ 6: 読み取りを切り替える\{#step-6-switch-reads}

移行が検証されたら、アプリケーションの読み取り側を更新して新しいフィールドを使用するようにします。

たとえば、先ほど準備した読み取り側のパスを有効にします。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
USE_NEW_SCHEMA = True

results = client.query(
    collection_name="documents",
    filter="id in [1001, 1002, 1003]",
    output_fields=get_output_fields(use_new_schema=USE_NEW_SCHEMA),
)
```

</TabItem>

<TabItem value='java'>

```java
boolean USE_NEW_SCHEMA = true;

QueryResp queryResp = client.query(QueryReq.builder()
        .collectionName("documents")
        .filter("id in [1001, 1002, 1003]")
        .outputFields(getOutputFields(USE_NEW_SCHEMA))
        .build());

for (QueryResp.QueryResult result : queryResp.getQueryResults()) {
    System.out.println(result.getEntity());
}
```

</TabItem>

<TabItem value='go'>

```go
useNewSchema := true

results, err := client.Query(ctx, milvusclient.NewQueryOption("documents").
    WithFilter("id in [1001, 1002, 1003]").
    WithOutputFields(getOutputFields(useNewSchema)...))
if err != nil {
    fmt.Println(err.Error())
    // handle error
}
```

</TabItem>

<TabItem value='rust'>

```rust
let use_new_schema = true;

let results = client
    .query(
        QueryRequest::builder()
            .collection_name("documents")
            .filter("id in [1001, 1002, 1003]")
            .output_fields(get_output_fields(use_new_schema))
            .build()?,
    )
    .await?;
```

</TabItem>

<TabItem value='c++'>

```c++
bool USE_NEW_SCHEMA = true;

milvus::QueryResponse queryResponse;
auto status = client->Query(milvus::QueryRequest()
    .WithCollectionName("documents")
    .WithFilter("id in [1001, 1002, 1003]")
    .WithOutputFields(getOutputFields(USE_NEW_SCHEMA)), queryResponse);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
const USE_NEW_SCHEMA = true;

const results = await client.query({
    collection_name: "documents",
    filter: "id in [1001, 1002, 1003]",
    output_fields: getOutputFields(USE_NEW_SCHEMA),
});
```

</TabItem>

<TabItem value='csharp'>

```csharp
bool USE_NEW_SCHEMA = true;
QueryParameters parameters = new QueryParameters();
foreach (var field in getOutputFields(USE_NEW_SCHEMA))
{
    parameters.OutputFields.Add(field);
}

QueryResp results = await client.QueryAsync(new QueryReq
{
    CollectionName = "documents",
    Expression = "id in [1001, 1002, 1003]",
    Parameters = parameters
});
```

</TabItem>

<TabItem value='bash'>

```bash
export CLUSTER_ENDPOINT="YOUR_CLUSTER_ENDPOINT"
export TOKEN="YOUR_CLUSTER_TOKEN"

curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/entities/query" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
--header "Request-Timeout: 10" \
-d '{
    "collectionName": "documents",
    "filter": "id in [1001, 1002, 1003]",
    "outputFields": ["id", "text", "category"]
}'
```

</TabItem>
</Tabs>

新しいフィールドによって検索動作が変わる場合（たとえば、新しいベクトルフィールドを別の埋め込みモデルで使用する場合）は、クエリモデル、対象フィールド、関連する検索構成を含め、読み取りパス全体をまとめて切り替えます。

可能な場合は変更を段階的に展開し、ロールバック期間が終了するまで以前の読み取りパスを利用可能なままにします。

## 障害処理とロールバック\{#failure-handling-and-rollback}

移行が検証され、ロールバック期間が終了するまで、既存のフィールドと読み取りパスを利用可能なままにします。問題が発生した場合は、移行の進行を停止し、現在の段階から復旧します。

| **段階** | **推奨される対応** |
| --- | --- |
| 書き込みの切り替えに失敗 | 本番の読み取りは既存のフィールドのままにし、バックフィルを開始する前に書き込み側の展開を完了します。 |
| 事前チェックに失敗 | バックフィルを開始しません。ステージングされたデータまたは構成を修正してから、事前チェックを再実行します。 |
| バックフィルに失敗 | 本番の読み取りは既存のフィールドのままにし、問題を修正してバックフィルを再試行します。 |
| 検証に失敗 | 読み取りを切り替えません。欠落した値、古い値、誤った値を修正してから、もう一度検証します。 |
| 新しい読み取りパスでリグレッションが発生 | 新しいフィールドとバックフィル済みデータを維持したまま、本番の読み取りを既存のフィールドに戻します。 |
| 移行に成功 | 合意されたロールバック期間の間、既存のフィールドを維持します。新しいパスが安定し続けた後にのみ、古いフィールド、インデックス、またはアプリケーションロジックを削除します。 |

検索動作を変更する移行（たとえば、新しい埋め込みモデルや検索表現への移行）では、可能な場合、読み取りを段階的に展開します。

バックフィルに失敗した場合、通常はデータのロールバックは不要です。本番の読み取りが引き続き既存のフィールドを使用しているためです。主なロールバックポイントは読み取りを切り替えた後であり、その場合の最も安全な復旧方法は、通常、新しいデータを削除するのではなく、トラフィックを古いフィールドに戻すことです。

## 次のステップ\{#next-steps}

このワークフローを、より具体的なスキーマの進化のシナリオの基礎として使用します。次のランブックでは、ベクトル検索アプリケーションで一般的な変更に同じ移行シーケンスを適用します。




<DocCardList />
