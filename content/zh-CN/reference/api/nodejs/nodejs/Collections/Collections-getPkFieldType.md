---
title: "getPkFieldType() | Node.js"
slug: /node/node/Collections-getPkFieldType
sidebar_label: "getPkFieldType()"
beta: false
added_since: v2.6.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作返回 Collection 主键字段的数据类型。这是一个便捷方法，用于描述 Collection 并提取主键字段类型。 | Node.js"
type: docx
token: AKpldMJPTo6MfuxxrpicBKRInCh
sidebar_position: 27
keywords: 
  - 向量相似性搜索
  - 近似最近邻搜索
  - DiskANN
  - 稀疏向量
  - zilliz
  - zilliz cloud
  - 云
  - getPkFieldType()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# getPkFieldType()

此操作返回 Collection 主键字段的数据类型。这是一个便捷方法，用于描述 Collection 并提取主键字段类型。

```javascript
await milvusClient.getPkFieldType(data: DescribeCollectionReq)
```

## 请求语法\{#request-syntax}

```javascript
getPkFieldType({
    collection_name: string,
    db_name?: string,
    cache?: boolean,
    timeout: number
})
```

**参数：**

<NextChannel action="exclude">

- **collection_name** (*string*) -

    **[必需]**

    Collection 的名称。

- **db_name** (*string*) -

    目标 Collection 所在 Database 的名称。

- **cache** (*boolean*) -

    是否使用 Collection 的缓存描述。可选。

- **timeout** (*number*) -

    以毫秒为单位的 RPC 超时时间。可选。

</NextChannel>

<NextChannel action="include">

- **collection_name** (*string*)

    **[必需]**

    Collection 的名称。

- **db_name** (*string*)

    目标 Collection 所在 Database 的名称。

- **cache** (*boolean*)

    是否使用 Collection 的缓存描述。可选。

- **timeout** (*number*)

    以毫秒为单位的 RPC 超时时间。可选。

</NextChannel>

**返回：**

*Promise\<keyof typeof DataType\\>*

主键字段的数据类型（例如 `"Int64"`、`"VarChar"`）。请参见 [DataType](./Collections-DataType)。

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
const pkType = await client.getPkFieldType({
    collection_name: 'my_collection',
});
console.log(pkType); // e.g., "Int64"
```
