---
title: "session() | Node.js"
slug: /node/node/Client-session
sidebar_label: "session()"
beta: false
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "This operation creates a lightweight DQL session bound to a target クラスター ID. The session injects `clusterid` into search/query/get requests. | Node.js"
type: docx
token: LPfrdnntOogNMRxwqvCccBgnnve
sidebar_position: 7
keywords: 
  - 動画類似検索
  - ベクトル検索
  - 音声類似検索
  - Elastic ベクトル データベース
  - zilliz
  - zilliz cloud
  - cloud
  - session()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# session()

This operation creates a lightweight DQL session bound to a target クラスター ID. The session injects `cluster_id` into search/query/get requests.

```javascript
const session = milvusClient.session(clusterId: string)
```

## Request Syntax\{#request-syntax}

```javascript
const session = milvusClient.session('cluster-a')
```

**PARAMETERS:**

<NextChannel action="exclude">

- **clusterId** (*string*) -

    **[REQUIRED]**

    Target クラスター ID used for routing DQL requests.

</NextChannel>

<NextChannel action="include">

- **clusterId** (*string*)

    **[REQUIRED]**

    Target クラスター ID used for routing DQL requests.

</NextChannel>

**RETURNS:**

*MilvusClientSession*

`search`、`hybridSearch`、`searchIterator`、`query`、`queryIterator`、`get`、`close` を提供する session オブジェクトです。

**EXCEPTIONS:**

- **Error**

    `clusterId` が空、または文字列ではない場合に発生します。

## Example\{#example}

```javascript
import { MilvusClient } from '@zilliz/milvus2-sdk-node';

const client = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});

const session = client.session('cluster-a');
const hits = await session.search({
    collection_name: 'products',
    data: [[0.12, 0.35, 0.77]],
    limit: 5,
});
```
