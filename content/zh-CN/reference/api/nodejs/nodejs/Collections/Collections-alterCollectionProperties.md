---
title: "alterCollectionProperties() | Node.js"
slug: /node/node/Collections-alterCollectionProperties
sidebar_label: "alterCollectionProperties()"
beta: false
added_since: v2.4.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作会修改指定 Collection 的属性。 | Node.js"
type: docx
token: EHPGdbCP5o7UzCxlDnRc6y5Pn1c
sidebar_position: 3
keywords: 
  - Zilliz Cloud
  - milvus 是什么
  - milvus Database
  - milvus lite
  - zilliz
  - zilliz cloud
  - cloud
  - alterCollectionProperties()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# alterCollectionProperties()

此操作会修改指定 Collection 的属性。

```javascript
await milvusClient.alterCollectionProperties(data)
```

## 请求语法\{#request-syntax}

```javascript
await milvusClient.alterCollectionProperties({
   db_name?: string
   collection_name: string,
   delete_keys?: string[],
   properties: Properties,
   timeout?: number
 })
```

**参数：**

<NextChannel action="exclude">

- **db_name** (*string*)

    持有目标 Collection 的 Database 名称。

- **collection_name** (*string*)

    **[必需]**

    要重新分配别名的目标 Collection 名称。

- **delete_keys** (*string[]*)

    要删除的属性。

- **properties** (*Properties*)

    **[必需]**

    要更改的属性及其预期值，以 TypeScript **Record** 表示。可能的值如下：

    - **collection.ttl.seconds** (*number*)

        Collection 的生存时间（TTL），单位为秒。

    - **mmap.enabled** (*boolean*)

        是否为 Collection 中所有字段的原始数据和索引启用 mmap。

- **timeout** (*number*)  

    此操作的超时时长。 

    将其设置为 **None** 表示当收到任何响应或发生任何错误时，此操作即超时。

</NextChannel>

<NextChannel action="include">

- **db_name** (*string*)

    持有目标 Collection 的 Database 名称。

- **collection_name** (*string*)

    **[必需]**

    要重新分配别名的目标 Collection 名称。

- **delete_keys** (*string[]*)

    要删除的属性。

- **properties** (*Properties*)

    **[必需]**

    要更改的属性及其预期值，以 TypeScript **Record** 表示。可能的值如下：

    - **collection.ttl.seconds** (*number*)

        Collection 的生存时间（TTL），单位为秒。

    - **mmap.enabled** (*boolean*)

        是否为 Collection 中所有字段的原始数据和索引启用 mmap。

    - **collection.replica.number** (*number*)

        Collection 的副本数。加载 Collection 时，Milvus 会将该值作为默认副本数；在已加载的 Collection 上修改此值会原地调整副本数，而无需释放并重新加载 Collection。

    - **collection.resource_groups** (*string*)

        承载 Collection 副本的资源组，格式为不含空格的逗号分隔字符串（例如 **rg1,rg2**）。Milvus 会将副本加载到这些资源组中；在已加载的 Collection 上修改此属性，会在指定的资源组之间原地重新分配副本。有关详细信息，请参见 [管理资源组](https://milvus.io/docs/resource_group.md)。

- **timeout** (*number*)  

    此操作的超时时长。 

    将其设置为 **None** 表示当收到任何响应或发生任何错误时，此操作即超时。

</NextChannel>

**返回：**

*Promise\<ResStatus\>*

此方法返回一个 promise，该 promise 解析为 **ResStatus** 对象。

```javascript
{
    code: number,
    error_code: string | number,
    reason: string
}
```

**参数：**

- **code** (*number*)

    表示操作结果的代码。如果此操作成功，则其值为 **0**。

- **error_code** (*string* | *number*)

    表示已发生错误的错误代码。如果此操作成功，则其值为 **Success**。 

- **reason** (*string*)

    表示所报告错误原因的说明。如果此操作成功，则其为空字符串。

**异常：**

- **Error**

    此操作期间发生任何错误时，都会引发此异常。

## 示例\{#example}

<NextChannel action="exclude">

```javascript
const milvusClient = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});
const resStatus = await milvusClient.alterCollectionProperties({
    collection_name: 'my-collection',
    properties: {"collection.ttl.seconds": 18000}
});
```

</NextChannel>

<NextChannel action="include">

```javascript
const milvusClient = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});
const resStatus = await milvusClient.alterCollectionProperties({
    collection_name: 'my-collection',
    properties: {"collection.ttl.seconds": 18000}
});

// Scale a loaded collection to two replicas across rg1 and rg2
// without releasing and reloading it
const scaleStatus = await milvusClient.alterCollectionProperties({
    collection_name: 'my-collection',
    properties: {"collection.replica.number": 2, "collection.resource_groups": "rg1,rg2"}
});
```

</NextChannel>
