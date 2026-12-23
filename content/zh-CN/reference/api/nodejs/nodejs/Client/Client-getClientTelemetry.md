---
title: "getClientTelemetry() | Node.js"
slug: /node/node/Client-getClientTelemetry
sidebar_label: "getClientTelemetry()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "列出已连接的客户端，并可选择返回其聚合遥测指标。 | Node.js"
type: origin
token: shared-Client-getClientTelemetry
sidebar_position: 3
keywords: 
  - getClientTelemetry
  - 客户端遥测
  - 指标
  - client_id
  - MilvusClient
displayed_sidebar: nodeSidebar

---

# getClientTelemetry()

此操作会列出已连接的客户端，并可选择列出其聚合遥测指标。

客户端在首次上报遥测心跳后才会出现在响应中（默认每 10 秒上报一次，除非客户端禁用了遥测）。当服务器启用授权时，此操作需要 root 连接，并且会通过连接时建立的遥测传输通道执行——在未公开遥测 Endpoint 的服务器上，此操作会失败，并返回 `telemetry client is not connected` 错误。

```javascript
await milvusClient.getClientTelemetry(data?: GetClientTelemetryReq)
```

## 请求语法\{#request-syntax}

```javascript
await milvusClient.getClientTelemetry({
    database?: string,
    client_id?: string,
    include_metrics?: boolean,
    timeout?: number,
})
```

**参数：**

- **database** （*string*）

    用于筛选客户端的 Database 名称。可选。

- **client_id** （*string*）

    要查询的客户端 ID。可选。

    客户端会自行生成 ID：要么是在客户端的 `telemetry` 设置中配置的稳定 `clientId`，要么是每次客户端重启时都会变化的随机 UUID。该 ID 会通过客户端遥测心跳的 `client_info.reserved` 映射上报给服务器。要在重启后可靠地定位客户端，请在该客户端上配置稳定的 `clientId`。要发现已连接客户端的 ID，请不带筛选条件调用此操作，并读取每个返回客户端的 `reserved` 映射中的 `client_id` 条目。

- **include_metrics** （*boolean*）

    是否在响应中包含遥测指标。可选。

- **timeout** （*number*）

    允许 RPC 使用的可选持续时间，以毫秒为单位。如果将其设置为 `undefined`，客户端会一直等待，直到服务器响应或发生错误。默认值为 `undefined`。

**返回：**

*Promise&lt;GetClientTelemetryResponse&gt;*

此方法返回一个 Promise，其解析结果为 **GetClientTelemetryResponse** 对象。

```javascript
{
    status:  ResStatus,
    clients: ClientTelemetryInfo[],
    aggregated: ClientTelemetryMetrics | null
}
```

**参数：**

- **clients** （*ClientTelemetryInfo[]*）

    每个已连接客户端上报的遥测信息。每个条目包含以下成员：

    - **client_info** （*\{ sdk_type: string, sdk_version: string, local_time: string, user: string, host: string, reserved: Record&lt;string, string&gt; }* | *null*）

        SDK 上报的客户端元数据。`reserved` 映射包含客户端在心跳中上报的身份信息：`client_id`、`client_id_stable`（表示客户端是否配置了稳定 ID）和 `db_name`。

    - **last_heartbeat_time** （*string*）

        客户端上次心跳的时间。

    - **status** （*string*）

        客户端的当前状态。

    - **databases** （*string[]*）

        客户端访问过的 Database。

    - **metrics** （*\{ operation: string, global: ClientTelemetryMetrics | null, collection_metrics: Record&lt;string, ClientTelemetryMetrics&gt; }[]*）

        按操作和按 Collection 统计的遥测指标。

- **aggregated** （*ClientTelemetryMetrics* | *null*）

    所列客户端的聚合遥测指标。每个 **ClientTelemetryMetrics** 条目包含以十进制字符串表示的 `request_count`、`success_count` 和 `error_count` 计数器，以及任何其他指标字段。

- **ResStatus**

    一个 **ResStatus** 对象。

    - **code** （*number*）

        指示操作结果的代码。如果此操作成功，则该值保持为 **0**。

    - **error_code** （*string* | *number*）

        指示已发生错误的错误代码。如果此操作成功，则该值保持为 **Success**。

    - **reason** （*string*）

        指示所报告错误的原因。如果此操作成功，则该值保持为空字符串。

**异常：**

- **Error**

    此操作期间发生任何错误时都会引发此异常。

## 示例\{#example}

```javascript
import { MilvusClient } from '@zilliz/milvus2-sdk-node';

const client = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});

const res = await client.getClientTelemetry({
    include_metrics: true,
});
for (const c of res.clients) {
    console.log(c.client_info?.reserved?.client_id, c.status);
}
```
