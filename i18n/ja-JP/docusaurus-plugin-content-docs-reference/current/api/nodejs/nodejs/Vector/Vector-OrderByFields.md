---
title: "OrderByFields | Node.js"
slug: /node/node/Vector-OrderByFields
sidebar_label: "OrderByFields"
beta: FALSE
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "検索またはクエリの結果を並べ替えるために、1 つ以上のスカラーフィールドと並べ替え方向を指定します。 | Node.js"
type: origin
token: shared-Vector-OrderByFields
keywords: 
  - OrderByFields
  - order-by フィールド
  - 並べ替え
  - 検索
  - クエリ
  - zilliz
  - zilliz cloud
  - クラウド
  - nodejs30
displayed_sidebar: nodeSidebar

---

# OrderByFields

クエリの order-by 指定です。単一のフィールド名または order-by フィールドのリストのいずれかです。

```typescript
export type OrderByFields = string | OrderByField[];
```

**フィールド:**

<NextChannel action="exclude">

- **OrderByField** (*OrderByField*) -

    order-by フィールドのエントリを 1 つ表します。

</NextChannel>

<NextChannel action="include">

- **OrderByField** (*OrderByField*) -

    order-by フィールドのエントリを 1 つ表します。フィールド名の文字列、または次のメンバーを含むオブジェクトのいずれかです。

    - **field** (*string*) -

        並べ替えの対象となるフィールドの名前です。

    - **order** (*OrderByOrder*) -

        並べ替え順序です。指定できる値は `asc`、`desc`、`ascending`、`descending` です。

</NextChannel>

## Example\{#example}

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
