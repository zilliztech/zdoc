---
title: "Lake-Search への接続 | BYOC"
slug: /connect-for-lake-search
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Lake-Search で Search を実行する場合、または Lake-Search クラスターのコンピューティングでクエリワークロードを実行する場合は、プロジェクトエンドポイントを使用します。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-connect-for-lake-search
sidebar_label: "Lake-Search への接続"
sidebar_position: 54
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/connect-for-lake-search/source.md"

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Lake-Search への接続

Lake-Search で Search を実行する場合、または Lake-Search クラスターのコンピューティングでクエリワークロードを実行する場合は、プロジェクトエンドポイントを使用します。

<Admonition type="info" title="Note">

このページでは、Lake-Search で Search を実行するためのプロジェクトエンドポイントへの接続方法について説明します。Free、Serverless、Dedicated ベクトルデータベースに接続する場合は、[Serving クラスターへの接続](./connect-to-clusters) を参照してください。

</Admonition>

## エンドポイント形式\{#endpoint-format}

| エンドポイントタイプ | エンドポイントのパターン | 用途 |
| --- | --- | --- |
| プロジェクトエンドポイント | `https://{project-id}.{region}.api.zillizcloud.com` | Lake-Search クラスターを介して、データのインポート、バッチ検索、クエリ、取得、検索、ハイブリッド検索を実行する場合に使用します。 |

## 事前準備\{#before-you-begin}

- Zilliz Cloud コンソールからプロジェクトエンドポイントを取得すること。

- 検索ワークロードにコンピューティングリソースを提供する Lake-Search クラスター ID を取得すること。

- プロジェクトと対象データに十分な権限を持つ API キーを作成すること。

- ユースケースに適した Milvus SDK をインストールすること。詳細は、[SDK のインストール](./install-sdks) を参照してください。

## プロジェクトエンドポイントに接続する\{#connect-to-a-project-endpoint}

プロジェクトエンドポイントを使用して `MilvusClient` を作成し、リクエストを処理する Lake-Search クラスターを指定します。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
from pymilvus import MilvusClient

client = MilvusClient(
    uri="https://{project-id}.{region}.api.zillizcloud.com",
    token="YOUR_API_KEY",
)
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.client.MilvusClientV2Session;
import io.milvus.v2.service.vector.request.SearchReq;
import io.milvus.v2.service.vector.request.data.FloatVec;
import io.milvus.v2.service.vector.response.SearchResp;
import java.util.Arrays;
import java.util.Collections;

ConnectConfig connectConfig = ConnectConfig.builder()
    .uri("https://{project-id}.{region}.api.zillizcloud.com")
    .token("YOUR_API_KEY")
    .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);
```

</TabItem>

<TabItem value='go'>

```go
// Note: The Go SDK does not support project-endpoint connections with
// Lake-Search cluster routing as of client/v3.0.0. Use a serving-cluster
// endpoint with the Go SDK instead.
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;

let config = ConnectConfig::new()
    .uri("https://{project-id}.{region}.api.zillizcloud.com")
    .token("YOUR_API_KEY");
let client = ClientV2::new(&config).await?;
```

</TabItem>

<TabItem value='c++'>

```c++
#include <iostream>
#include "milvus/MilvusClientV2.h"
#include <vector>

auto client = milvus::MilvusClientV2::Create();
auto status = client->Connect(milvus::ConnectParam("https://{project-id}.{region}.api.zillizcloud.com").WithToken("YOUR_API_KEY"));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
import { MilvusClient } from "@zilliz/milvus2-sdk-node";

const client = new MilvusClient({
  address: "https://{project-id}.{region}.api.zillizcloud.com",
  token: "YOUR_API_KEY",
});
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2;
using Milvus.Client.V2.Types;

// Note: milvus-sdk-csharp does not support project-endpoint connections with
// Lake-Search cluster routing as of v3.0.0. Use a serving-cluster endpoint with
// the C# SDK instead.
```

</TabItem>

<TabItem value='bash'>

```bash
# Note: The RESTful API does not expose Lake-Search cluster routing.
# Connect to the project endpoint with the /v2/vectordb/* endpoints directly.
```

</TabItem>
</Tabs>

## 検索セッションを作成する\{#create-a-search-session}

セッションオブジェクトを使用して、操作を Lake-Search クラスターに関連付けます。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
session = client.session(cluster_id="inxx-xxxxxxxxxxxxxxx")
```

