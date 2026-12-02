---
title: "OrderByFields | Node.js"
slug: /node/node/Vector-OrderByFields
sidebar_label: "OrderByFields"
beta: FALSE
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "指定一个或多个标量字段和排序方向，用于对搜索或查询结果进行排序。 | Node.js"
type: origin
token: shared-Vector-OrderByFields
keywords: 
  - OrderByFields
  - 排序字段
  - 排序
  - 搜索
  - 查询
  - Zilliz
  - Zilliz Cloud
  - 云
  - nodejs30
displayed_sidebar: nodeSidebar

---

# OrderByFields

查询的排序规范：既可以是单个字段名称，也可以是排序字段列表。

```typescript
export type OrderByFields = string | OrderByField[];
```

**字段：**

<NextChannel action="exclude">

- **OrderByField** (*OrderByField*) -

    一个排序字段条目。

</NextChannel>

<NextChannel action="include">

- **OrderByField** (*OrderByField*) -

    一个排序字段条目。它可以是字段名字符串，也可以是包含以下成员的对象：

    - **field** (*string*) -

        要作为排序依据的字段名称。

    - **order** (*OrderByOrder*) -

        排序顺序。可选值为 `asc`、`desc`、`ascending` 和 `descending`。

</NextChannel>

## 示例\{#example}

```javascript
import { MilvusClient } from '@zilliz/milvus2-sdk-node';

const milvusClient = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});

const res = await milvusClient.search({
    collection_name: 'my_collection',
    vector: [0.1, 0.2, 0.3, 0.4],
    limit: 5,
    order_by_fields: [{ field: 'age', order: 'desc' }], // OrderByFields
});
```
