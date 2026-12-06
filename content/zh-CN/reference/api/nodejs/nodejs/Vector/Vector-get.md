---
title: "get() | Node.js"
slug: /node/node/Vector-get
sidebar_label: "get()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作通过 ID 获取特定 Entity。 | Node.js"
type: docx
token: IbxXdvdZlonJk9xnlk2cZlIinCh
sidebar_position: 3
keywords: 
  - 向量 Database 比较
  - Faiss
  - 视频搜索
  - AI 幻觉
  - zilliz
  - zilliz cloud
  - 云
  - get()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# get()

此操作通过 ID 获取特定 Entity。

```javascript
await milvusClient.get(data)
```

## 请求语法\{#request-syntax}

```javascript
await milvusClient.get({
   db_name: string,
   collection_name: string,
   consistency_level?: ConsistencyLevelEnum,
   ids: string[] | number[],
   limit?: number,
   offset?: number,
   output_fields?: string[],
   partition_names?: string[],
   transformers?: OutputTransformers,
   exprValues?: keyValueObj,
   timeout?: number
 })
```

**参数：**

<NextChannel action="exclude">

- **db_name** (*string*) -

    包含目标 Collection 的 Database 名称。

- **collection_name** (*string*) -

    **[必需]**

    现有 Collection 的名称。

- **ids** (*string[]* | *number[]*) -

    **[必需]**

    特定 Entity ID 或 Entity ID 列表。

- **consistency_level** (*ConsistencyLevelEnum*) -

    目标 Collection 的一致性级别。请参阅 [ConsistencyLevelEnum](./Collections-ConsistencyLevelEnum)。

- **limit** (*number*) -

    要返回的 Entity 总数。

    您可以将此参数与 **param** 中的 **offset** 结合使用，以启用分页。

    此值与 **param** 中 **offset** 的总和应小于或等于 16,384。

- **offset** (*number*) -

    搜索结果中要跳过的记录数。 

    您可以将此参数与 `limit` 结合使用，以启用分页。

    此值与 `limit` 的总和应小于或等于 16,384。

- **partition_names** (*string[]*) -

    目标 Collection 中各个 Partition 的名称列表。

- **output_fields** (*string[]*) -

    返回的每个 Entity 中要包含的字段名称列表。

    该值默认为 **None**。如果未指定，则选择所有字段作为输出字段。

- **transformers** (*[OutputTransformers](./Vector-OutputTransformers)*) -

    用于转换特定数据类型的数据的自定义函数。

- **exprValues** (*keyValueObj*) -

    如果您在过滤表达式中使用占位符，可以将这些占位符的实际值指定为键值对。

- **timeout** (*number*) -

    此操作的超时时长。 

    将其设置为 **None** 表示当收到任意响应或发生任意错误时，此操作即超时。

</NextChannel>

<NextChannel action="include">

- **db_name** (*string*)

    包含目标 Collection 的 Database 名称。

- **collection_name** (*string*)

    **[必需]**

    现有 Collection 的名称。

- **ids** (*string[]* | *number[]*)

    **[必需]**

    特定 Entity ID 或 Entity ID 列表。

- **consistency_level** (*ConsistencyLevelEnum*)

    目标 Collection 的一致性级别。请参阅 [ConsistencyLevelEnum](./Collections-ConsistencyLevelEnum)。

- **limit** (*number*)

    要返回的 Entity 总数。

    您可以将此参数与 **param** 中的 **offset** 结合使用，以启用分页。

    此值与 **param** 中 **offset** 的总和应小于或等于 16,384。

- **offset** (*number*)

    搜索结果中要跳过的记录数。 

    您可以将此参数与 `limit` 结合使用，以启用分页。

    此值与 `limit` 的总和应小于或等于 16,384。

- **partition_names** (*string[]*)

    目标 Collection 中各个 Partition 的名称列表。

- **output_fields** (*string[]*)

    返回的每个 Entity 中要包含的字段名称列表。

    该值默认为 **None**。如果未指定，则选择所有字段作为输出字段。

- **transformers** (*[OutputTransformers](./Vector-OutputTransformers)*)

    用于转换特定数据类型的数据的自定义函数。

- **exprValues** (*keyValueObj*)

    如果您在过滤表达式中使用占位符，可以将这些占位符的实际值指定为键值对。

- **timeout** (*number*)

    此操作的超时时长。 

    将其设置为 **None** 表示当收到任意响应或发生任意错误时，此操作即超时。

</NextChannel>

**返回值：**

*Promise&lt;QueryResults&gt;*

此方法返回一个 promise，该 promise 会解析为 **QueryResults** 对象。

```javascript
{
    data: Record<string, any>[],
    status:  ResStatus
}
```

**参数：**

<NextChannel action="exclude">

- **data** (*Record&lt;string, any&gt;[]*) -
主键与提供的 **ids** 匹配的行。每个条目都以字段名作为键，并包含所请求的每个 **output_fields** 条目对应的值以及主键。

- **ResStatus**
一个 **ResStatus** 对象。

    - **code** (*number*) -

        表示操作结果的代码。如果此操作成功，则其值保持为 **0**。

    - **error_code** (*string* | *number*) -

        表示已发生错误的错误代码。如果此操作成功，则其值保持为 **Success**。

    - **reason** (*string*) -

        表示所报告错误原因的原因。如果此操作成功，则其值保持为空字符串。

</NextChannel>

<NextChannel action="include">

- **data** (*Record&lt;string, any&gt;[]*)
主键与提供的 **ids** 匹配的行。每个条目都以字段名作为键，并包含所请求的每个 **output_fields** 条目对应的值以及主键。

- **ResStatus**
一个 **ResStatus** 对象。

    - **code** (*number*)

        表示操作结果的代码。如果此操作成功，则其值保持为 **0**。

    - **error_code** (*string* | *number*)

        表示已发生错误的错误代码。如果此操作成功，则其值保持为 **Success**。

    - **reason** (*string*)

        表示所报告错误原因的原因。如果此操作成功，则其值保持为空字符串。

</NextChannel>

**异常：**

- **Error**

    此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```javascript
const milvusClient = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});
 const getResults = await milvusClient.get({
   collection_name: 'my_collection',
   ids: ['1','2','3','4','5','6','7','8'],
   output_fields: ["age"],
 });
```
