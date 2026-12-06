---
title: "createDatabase() | Node.js"
slug: /node/node/Database-createDatabase
sidebar_label: "createDatabase()"
beta: false
added_since: v2.3.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "此操作创建一个 Database。 | Node.js"
type: docx
token: UouKd4h01oL9Rqx73jjcHM3enSh
sidebar_position: 2
keywords: 
  - milvus Database
  - milvus lite
  - milvus 基准测试
  - 托管 milvus
  - zilliz
  - zilliz cloud
  - 云
  - createDatabase()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# createDatabase()

此操作创建一个 Database。

```javascript
await milvusClient.createDatabase(data)
```

## 请求语法\{#request-syntax}

```javascript
await milvusClient.createDatabase({
    db_name: string,
    properties?: Object
    timeout?: number
})
```

**参数：**

<NextChannel action="exclude">

- **db_name** （*string*） -

    要创建的 Database 名称。

    不能存在与指定名称相同的 Database。否则将发生异常。

- **properties** （*Object*） -

    创建 Database 时随该 Database 一并设置的 Database 属性。可选的 Database 属性如下：

    - **database.replica.number** (*number*) -

        Database 的副本数量。

    - **database.resource_groups** (*string[]*) -

        专用于该 Database 的资源组。

    - **database.diskQuota.mb** (*number*) -

        为该 Database 分配的磁盘配额，单位为兆字节（**MB**）。

    - **database.max.collections** (*number*) -

        该 Database 中允许的最大 Collection 数量。

    - **database.force.deny.writing** (*boolean*) -

        是否拒绝该 Database 中的所有写入操作。

    - **database.force.deny.reading** (*boolean*) -

        是否拒绝该 Database 中的所有读取操作。

- **timeout** （*number*） -

    此 Database 操作的超时时长。 

    将其设置为 **None** 表示当收到任何响应或发生任何错误时，此操作即超时。

</NextChannel>

<NextChannel action="include">

- **db_name** (*string*)

    要创建的 Database 名称。

    不能存在与指定名称相同的 Database。否则将发生异常。

- **properties** (*Object*)

    创建 Database 时随该 Database 一并设置的 Database 属性。可选的 Database 属性如下：

    - **database.replica.number** (*number*)

        Database 的副本数量。

    - **database.resource_groups** (*string[]*)

        专用于该 Database 的资源组。

    - **database.diskQuota.mb** (*number*)

        为该 Database 分配的磁盘配额，单位为兆字节（**MB**）。

    - **database.max.collections** (*number*)

        该 Database 中允许的最大 Collection 数量。

    - **database.force.deny.writing** (*boolean*)

        是否拒绝该 Database 中的所有写入操作。

    - **database.force.deny.reading** (*boolean*)

        是否拒绝该 Database 中的所有读取操作。

- **timeout** (*number*)

    此 Database 操作的超时时长。 

    将其设置为 **None** 表示当收到任何响应或发生任何错误时，此操作即超时。

</NextChannel>

**返回：**

*Promise\<ResStatus\>*

此 Database 方法返回一个 promise，该 promise 会解析为一个 **ResStatus** 对象。

```javascript
{
    code: number,
    error_code: string | number,
    reason: string
}
```

**参数：**

<NextChannel action="exclude">

- **code** （*number*） -

    表示操作结果的代码。如果此操作成功，则其值为 **0**。

- **error_code** （*string* | *number*） -

    表示已发生错误的错误码。如果此操作成功，则其值为 **Success**。 

- **reason** （*string*） - 

    表示所报告错误原因的说明。如果此操作成功，则其值为空字符串。

</NextChannel>

<NextChannel action="include">

- **code** (*number*)

    表示操作结果的代码。如果此操作成功，则其值为 **0**。

- **error_code** (*string* | *number*)

    表示已发生错误的错误码。如果此操作成功，则其值为 **Success**。 

- **reason** (*string*)

    表示所报告错误原因的说明。如果此操作成功，则其值为空字符串。

</NextChannel>

**异常：**

- **Error**

    此 Database 操作期间发生任何错误时，都会引发此异常。

## 示例\{#example}

```javascript
const milvusClient = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});
const resStatus = await milvusClient.createDatabase({
    db_name: 'new_db',
    properties: { 'database.resource_groups': 'rg1' },
});
```
