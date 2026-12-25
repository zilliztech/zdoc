---
title: "restore_external() | Cloud"
slug: /cloud-sdk/services/milvus/snapshots/restore_external
sidebar_label: "restore_external()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "ray-milvus によって書き込まれたものなど、外部スナップショットを新しい対象コレクションへリストアする処理を開始します。 | Cloud"
sidebar_position: 366
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# restore_external()

ray-milvus によって書き込まれたものなど、外部スナップショットを新しい対象コレクションへリストアする処理を開始します。

## Request syntax\{#request-syntax}

```python
restore_external(
    target_collection_name: str,
    snapshot_metadata_uri: str,
    external_spec: str | Mapping[str, Any] | None = None,
    **options,
) -> Any
```

**PARAMETERS:**

- **target_collection_name** (*str*) -

    **[REQUIRED]**

    復元された外部スナップショットを受け取る新しいコレクションの名前。
- **snapshot_metadata_uri** (*str*) -

    **[REQUIRED]**

    外部スナップショットのメタデータを指す URI。
- **external_spec** (*str | Mapping[str, Any] | None*) -

    外部ソースのオプションの指定。文字列またはマッピングとして提供されます。
- **options** -

    Milvus REST操作にそのまま渡される追加のキーワード引数。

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

*Any*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.milvus.snapshots.restore_external(
        target_collection_name="restored_collection",
        snapshot_metadata_uri="s3://my-bucket/snapshots/metadata.json",
    )
```
