---
title: "Free & Serverless Clusters | Cloud"
slug: /free-and-serverless-clusters
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Free and Serverless clusters are vector databases. Use this page for the basic lifecycle create, connect, and manage. | Cloud"
type: origin
displayed_sidebar: default
token: cloud-free-and-serverless-clusters
sidebar_label: "Free & Serverless Clusters"
sidebar_position: 4
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/free-and-serverless-clusters/source.md"

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Free & Serverless Clusters

Free and Serverless clusters are vector databases. Use this page for the basic lifecycle: create, connect, and manage.

<Admonition type="info" title="Note">

For Dedicated clusters, see [Dedicated Cluster](./manage-cluster). For Search in Lake-Search through a project endpoint, see [Connect for Search in Lake-Search](./connect-for-lake-search).

</Admonition>

## Create\{#create}

Before creating a Free or Serverless cluster, make sure you have registered with Zilliz Cloud and have ownership of the organization or project where the cluster will be created.

<Admonition type="info" title="Note">

Each organization can have only one Free cluster. For additional vector databases, use Serverless or Dedicated.

The Milvus version of Free and Serverless clusters is managed by Zilliz Cloud and cannot be selected during creation.

</Admonition>

You can create a Free or Serverless cluster from the Zilliz Cloud console. When the cluster status changes to **Running**, the cluster is ready. Save the cluster credentials shown during creation because the password is shown only once.

You can also create clusters through the RESTful API.

### Create a Free cluster\{#create-a-free-cluster}

```bash
curl --request POST \
     --url "https://api.cloud.zilliz.com/v2/clusters/createFree" \
     --header "Authorization: Bearer ${API_KEY}" \
     --header "Accept: application/json" \
     --header "Content-Type: application/json" \
     --data-raw '{
        "clusterName": "cluster-free",
        "projectId": "proj-xxxxxxxxxxxxxxxxxxxxxx",
        "regionId": "gcp-us-west1"
    }'
```

### Create a Serverless cluster\{#create-a-serverless-cluster}

```bash
curl --request POST \
     --url "https://api.cloud.zilliz.com/v2/clusters/createServerless" \
     --header "Authorization: Bearer ${API_KEY}" \
     --header "Accept: application/json" \
     --header "Content-Type: application/json" \
     --data-raw '{
        "clusterName": "cluster-serverless",
        "projectId": "proj-xxxxxxxxxxxxxxxxxxxxxxx",
        "regionId": "gcp-us-west1"
    }'
```

| Parameter | Description |
| --- | --- |
| `API_KEY` | API key used to authenticate control-plane API requests. |
| `clusterName` | Name of the cluster to create. |
| `projectId` | ID of the project where the cluster will be created. |
| `regionId` | ID of the cloud region where the cluster will be created. |

## Connect\{#connect}

Free and Serverless clusters use the following serving endpoint pattern:

```bash
https://{cluster-id}.serverless.{region}.cloud.zilliz.com
```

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
    panic(err)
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

using var client = new MilvusClientV2(new ConnectConfig
{
    Uri = CLUSTER_ENDPOINT,
    ApiKey = TOKEN
});
await client.ConnectAsync();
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

To verify the connection, run a lightweight operation such as listing collections.

```python
collections = client.list_collections()
print(collections)
```

## Manage\{#manage}

You can manage Free and Serverless clusters from the cluster details page.

| Operation | Free cluster | Serverless cluster |
| --- | --- | --- |
| Rename | Supported. | Supported. |
| Resume | Free clusters are automatically suspended after 7 consecutive days of inactivity and can be resumed at any time. | Serverless clusters do not support suspend and resume operations. |
| Upgrade deployment option | Can be upgraded to Serverless or Dedicated. Free to Dedicated creates a new Dedicated cluster and migrates data from the Free cluster. | Can be upgraded to Dedicated. Serverless to Dedicated creates a new Dedicated cluster and migrates data from the Serverless cluster. |
| Drop | Supported. Free clusters cannot be restored from the recycle bin after deletion. | Supported. |

When an upgrade creates a new Dedicated cluster, remember to update the cluster endpoint in your application code.

<Admonition type="info" title="Note">

When you upgrade a Free or Serverless cluster running Milvus 3.0 to Dedicated, the new Dedicated cluster automatically uses Milvus 3.0. You do not need to select a Milvus version.

</Admonition>

## Drop\{#drop}

To drop a cluster programmatically, call the drop cluster API with the cluster ID.

```bash
curl --request POST \
     --url "https://api.cloud.zilliz.com/v2/clusters/${CLUSTER_ID}/drop" \
     --header "Authorization: Bearer ${API_KEY}" \
     --header "Accept: application/json" \
     --header "Content-Type: application/json"
```