</TabItem>

<TabItem value='java'>

```java
MilvusClientV2Session session = client.session("inxx-xxxxxxxxxxxxxxx");
```

</TabItem>

<TabItem value='go'>

```go
// Note: Not yet supported in the Go SDK as of client/v3.0.0.
```

</TabItem>

<TabItem value='rust'>

```rust
let session = client.session("inxx-xxxxxxxxxxxxxxx")?;
```

</TabItem>

<TabItem value='c++'>

```c++
milvus::MilvusClientV2SessionPtr session;
status = client->Session("inxx-xxxxxxxxxxxxxxx", session);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
const session = client.session("inxx-xxxxxxxxxxxxxxx");
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2;

// Note: session-based connections are not yet supported in milvus-sdk-csharp as of v3.0.0.
```

</TabItem>

<TabItem value='bash'>

```bash
# Note: REST does not expose session objects or Lake-Search cluster routing.
```

</TabItem>
</Tabs>

続いて、セッションを使用して、`query`、`get`、`search`、`hybrid_search` などの DQL 操作を実行します。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
results = session.search(
    collection_name="my_collection",
    data=[[0.1, 0.2, 0.3, 0.4]],
    anns_field="vector",
    limit=10,
)

print(results)
```

</TabItem>

<TabItem value='java'>

```java
SearchReq searchReq = SearchReq.builder()
    .collectionName("my_collection")
    .data(Collections.singletonList(new FloatVec(Arrays.asList(0.1f, 0.2f, 0.3f, 0.4f))))
    .annsField("vector")
    .topK(10)
    .build();

SearchResp results = session.search(searchReq);
System.out.println(results.getSearchResults());
```

</TabItem>

<TabItem value='go'>

```go
// Note: Not yet supported in the Go SDK as of client/v3.0.0.
```

</TabItem>

<TabItem value='rust'>

```rust
let results = session
    .search(SearchRequest::builder()
        .collection_name("my_collection")
        .vector_field("vector")
        .vectors(SearchVectors::Float(vec![vec![0.1, 0.2, 0.3, 0.4]]))
        .limit(10)
        .build()?)
    .await?;

println!("{results:?}");
```

</TabItem>

<TabItem value='c++'>

```c++
milvus::SearchRequest request;
request.WithCollectionName("my_collection").WithLimit(10).WithAnnsField("vector");
request.AddFloatVector(std::vector<float>{0.1f, 0.2f, 0.3f, 0.4f});

milvus::SearchResponse response;
status = session->Search(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
const results = await session.search({
  collection_name: "my_collection",
  vector: [0.1, 0.2, 0.3, 0.4],
  anns_field: "vector",
  limit: 10,
});

console.log(results);
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2;

// Note: session-based connections are not yet supported in milvus-sdk-csharp as of v3.0.0.
```

</TabItem>

<TabItem value='bash'>

```bash
# Note: REST does not expose session objects or Lake-Search cluster routing.
# Search an Lake-Search cluster via the /v2/vectordb/search endpoint on the project endpoint.
```

</TabItem>
</Tabs>

## 認証\{#authentication}

プロジェクトエンドポイントに接続する場合は、認証トークンとして有効な API キーを使用します。

`username:password` 形式のクラスター認証情報は、ベクトルデータベースエンドポイント用です。プロジェクトエンドポイントを介して Lake-Search で Search を実行する場合は、必要なプロジェクト権限を持つ API キーを使用します。

## この接続を使用する場合\{#when-to-use-this-connection}

バッチ処理、調査、検証、実験、および常時稼働のサービス提供よりも Lake-Search の方が適しているその他のワークロードには、プロジェクトエンドポイントを使用します。

コレクション API の全機能と、常時稼働の低レイテンシ提供を必要とする本番アプリケーションでは、代わりに Free、Serverless、Dedicated ベクトルデータベースに接続してください。ベクトルデータベースのエンドポイント形式と接続例については、[Serving クラスターへの接続](./connect-to-clusters) を参照してください。
