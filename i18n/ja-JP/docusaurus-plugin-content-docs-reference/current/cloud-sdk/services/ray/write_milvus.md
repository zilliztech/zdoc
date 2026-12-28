---
title: "write_milvus() | Cloud"
slug: /cloud-sdk/services/ray/write_milvus
sidebar_label: "write_milvus()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Ray Data データセットをマネージド Dedicated または Kite コレクションに書き込みます。 | Cloud"
sidebar_position: 501
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# write_milvus()

Ray Data データセットをマネージド Dedicated または Kite コレクションに書き込みます。

クラスターは引数なしのデータセットファクトリを呼び出します。既存のコレクションに追加する場合はスキーマを省略し、新しいコレクションを復元する場合はシリアル化された Milvus CollectionSchema のバイト列を指定します。書き込みはサービススナップショットと Milvus の一括インポートを通じて実行されます。これは高頻度の小バッチストリーミング書き込みではなく、バッチ読み込みを想定しています。

データセットの列名と Arrow 型は、対象コレクションのスキーマと一致している必要があります。密な浮動小数点ベクトル列には Arrow の `float32` 要素を使用する必要があります（例: `pyarrow.FixedSizeListArray` または `pyarrow.list_(pyarrow.float32(), dim)`）。`ray.data.from_items` で作成された Python の `float` リストはデフォルトで `double` になり、暗黙的な縮小なしでは拒否されます。

タイムアウトは操作の秒数をカバーします。タイムアウトした送信が完了する場合もあります。再試行する前に Milvus ジョブを確認してください。結果にはジョブ、行数、クリーンアップステータスが報告されます。

## Request syntax\{#request-syntax}

```python
write_milvus(
    instance_id: str,
    collection_name: str,
    dataset: Callable[[], Dataset],
    db_name: str = 'default',
    schema: bytes | None = None,
    timeout: float = 1800,
) -> dict[str, Any]
```

**PARAMETERS:**

- **instance_id** (*str*) -

    **[REQUIRED]**

    宛先コレクションをホストする対象の Dedicated または Kite インスタンスの ID。
- **collection_name** (*str*) -

    **[REQUIRED]**

    コレクションの名前。
- **dataset** (*Callable[[], Dataset]*) -

    **[REQUIRED]**

    `dataset` 引数。
- **db_name** (*str*) -

    データベースの名前。
- **schema** (*bytes | None*) -

    コレクション作成用の完全なコレクション スキーマ。

**TRANSPORT PARAMETERS:**

トランスポート用のキーワード引数は上記のパラメータ一覧から省略されています。メソッドシグネチャに、そのメソッドが受け付ける引数が示されています。

- **extra_query** (*Mapping[str, Any] | None*) -

    リクエストクエリにマージされる追加のクエリ文字列パラメータ。リージョンプレーン操作では、クライアントの `project_id` または `region_id` と競合する値は `ContextMismatchError` を発生させます。
- **extra_body** (*Mapping[str, Any] | None*) -

    ボディを送信する操作で、リクエストボディにマージされる追加の JSON ボディフィールド。
- **extra_headers** (*Mapping[str, str] | None*) -

    リクエストヘッダーにマージされる追加の HTTP ヘッダー。
- **return_raw** (*bool*) -

    アンラップされた `data` ペイロードではなく、完全なレスポンスエンベロープ（`code` と `data`）を返します。`iter_*` ヘルパーでは受け付けられません。
- **timeout** (*float | tuple[float, float] | None*) -

    リクエストのタイムアウト（秒単位）（`(connect, read)` タプルまたは単一の値）。connect ヘルパーでは、基盤となるクライアントに渡されます。`None` の場合はクライアントのデフォルト（HTTP では `(10.0, 60.0)`、SSE リクエストでは `(10.0, 310.0)`）が使用されます。`poll_interval` も受け付けるポーリングヘルパーでは、`timeout` が待機全体を制限し、`request_timeout` が各 HTTP リクエストを制限します。
- **max_pages** (*int*) -

    `iter_*` ヘルパーがたどるページの最大数。
- **poll_interval** (*float*) -

    終了状態を待機するヘルパーで、ステータスポーリング間の遅延（秒）。
- **stream** (*bool*) -

    ストリーミングメソッドでストリーミングレスポンスを要求します。

HTTP `GET` リクエストは、タイムアウト、接続エラー、および HTTP `500`/`502`/`503`/`504` の場合に、指数バックオフ（`0.5s`、`1.0s`）で最大 3 回試行されるまで再試行されます。その他のメソッドは自動的には再試行されません。

**RETURN TYPE:**

*dict[str, Any]*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.ray.write_milvus(
        instance_id="",
        collection_name="my_collection",
        dataset=None,
    )
```
