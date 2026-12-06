---
title: "flush() | Node.js"
slug: /node/node/Management-flush
sidebar_label: "flush()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会手动封存一个 Segment，并将数据持久化到磁盘。建议在将所有数据插入 Collection 后调用此操作。 | Node.js"
type: docx
token: E2XJd4ZHvoc7QlxyrEJcrOJOn9f
sidebar_position: 7
keywords: 
  - HNSW
  - 什么是非结构化数据
  - 向量嵌入
  - 向量存储
  - zilliz
  - zilliz cloud
  - cloud
  - flush()
  - nodejs30
displayed_sidebar: nodeSidebar

---

import Admonition from '@theme/Admonition';

# flush()

此操作会手动封存一个 Segment，并将数据持久化到磁盘。建议在将所有数据插入 Collection 后调用此操作。

```javascript
await milvusClient.flush(data)
```

<Admonition type="info" icon="📘" title="Notes">

Milvus 会定期自动将数据刷新到持久化存储中。建议您依赖此自动数据持久化机制。

</Admonition>

## 请求语法\{#request-syntax}

```javascript
await milvusClient.flush({
    db_name?: string,
    collection_names: string[],
    timeout?: number
})
```

**参数：**

<NextChannel action="exclude">

- **db_name** (*string*) -

    目标 Collection 所属目标 Database 的名称。

- **collection_names** (*string[]*) -

    **[必填]**

    目标 Collection 名称列表。

- **timeout** (*number*)  

    此操作的超时时长。 

    将其设置为 **None** 表示当收到任意响应或发生任意错误时，此操作即超时。

</NextChannel>

<NextChannel action="include">

- **db_name** (*string*)

    目标 Collection 所属目标 Database 的名称。

- **collection_names** (*string[]*)

    **[必填]**

    目标 Collection 名称列表。

- **timeout** (*number*)  

    此操作的超时时长。 

    将其设置为 **None** 表示当收到任意响应或发生任意错误时，此操作即超时。

</NextChannel>

**返回：**

*Promise&lt;FlushResult&gt;*

此方法返回一个 promise，解析为 **FlushResult** 对象。

<NextChannel action="exclude">

```javascript
{
    coll_segIDs: Record<string, { data: number[] }>,
    status:  ResStatus
}
```

</NextChannel>

<NextChannel action="include">

```javascript
{
    coll_segIDs: Record<string, { data: number[] }>,
    coll_flush_ts?: Record<string, string>,
    status:  ResStatus
}
```

</NextChannel>

**参数：**

<NextChannel action="exclude">

- **coll_segIDs** (*Record&lt;string, \{ data: number[] }&gt;*) -
将 Collection 名称映射到此次 flush 所封存的 Segment ID。将返回的 ID 与 `getFlushState()` 一起使用，以确认持久化。

- **ResStatus**
一个 **ResStatus** 对象。

    - **code** (*number*) -

        表示操作结果的代码。如果此操作成功，则其值保持为 **0**。

    - **error_code** (*string* | *number*) -

        表示已发生错误的错误代码。如果此操作成功，则其值保持为 **Success**。

    - **reason** (*string*) -

        用于说明所报告错误的原因。如果此操作成功，则其值保持为空字符串。

</NextChannel>

<NextChannel action="include">

- **coll_segIDs** (*Record&lt;string, \{ data: number[] }&gt;*)
将 Collection 名称映射到此次 flush 所封存的 Segment ID。将返回的 ID 与 `getFlushState()` 一起使用，以确认持久化。

- **coll_flush_ts** (*Record&lt;string, string&gt;*)
可选。将 Collection 名称映射到所封存 Segment 的 flush 时间戳，返回值以十进制字符串表示。

- **ResStatus**
一个 **ResStatus** 对象。

    - **code** (*number*)

        表示操作结果的代码。如果此操作成功，则其值保持为 **0**。

    - **error_code** (*string* | *number*)

        表示已发生错误的错误代码。如果此操作成功，则其值保持为 **Success**。

    - **reason** (*string*)

        用于说明所报告错误的原因。如果此操作成功，则其值保持为空字符串。

</NextChannel>

**异常：**

- **Error**

    此操作期间发生任何错误时，都会引发此异常。

## 示例\{#example}

```javascript
const milvusClient = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});
const flushStatus = await milvusClient.flush({
    collection_names: ['my_collection'],
});
```
