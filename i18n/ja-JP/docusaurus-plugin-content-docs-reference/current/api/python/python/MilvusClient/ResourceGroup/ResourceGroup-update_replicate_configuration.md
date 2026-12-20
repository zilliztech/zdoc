---
title: "update_replicate_configuration() | Python"
slug: /python/python/ResourceGroup-update_replicate_configuration
sidebar_label: "update_replicate_configuration()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この操作は、Milvus クラスター間でレプリケーション構成を更新します。クラスター接続とレプリケーショントポロジーを定義することで、クラスター間のデータレプリケーションを設定するために使用します。 | Python"
type: origin
token: shared-ResourceGroup-update_replicate_configuration
displayed_sidebar: pythonSidebar

---

# update_replicate_configuration()

この操作は、Milvus クラスター間でレプリケーション構成を更新します。クラスター接続とレプリケーショントポロジーを定義することで、クラスター間のデータレプリケーションを設定するために使用します。

## リクエスト構文\{#request-syntax}

```python
client.update_replicate_configuration(
    clusters: List[dict] = None,
    cross_cluster_topology: List[dict] = None,
    force_promote: bool = False,
    timeout: float = None
)
```

**パラメーター:**

- **クラスター** (*List[dict]* | *None*)

    クラスター構成のリストです。各 dict には `cluster_id`（str）、`connection_param`（`uri` と `token` を含む dict）、および任意で `pchannels`（List[str]）を含める必要があります。

- **cross_cluster_topology** (*List[dict]* | *None*)

    レプリケーション関係のリストです。各 dict には `source_cluster_id`（str）と `target_cluster_id`（str）を含める必要があります。

- **force_promote** (*bool*)

    レプリケーション構成を強制的に昇格させるかどうかを指定します。**True** に設定すると、ターゲットクラスターの準備ができていない場合でも昇格を強制します。既定値は **False** です。

- **timeout** (*float* | *None*)

    この操作のタイムアウト時間です。**None** に設定すると、何らかの応答を受信するか、何らかのエラーが発生した時点でこの操作がタイムアウトすることを示します。

**戻り値の型:**

*Status*

**戻り値:**

操作のステータスです。

**例外:**

- **ParamError**

    `clusters` と `cross_cluster_topology` のいずれも指定されていない場合に、この例外が発生します。

- **[MilvusException](./Exceptions-MilvusException)**

    この例外は、操作が失敗した場合に発生します。

## 例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

client.update_replicate_configuration(
    clusters=[
        {
            "cluster_id": "source_cluster",
            "connection_param": {
                "uri": "http://source:19530",
                "token": "source_token"
            },
        },
        {
            "cluster_id": "target_cluster",
            "connection_param": {
                "uri": "http://target:19530",
                "token": "target_token"
            },
        }
    ],
    cross_cluster_topology=[
        {
            "source_cluster_id": "source_cluster",
            "target_cluster_id": "target_cluster"
        }
    ]
)
```
