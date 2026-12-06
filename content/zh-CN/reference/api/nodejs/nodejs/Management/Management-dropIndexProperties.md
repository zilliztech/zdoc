---
title: "dropIndexProperties() | Node.js"
slug: /node/node/Management-dropIndexProperties
sidebar_label: "dropIndexProperties()"
beta: false
added_since: v2.4.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作会将索引属性重置为其默认值。 | Node.js"
type: docx
token: Acvxd7t9poXj6nxb0vMco0wsngh
sidebar_position: 6
keywords: 
  - 混合向量搜索
  - 视频去重
  - 视频相似性搜索
  - 向量检索
  - zilliz
  - zilliz cloud
  - 云
  - dropIndexProperties()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# dropIndexProperties()

此操作会将索引属性重置为其默认值。

```javascript
await milvusClient.dropIndexProperties(data)
```

## 请求语法\{#request-syntax}

```javascript
await milvusClient.dropIndexProperties({
     db_name?: string,
     collection_name: string,
     index_name: string,
     properties: string[],
     timeout?: number
});
```

**参数：**

<NextChannel action="exclude">

- **db_name** (*string*) -

    持有目标 Collection 的 Database 名称。

- **collection_name** (*string*) -

    **[必填]**

    现有 Collection 的名称。

- **index_name** (*string*) -

    **[必填]**

    目标索引的名称。

- **properties** (*string[]*) -

    **[必填]**

    要重置的索引属性名称。可选属性如下：

    - **mmap.enabled** -

        是否为指定索引启用 mmap。将其设置为 `True` 会将指定索引卸载到磁盘。详情请参见[支持 mmap 的数据存储](https://milvus.io/docs/mmap.md)。

- **timeout** (number) -

    此操作的超时时长。将其设置为 **None** 表示当收到任意响应或发生任意错误时，此操作即超时。

</NextChannel>

<NextChannel action="include">

- **db_name** (*string*)

    持有目标 Collection 的 Database 名称。

- **collection_name** (*string*)

    **[必填]**

    现有 Collection 的名称。

- **index_name** (*string*)

    **[必填]**

    目标索引的名称。

- **properties** (*string[]*)

    **[必填]**

    要重置的索引属性名称。可选属性如下：

    - **mmap.enabled**

        是否为指定索引启用 mmap。将其设置为 `True` 会将指定索引卸载到磁盘。详情请参见[支持 mmap 的数据存储](https://milvus.io/docs/mmap.md)。

- **timeout** (number)

    此操作的超时时长。将其设置为 **None** 表示当收到任意响应或发生任意错误时，此操作即超时。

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

    表示所报告错误原因的说明。如果此操作成功，则其值保持为空字符串。

</NextChannel>

<NextChannel action="include">

- **code** (*number*)

    表示操作结果的代码。如果此操作成功，则其值保持为 **0**。

- **error_code** (*string* | *number*)

    表示已发生错误的错误代码。如果此操作成功，则其值保持为 **Success**。

- **reason** (*string*)

    表示所报告错误原因的说明。如果此操作成功，则其值保持为空字符串。

</NextChannel>

**异常：**

- **Error**

    当此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```javascript
const milvusClient = new MilvusClient(MILUVS_ADDRESS);
const dropIndexPropertiesReq = {
    collection_name: 'my_collection',
    index_name: 'my_index',
    properties: ['mmap.enabled'],
};
const res = await milvusClient.dropIndexProperties(dropIndexPropertiesReq);
console.log(res);
```
