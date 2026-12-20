---
title: "get_replicate_info() | Python"
slug: /python/python/Management-get_replicate_info
sidebar_label: "get_replicate_info()"
beta: false
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "この操作は、ソースクラスターとソースの物理チャネル（pchannel）のレプリケーションチェックポイント状態を取得します。 | Python"
type: docx
token: C5UqdwH46o2mt1xleeRcx51knJA
sidebar_position: 22
keywords: 
  - ベクトルデータベースの比較
  - Faiss
  - 動画検索
  - AI ハルシネーション
  - zilliz
  - zilliz cloud
  - クラウド
  - get_replicate_info()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# get_replicate_info()

この操作は、ソースクラスターとソースの物理チャネル（pchannel）のレプリケーションチェックポイント状態を取得します。通常、クラスター間レプリケーションの進捗を確認し、強制フェイルオーバーの前に救済チェックポイントを取得するために使用します。

## リクエスト構文\{#request-syntax}

```python
client.get_replicate_info(
    source_cluster_id: str,
    target_pchannel: str,
    timeout: Optional[float] = None
) -> dict
```

**パラメーター：**

- **source_cluster_id**（*str*）

    **[必須]**

    ソースクラスターの ID です。

- **target_pchannel**（*str*）

    **[必須]**

    ソースクラスターに属する pchannel です。proto フィールド名は歴史的な経緯によるもので、誤解を招く可能性があります。ここで想定されている値は、**source_cluster_id** で指定したクラスターの pchannel です。

- **timeout**（*Optional[float]*）

    RPC のタイムアウト時間（秒）です。

**戻り値の型：**

*dict*

**戻り値：**

次のメンバーを持つ辞書です。

- **checkpoint**（*dict* | *None*）

    現在のレプリケーション位置です。チェックポイントが存在しない場合は **None** です。

- **salvage_checkpoint**（*dict* | *None*）

    以前の強制昇格による最後に確認された位置です。強制昇格が行われていない場合は **None** です。

**None** 以外の各チェックポイント辞書には、次のキーが含まれます。

- **cluster_id**（*str*）

    クラスターの ID です。

- **pchannel**（*str*）

    物理チャネル名です。

- **message_id**（*dict* | *None*）

    WAL 内のメッセージ位置です。**id**（*str*）と **wal_name**（*str*）をキーとして含みます。

- **time_tick**（*int*）

    チェックポイントのタイムティックです。

**例外：**

- **ParamError**

    **source_cluster_id** または **target_pchannel** が空の場合にスローされます。

- **[MilvusException](./Exceptions-MilvusException)**

    RPC が失敗した場合に、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

info = client.get_replicate_info(
    source_cluster_id="primary",
    target_pchannel="by-dev-rootcoord-dml_0",
)
print(info["checkpoint"])
print(info["salvage_checkpoint"])
```

## 関連メソッド\{#related-methods}

- [dump_messages()](./Management-dump_messages)

- [update_replicate_configuration()](./ResourceGroup-update_replicate_configuration)

- [get_replicate_configuration()](./ResourceGroup-get_replicate_configuration)
