---
title: "连接集群"
description: "本文介绍如何连接到 Zilliz Cloud 集群。"
---

# 连接集群

本文介绍如何连接到 Zilliz Cloud 集群。

## 开始前\{#before-you-start}

请确保已完成以下步骤：

<include target="saas">
- 已注册 Zilliz Cloud 账户。详情请参见[注册账号](./register-with-zilliz-cloud)。
</include>
<include target="paas">
- 已部署 BYOC 项目。更多详情，请[联系我们](https://support.zilliz.com.cn)。
</include>

<include target="saas">
- 已创建集群。[创建 On-Demand 集群](./create-lake-search-cluster)。
</include>
<include target="paas">
- 已创建集群。[创建集群](./create-cluster)。
</include>

- 已安装合适版本的 Milvus SDK。详情请参见[安装 SDK](./install-sdks)。

<Admonition type="info" title="说明">

如果您更倾向于使用 RESTful API 而不是 SDK，需注意由于 HTTP 协议的单向通信模式，无法建立持续的连接。
<include target="paas">

在 BYOC 项目中，请使用集群鉴权凭据（`username:password`）连接集群。API 密钥仅用于平台 API 操作，不适用于集群连接。
</include>

</Admonition>

## 连接到集群\{#connect-to-a-cluster}

集群启动后，通过集群公共 Endpoint 和 Token 连接到集群。

- **公共 Endpoint**：您可以通过 Zilliz Cloud web 控制台获取该信息。前往目标集群的**集群详情**页。在**连接信息**卡片上，复制集群的公共 Endpoint。

    ![connection-info-cn](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/connection-info-cn.png "connection-info-cn")

- **Token**：可以是 [API 密钥](./manage-api-keys)或由用户名和密码组成的[集群凭证](./cluster-credentials)。

以下示例展示如何连接至集群。

对于生产应用程序，请使用具有目标集群所需访问权限的[服务账号](./manage-service-accounts)及其 API 密钥。有关创建和保存密钥的步骤，请参阅 [API 密钥](./manage-api-keys)。在 BYOC 项目中，请使用 `username:password` 格式的集群凭证执行集群数据操作。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"NodeJS","value":"javascript"},{"label":"Go","value":"go"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

<include target="saas">
```python
# Connect using a MilvusClient object
from pymilvus import MilvusClient
CLUSTER_ENDPOINT="YOUR_CLUSTER_ENDPOINT" # Set your cluster endpoint
TOKEN="YOUR_CLUSTER_TOKEN" # Set your token

# Initialize a MilvusClient instance
# Replace uri and token with your own
client = MilvusClient(
    uri=CLUSTER_ENDPOINT, # Cluster endpoint obtained from the console
    token=TOKEN # API key or a colon-separated cluster username and password
)
```
</include>
<include target="paas">
```python
# Connect using a MilvusClient object
from pymilvus import MilvusClient
CLUSTER_ENDPOINT="YOUR_CLUSTER_ENDPOINT" # Set your cluster endpoint
TOKEN="YOUR_CLUSTER_TOKEN" # Set your token

# Initialize a MilvusClient instance
# Replace uri and token with your own
client = MilvusClient(
    uri=CLUSTER_ENDPOINT, # Cluster endpoint obtained from the console
    token=TOKEN # a colon-separated cluster username and password
)
```
</include>

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.client.ConnectConfig;

String CLUSTER_ENDPOINT = "YOUR_CLUSTER_ENDPOINT";
String TOKEN = "YOUR_CLUSTER_TOKEN";

// 1. Connect to Milvus server
ConnectConfig connectConfig = ConnectConfig.builder()
    .uri(CLUSTER_ENDPOINT)
    .token(TOKEN)
    .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);
```

</TabItem>

<TabItem value='javascript'>

```javascript
const { MilvusClient, DataType, sleep } = require("@zilliz/milvus2-sdk-node")

const address = "YOUR_CLUSTER_ENDPOINT"
const token = "YOUR_CLUSTER_TOKEN"

// 1. Connect to the cluster
const client = new MilvusClient({address, token})
```

</TabItem>

<TabItem value='go'>

```go
import "github.com/milvus-io/milvus/client/v2/milvusclient"

client, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
    Address: "YOUR_CLUSTER_ENDPOINT",
    APIKey:  "YOUR_CLUSTER_TOKEN",
})
```

</TabItem>

<TabItem value='bash'>

```bash
curl --request POST \
  --url "YOUR_CLUSTER_ENDPOINT" \
  --header "Authorization: Bearer YOUR_CLUSTER_TOKEN" \
  --header "Content-Type: application/json" \
  --data '{"dbName": "default"}'
```

</TabItem>
</Tabs>
