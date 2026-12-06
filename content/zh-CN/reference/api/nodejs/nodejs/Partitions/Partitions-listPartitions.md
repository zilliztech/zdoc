---
title: "listPartitions() | Node.js"
slug: /node/node/Partitions-listPartitions
sidebar_label: "listPartitions()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作列出指定 Collection 中的 Partition。 | Node.js"
type: docx
token: IvnLd6nXooRR6NxM9jdcDxCHnhh
sidebar_position: 5
keywords: 
  - Serverless 向量 Database
  - milvus 开源
  - milvus 的工作原理
  - Zilliz 向量 Database
  - zilliz
  - zilliz cloud
  - 云
  - listPartitions()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# listPartitions()

此操作列出指定 Collection 中的 Partition。

```javascript
await milvusClient.listPartitions(data)
```

## 请求语法\{#request-syntax}

```javascript
await milvusClient.listPartitions({
    db_name: string,
    collection_name: string,
    timeout?: number,
    type?: ShowPartitionsType
 })
```

**参数：**

<NextChannel action="exclude">

- **db_name** (*string*) -

    包含目标 Collection 的 Database 名称。

- **collection_name** (*string*) -

    **[必需]**

    现有 Collection 的名称。

- **timeout** (*number*)  

    此操作的超时时长。将其设置为 **None** 表示当收到任何响应或发生任何错误时，此操作即超时。

- **type** (*ShowPartitionsType*) - 

    确定是列出所有 Partition，还是仅列出已加载的 Partition。**ShowPartitionsType** 具有以下值：

    - **All** = 0

        表示列出所有 Partition。

    - **Loaded** = 1

        表示仅列出已加载的 Partition。

</NextChannel>

<NextChannel action="include">

- **db_name** (*string*)

    包含目标 Collection 的 Database 名称。

- **collection_name** (*string*)

    **[必需]**

    现有 Collection 的名称。

- **timeout** (*number*)  

    此操作的超时时长。将其设置为 **None** 表示当收到任何响应或发生任何错误时，此操作即超时。

- **type** (*ShowPartitionsType*)

    确定是列出所有 Partition，还是仅列出已加载的 Partition。**ShowPartitionsType** 具有以下值：

    - **All** = 0

        表示列出所有 Partition。

    - **Loaded** = 1

        表示仅列出已加载的 Partition。

</NextChannel>

**返回：**

*Promise&lt;ShowPartitionsResponse&gt;*

此方法返回一个 Promise，解析为 **ShowPartitionsResponse** 对象。

```javascript
{
    partition_names: string[],
    partitionIDs: number[],
    created_timestamps: string[],
    created_utc_timestamps: string[],
    data: PartitionData[],
    status:  ResStatus
}
```

**参数：**

<NextChannel action="exclude">

- **partition_names** (*string[]*) -
Collection 中定义的 Partition 名称列表。

- **partitionIDs** (*number[]*) -
Partition 的内部标识符，顺序与 **partition_names** 相同。

- **created_timestamps** (*string[]*) -
一个混合时间戳列表，指示每个 Partition 的创建时间。

- **created_utc_timestamps** (*string[]*) -
一个 UTC 时间戳列表，指示每个 Partition 的创建时间。

- **data** (*PartitionData[]*) -
一种扁平化的按 Partition 视图，汇集名称、标识符、创建时间戳和加载百分比。

    - **name** (*string*) -

        Partition 名称。

    - **id** (*string*) -

        Partition 标识符。

    - **timestamp** (*string*) -

        Partition 的创建时间戳。

    - **loadedPercentage** (*string*) -

        当前已加载到内存中的 Partition 百分比。

- **ResStatus**
一个 **ResStatus** 对象。

    - **code** (*number*) -

        表示操作结果的代码。如果此操作成功，则其值始终为 **0**。

    - **error_code** (*string* | *number*) -

        表示已发生错误的错误代码。如果此操作成功，则其值始终为 **Success**。

    - **reason** (*string*) -

        表示所报告错误原因的说明。如果此操作成功，则其值始终为空字符串。

</NextChannel>

<NextChannel action="include">

- **partition_names** (*string[]*)
Collection 中定义的 Partition 名称列表。

- **partitionIDs** (*number[]*)
Partition 的内部标识符，顺序与 **partition_names** 相同。

- **created_timestamps** (*string[]*)
一个混合时间戳列表，指示每个 Partition 的创建时间。

- **created_utc_timestamps** (*string[]*)
一个 UTC 时间戳列表，指示每个 Partition 的创建时间。

- **data** (*PartitionData[]*)
一种扁平化的按 Partition 视图，汇集名称、标识符、创建时间戳和加载百分比。

    - **name** (*string*)

        Partition 名称。

    - **id** (*string*)

        Partition 标识符。

    - **timestamp** (*string*)

        Partition 的创建时间戳。

    - **loadedPercentage** (*string*)

        当前已加载到内存中的 Partition 百分比。

- **ResStatus**
一个 **ResStatus** 对象。

    - **code** (*number*)

        表示操作结果的代码。如果此操作成功，则其值始终为 **0**。

    - **error_code** (*string* | *number*)

        表示已发生错误的错误代码。如果此操作成功，则其值始终为 **Success**。

    - **reason** (*string*)

        表示所报告错误原因的说明。如果此操作成功，则其值始终为空字符串。

</NextChannel>

**异常：**

- **Error**

    此操作期间发生任何错误时，都会引发此异常。

## 示例\{#example}

```javascript
new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
}).listPartitions({
    collection_name: 'my_collection',
 });
```
