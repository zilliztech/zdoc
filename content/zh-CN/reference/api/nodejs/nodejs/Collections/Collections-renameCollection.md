---
title: "renameCollection() | Node.js"
slug: /node/node/Collections-renameCollection
sidebar_label: "renameCollection()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作用于重命名现有 Collection。 | Node.js"
type: docx
token: LSwVdMg4SorzZ5xSHHVcQeVDnfh
sidebar_position: 16
keywords: 
  - Zilliz Database
  - 非结构化数据
  - 向量 Database
  - IVF
  - zilliz
  - zilliz cloud
  - 云
  - renameCollection()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# renameCollection()

此操作用于重命名现有 Collection。

```javascript
await milvusClient.renameCollection(data)
```

## 请求语法\{#request-syntax}

```javascript
await milvusClient.renameCollection({
   db_name: string,
   collection_name: string,
   new_collection_name: string,
   new_db_name?: string,
   timeout?: number
 })
```

**参数：**

<NextChannel action="exclude">

- **db_name** (*string*) -

    持有目标 Collection 的 Database 名称。

- **collection_name** (*string*) -

    **[必需]**

    现有 Collection 的名称。

- **new_collection_name** (*string*) -

    **[必需]**

    执行此操作后目标 Collection 的名称。

- **new_db_name** (*string*) -

    将 Collection 移动到的 Database 名称。可选。

- **timeout** (*number*) -

    此操作的超时时长。 

    将其设置为 **None** 表示当收到任意响应或发生任何错误时，此操作即超时。

</NextChannel>

<NextChannel action="include">

- **db_name** (*string*)

    持有目标 Collection 的 Database 名称。

- **collection_name** (*string*)

    **[必需]**

    现有 Collection 的名称。

- **new_collection_name** (*string*)

    **[必需]**

    执行此操作后目标 Collection 的名称。

- **new_db_name** (*string*)

    将 Collection 移动到的 Database 名称。可选。

- **timeout** (*number*)

    此操作的超时时长。 

    将其设置为 **None** 表示当收到任意响应或发生任何错误时，此操作即超时。

</NextChannel>

**返回：**

*Promise\<ResStatus\>*

此方法返回一个 promise，该 promise 会解析为 **ResStatus** 对象。

```javascript
{
    code: number,
    error_code: string | number,
    reason: string
}
```

**参数：**

<NextChannel action="exclude">

- **code** (*number*) -

    表示操作结果的代码。如果此操作成功，则其值保持为 **0**。

- **error_code** (*string* | *number*) -

    表示已发生错误的错误代码。如果此操作成功，则其值保持为 **Success**。 

- **reason** (*string*) - 

    表示已报告错误原因的说明。如果此操作成功，则其值保持为空字符串。

</NextChannel>

<NextChannel action="include">

- **code** (*number*)

    表示操作结果的代码。如果此操作成功，则其值保持为 **0**。

- **error_code** (*string* | *number*)

    表示已发生错误的错误代码。如果此操作成功，则其值保持为 **Success**。 

- **reason** (*string*)

    表示已报告错误原因的说明。如果此操作成功，则其值保持为空字符串。

</NextChannel>

**异常：**

- **Error**

    当此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```javascript
const milvusClient = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});
 const resStatus = await milvusClient.renameCollection({
   collection_name: 'my_collection',
   new_collection_name: 'my_new_collection'
 });
```
