---
title: "batchUpdateManifest() | Node.js"
slug: /node/node/Management-batchUpdateManifest
sidebar_label: "batchUpdateManifest()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "为已持久化的 Storage V3 Segment 发布已写入的 manifest 版本。 | Node.js"
type: origin
token: shared-Management-batchUpdateManifest
sidebar_position: 31
keywords: 
  - batchUpdateManifest
  - manifest 版本
  - Storage V3
  - segment_id
  - collection_name
  - BatchUpdateManifestReq
  - MilvusClient
  - node.js SDK
displayed_sidebar: nodeSidebar

---

# batchUpdateManifest()

此操作会为已持久化的 Storage V3 Segment 发布已写入的 manifest 版本。

```javascript
await milvusClient.batchUpdateManifest(data: BatchUpdateManifestReq)
```

## 请求语法\{#request-syntax}

```javascript
await milvusClient.batchUpdateManifest({
    collection_name: string,
    items: BatchUpdateManifestItem[],
    field_names?: string[],
    db_name?: string,
    timeout?: number,
})
```

**参数：**

- **collection_name** （*string*）

    **[必需]**

    Collection 的名称。

- **items** （*BatchUpdateManifestItem[]*）

    **[必需]**

    需要发布 manifest 版本的 Segment。每个条目包含以下成员：

    - **segment_id** （*number* | *string*）

        Segment ID。当 int64 值超出 JavaScript 的安全整数范围时，请将其作为十进制字符串传递。

    - **manifest_version** （*number* | *string*）

        要发布的 manifest 版本。

- **field_names** （*string[]*）

    要为其发布 manifest 的字段名称。可选。

- **db_name** （*string*）

    包含该 Collection 的 Database 名称。默认为客户端当前使用的 Database。

- **timeout** （*number*）

    用于 RPC 的可选时长，单位为毫秒。如果将其设置为 `undefined`，客户端会一直等待，直到服务器响应或发生错误。该值默认为 `undefined`。

**返回：**

*Promise&lt;ResStatus&gt;*

此方法返回一个 promise，解析为 **ResStatus** 对象。

```javascript
{
    code: number,
    error_code: string | number,
    reason: string
}
```

**参数：**

- **code** （*number*）

    表示操作结果的代码。如果此操作成功，则该值保持为 **0**。

- **error_code** （*string* | *number*）

    表示已发生错误的错误代码。如果此操作成功，则该值保持为 **Success**。

- **reason** （*string*）

    表示所报告错误原因的说明。如果此操作成功，则该值保持为空字符串。

**异常：**

- **Error**

    此操作期间发生任何错误时，都会引发此异常。

## 示例\{#example}

```javascript
import { MilvusClient } from '@zilliz/milvus2-sdk-node';

const client = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});

const res = await client.batchUpdateManifest({
    collection_name: 'my_collection',
    items: [
        { segment_id: '1', manifest_version: '2' },
    ],
});
```
