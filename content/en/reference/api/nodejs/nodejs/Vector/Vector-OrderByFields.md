---
title: "OrderByFields | Node.js"
slug: /node/node/Vector-OrderByFields
sidebar_label: "OrderByFields"
beta: FALSE
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "Specifies one or more scalar fields and sort directions for ordering search or query results. | Node.js"
type: origin
token: shared-Vector-OrderByFields
keywords: 
  - OrderByFields
  - order by fields
  - sort
  - search
  - query
  - zilliz
  - zilliz cloud
  - cloud
  - nodejs30
displayed_sidebar: nodeSidebar

---

# OrderByFields

The order-by specification of a query: either a single field name or a list of order-by fields.

```typescript
export type OrderByFields = string | OrderByField[];
```

**FIELDS:**

<NextChannel action="exclude">

- **OrderByField** (*OrderByField*) -

    One order-by field entry.

</NextChannel>

<NextChannel action="include">

- **OrderByField** (*OrderByField*) -

    One order-by field entry. It can be either a field name string or an object with the following members:

    - **field** (*string*) -

        The name of the field to sort by.

    - **order** (*OrderByOrder*) -

        The sort order. Possible values are `asc`, `desc`, `ascending`, and `descending`.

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
