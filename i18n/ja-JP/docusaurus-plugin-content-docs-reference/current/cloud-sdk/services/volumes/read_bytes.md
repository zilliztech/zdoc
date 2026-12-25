---
title: "read_bytes() | Cloud"
slug: /cloud-sdk/services/volumes/read_bytes
sidebar_label: "read_bytes()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "ボリュームオブジェクトをダウンロードし、その完全な内容をバイトとして返します。 | Cloud"
sidebar_position: 493
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# read_bytes()

ボリュームオブジェクトをダウンロードし、その完全な内容をバイトとして返します。

## Request syntax\{#request-syntax}

```python
read_bytes(
    volume_name: str,
    relative_path: str | None = None,
    expire_seconds: int | None = None,
    timeout: float | tuple[float, float] | None = None,
) -> bytes
```

**PARAMETERS:**

- **volume_name** (*str*) -

    **[REQUIRED]**

    ダウンロードするオブジェクトを含むボリュームの名前。
- **relative_path** (*str | None*) -

    ボリューム内のオブジェクトへのパス（ボリュームルートからの相対パス）。
- **expire_seconds** (*int | None*) -

    事前署名URLの有効期間（秒）。1から43200の範囲です。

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

*bytes*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    data = client.volumes.read_bytes(
        "incoming",
        "samples/records.parquet",
        expire_seconds=600,
    )
    print(len(data))
```
