---
title: "Connect to Clusters | BYOC"
slug: /connect-to-clusters
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Use a Dedicated cluster endpoint when your application needs the full Collection API, including schema management, insert, upsert, delete, search, query, and hybrid search. | BYOC"
type: origin
displayed_sidebar: default
token: cloud-connect-to-clusters
sidebar_label: "Connect to Clusters"
sidebar_position: 63
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/connect-to-clusters/source.md"

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Connect to Clusters

Use a Dedicated cluster endpoint when your application needs the full Collection API, including schema management, insert, upsert, delete, search, query, and hybrid search.

<Admonition type="info" title="Note">

This page demonstrates how to connect to a Dedicated vector database. To connect to a Free or Serverless cluster, see [Free & Serverless Clusters](./free-and-serverless-clusters). For Lake-Search over a project endpoint, see [Connect for Search in Lake-Search](./connect-for-lake-search).

</Admonition>

## Endpoint formats\{#endpoint-formats}

| Cluster type | Endpoint pattern | Notes |
| --- | --- | --- |
| Dedicated | `https://{cluster-id}.{region}.vectordb.zillizcloud.com:19530` | Dedicated clusters use the real-time serving endpoint with port `19530`. |

## Before you begin\{#before-you-begin}

Before connecting to a Dedicated cluster, ensure that:



- You have deployed a BYOC project. For details, see

    - [Deploy BYOC on AWS](./deploy-byoc-aws)

    - [Deploy BYOC-I on AWS](./deploy-byoc-i-aws)

    - [Deploy BYOC on GCP](./deploy-byoc-gcp)

    - [Deploy BYOC-I on Microsoft Azure](./deploy-byoc-i-azure)

- You have completed the network configurations between your application and the clusters in the BYOC project. For details, refer to [Prepare for Cluster Connection](./prepare-for-cluster-connection).

- You have created a cluster.


- You have installed a Milvus SDK for your use case. For details, refer to [Install SDKs](./install-sdks).

- You have the cluster public endpoint.

- You have an authentication token. This can be an API key with access to the target cluster or a cluster credential in `username:password` format.

You can obtain the cluster public endpoint from the Zilliz Cloud console. Navigate to the **Cluster Details** page of the target cluster. On the **Connect** card, copy the cluster public endpoint.



For production applications, use an API key associated with a [service account](/docs/byoc/manage-service-accounts) that has the access required for the target cluster. Create and save the key as described in [API Keys](/docs/byoc/manage-api-keys). For BYOC, use cluster credentials in `username:password` format for cluster data operations.


<Admonition type="info" title="Note">

If you use RESTful APIs instead of SDKs, a continuous connection is not established because HTTP follows a request-response communication model.

</Admonition>

## Install SDKs\{#install-sdks}

Install the SDK for your application language.

```bash
pip install pymilvus
```

For Java, Node.js, and Go projects, install the corresponding Milvus SDK in your project before using the examples below.

## Connect to a Dedicated cluster\{#connect-to-a-dedicated-cluster}

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
from pymilvus import MilvusClient

CLUSTER_ENDPOINT = "YOUR_CLUSTER_ENDPOINT"
TOKEN = "YOUR_CLUSTER_TOKEN"

client = MilvusClient(
    uri=CLUSTER_ENDPOINT,
    token=TOKEN,
)
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.client.ConnectConfig;

String CLUSTER_ENDPOINT = "YOUR_CLUSTER_ENDPOINT";
String TOKEN = "YOUR_CLUSTER_TOKEN";

ConnectConfig connectConfig = ConnectConfig.builder()
    .uri(CLUSTER_ENDPOINT)
    .token(TOKEN)
    .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);
```

</TabItem>

<TabItem value='go'>

```go
import (
    "context"

    "github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx := context.Background()

client, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
    Address: "YOUR_CLUSTER_ENDPOINT",
    APIKey:  "YOUR_CLUSTER_TOKEN",
})
if err != nil {
    // handle error
}
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;

let config = ConnectConfig::new()
    .uri("YOUR_CLUSTER_ENDPOINT")
    .token("YOUR_CLUSTER_TOKEN");
let client = ClientV2::new(&config).await?;
```

</TabItem>

<TabItem value='c++'>

```c++
#include <iostream>
#include "milvus/MilvusClientV2.h"

auto client = milvus::MilvusClientV2::Create();
auto status = client->Connect(milvus::ConnectParam("YOUR_CLUSTER_ENDPOINT").WithToken("YOUR_CLUSTER_TOKEN"));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
import { MilvusClient } from "@zilliz/milvus2-sdk-node";

const address = "YOUR_CLUSTER_ENDPOINT";
const token = "YOUR_CLUSTER_TOKEN";

const client = new MilvusClient({ address, token });
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2;
using Milvus.Client.V2.Types;

const string CLUSTER_ENDPOINT = "YOUR_CLUSTER_ENDPOINT";
const string TOKEN = "YOUR_CLUSTER_TOKEN";

MilvusClientV2 client = new(new ConnectConfig
{
    Uri = CLUSTER_ENDPOINT,
    ApiKey = TOKEN
});
```

</TabItem>

<TabItem value='bash'>

```bash
curl --request POST \
  --url "YOUR_CLUSTER_ENDPOINT/v2/vectordb/collections/list" \
  --header "Authorization: Bearer YOUR_CLUSTER_TOKEN" \
  --header "Content-Type: application/json" \
  --data '{"dbName": "default"}'
```

</TabItem>
</Tabs>

## Verify the connection\{#verify-the-connection}

After connecting with an SDK, run a lightweight operation such as listing collections.

```python
collections = client.list_collections()
print(collections)
```

## Next steps\{#next-steps}

Once connected, use the same client instance to create collections, load data, and run real-time search or query operations against the Dedicated cluster.

For Free or Serverless vector databases, see [Free & Serverless Clusters](./free-and-serverless-clusters). For Lake-Search through a project endpoint, see [Connect for Search in Lake-Search](./connect-for-lake-search).
