---
title: "Free 和 Serverless 集群 | Cloud"
slug: /free-and-serverless-clusters
sidebar_label: "Free 和 Serverless 集群"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "本文介绍集群的基本生命周期：创建、连接和管理。 | Cloud"
type: origin
token: zh-free-and-serverless-clusters
sidebar_position: 7
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/free-and-serverless-clusters/source.md"
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Free 和 Serverless 集群

本文介绍集群的基本生命周期：创建、连接和管理。

<Admonition type="info" title="说明">

有关 Dedicated 集群，请参阅 [Dedicated 集群](./create-cluster)。有关通过项目 Endpoint 使用 Search in Lake-Search，请参阅[连接湖检索型](./connect-for-lake-search)。

</Admonition>

## 创建\{#create}

创建 Free 或 Serverless 集群之前，请确保您已注册 Zilliz Cloud，并拥有待创建集群所在组织或项目的所有权。

<Admonition type="info" title="说明">

每个组织只能拥有一个 Free 集群。如需更多向量数据库，请使用 Serverless 或 Dedicated 集群。

Free 和 Serverless 集群的 Milvus 版本由 Zilliz Cloud 管理，创建时无法选择。

</Admonition>

您可以在 Zilliz Cloud 控制台中创建 Free 或 Serverless 集群。当集群状态变为**运行中**时，集群即可使用。请保存创建时显示的集群凭据，因为密码只会显示一次。

您也可以通过 RESTful API 创建集群。

### 创建 Free 集群\{#create-a-free-cluster}

```bash
curl --request POST \
     --url "https://api.cloud.zilliz.com.cn/v2/clusters/createFree" \
     --header "Authorization: Bearer ${API_KEY}" \
     --header "Accept: application/json" \
     --header "Content-Type: application/json" \
     --data-raw '{
        "clusterName": "cluster-free",
        "projectId": "proj-xxxxxxxxxxxxxxxxxxxxxx",
        "regionId": "ali-cn-hangzhou"
    }'
```

### 创建 Serverless 集群\{#create-a-serverless-cluster}

```bash
curl --request POST \
     --url "https://api.cloud.zilliz.com.cn/v2/clusters/createServerless" \
     --header "Authorization: Bearer ${API_KEY}" \
     --header "Accept: application/json" \
     --header "Content-Type: application/json" \
     --data-raw '{
        "clusterName": "cluster-serverless",
        "projectId": "proj-xxxxxxxxxxxxxxxxxxxxxxx",
        "regionId": "ali-cn-hangzhou"
    }'
```

| 参数 | 说明 |
| --- | --- |
| `API_KEY` | 用于验证控制面 API 请求的 API 密钥。 |
| `clusterName` | 要创建的集群的名称。 |
| `projectId` | 待创建集群所在项目的 ID。 |
| `regionId` | 待创建集群所在云区域的 ID。 |

## 连接\{#connect}

Free 和 Serverless 集群使用以下服务 Endpoint 格式：

```bash
https://{cluster-id}.serverless.{region}.cloud.zilliz.com.cn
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

要验证连接，请执行轻量操作，例如列出 Collection。

```python
collections = client.list_collections()
print(collections)
```

## 管理\{#manage}

您可以在集群详情页面管理 Free 和 Serverless 集群。

| 操作 | Free 集群 | Serverless 集群 |
| --- | --- | --- |
| 重命名 | 支持。 | 支持。 |
| 恢复 | Free 集群连续 7 天不活跃后会自动刮起，可随时恢复运行。 | Serverless 集群不支持挂起和恢复运行操作。 |
| 升级部署方式 | 可以升级为 Serverless 或 Dedicated。Free 升级为 Dedicated 时，系统会创建一个新的 Dedicated 集群，并从 Free 集群迁移数据。 | 可以升级为 Dedicated。Serverless 升级为 Dedicated 时，系统会创建一个新的 Dedicated 集群，并从 Serverless 集群迁移数据。 |
| 删除 | 支持。Free 集群删除后无法从回收站恢复。 | 支持。 |

升级时如果创建了新的 Dedicated 集群，请记得更新应用代码中的集群 Endpoint 。

<Admonition type="info" title="说明">

将运行 Milvus 3.0 的 Free 或 Serverless 集群升级为 Dedicated 时，新的 Dedicated 集群会自动使用 Milvus 3.0，无需选择 Milvus 版本。

</Admonition>

## 删除\{#drop}

要通过程序删除集群，请使用集群 ID 调用删除集群 API。

```bash
curl --request POST \
     --url "https://api.cloud.zilliz.com.cn/v2/clusters/${CLUSTER_ID}/drop" \
     --header "Authorization: Bearer ${API_KEY}" \
     --header "Accept: application/json" \
     --header "Content-Type: application/json"
```
