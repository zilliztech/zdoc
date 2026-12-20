---
title: "dump_messages() | Python"
slug: /python/python/Management-dump_messages
sidebar_label: "dump_messages()"
beta: false
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"この操作は、指定されたメッセージ ID とタイムティックの間にある物理チャネルのメッセージをダンプします。 | Python"
type: docx
token: W2HMdGNjrokVNvxQqYEcFR5Yn4g
sidebar_position: 16
keywords: 
  - DiskANN
  - スパースベクトル
  - ベクトル次元
  - ANN 検索
  - zilliz
  - zilliz cloud
  - クラウド
  - dump_messages()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# dump_messages()

この操作は、サーバーストリーミング RPC を使用して、データ救済のために WAL 範囲からメッセージをダンプします。通常、強制フェイルオーバー後に使用します。旧プライマリで `get_replicate_info()` を呼び出して救済チェックポイントを取得してから、新しいプライマリにまだ同期されていないメッセージをダンプします。

## リクエスト構文\{#request-syntax}

```python
client.dump_messages(
    pchannel: str,
    start_message_id: Dict,
    start_timetick: int = 0,
    end_timetick: int = 0,
    timeout: Optional[float] = None
) -> Generator[dict]
```

**パラメーター：**

- **pchannel**（*str*）

    **[必須]**

    ダンプ元の物理チャネル名です。

- **start_message_id**（*dict*）

    **[必須]**

    WAL 内の開始位置です。**id**（*str*）と **wal_name**（*str*）をキーとする辞書です。このパラメーターは、`get_replicate_info()["salvage_checkpoint"]["message_id"]` の値を直接受け付けます。

- **start_timetick**（*int*）

    この値以上のタイムティックを持つメッセージのみをダンプします。値 **0** は下限なしを意味します。

- **end_timetick**（*int*）

    この値以下のタイムティックを持つメッセージのみをダンプします。値 **0** は制限なしを意味します。サーバーは RPC がキャンセルされるまでストリーミングを続けます。タイムアウトを設定しない場合、反復処理は無期限にブロックされます。

- **timeout**（*Optional[float]*）

    ストリーム全体に適用されるタイムアウト時間（秒）です。

**戻り値の型：**

*Generator[dict]*

**戻り値：**

メッセージごとに、次のメンバーを持つ辞書を 1 つ生成するジェネレーターです。

- **message_id**（*dict* | *None*）

    WAL 内のメッセージ位置です。**id**（*str*）と **wal_name**（*str*）をキーとして含みます。

- **payload**（*bytes*）

    メッセージの生のペイロードです。

- **properties**（*dict*）

    メッセージのプロパティです。

**例外：**

- **ParamError**

    呼び出し時に **pchannel** または **start_message_id** が欠落しているか無効な場合にスローされます。

- **[MilvusException](./Exceptions-MilvusException)**

    反復処理中にサーバーがエラーを報告した場合に、この例外がスローされます。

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
ckpt = info["salvage_checkpoint"]

for msg in client.dump_messages(
    pchannel="by-dev-rootcoord-dml_0",
    start_message_id=ckpt["message_id"],
    start_timetick=ckpt["time_tick"],
    end_timetick=0,
):
    print(msg["message_id"], len(msg["payload"]))
```

## 関連メソッド\{#related-methods}

- [get_replicate_info()](./Management-get_replicate_info)

- [update_replicate_configuration()](./ResourceGroup-update_replicate_configuration)
