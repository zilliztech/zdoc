---
title: "delete_files() | Cloud"
slug: /cloud-sdk/services/volumes/delete_files
sidebar_label: "delete_files()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "マネージドボリュームからファイルまたはディレクトリプレフィックスを削除し、削除が完了するまで待機します。 | Cloud"
sidebar_position: 479
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# delete_files()

マネージドボリュームからファイルまたはディレクトリプレフィックスを削除し、削除が完了するまで待機します。

明示的な引数を渡すか、`volume://<volume_name>/<path>` URI を指定します。ディレクトリが非常に大きい場合、サーバーはリクエストごとの時間予算を使い果たし、`truncated=True` を返すことがあります。その場合、この操作はプレフィックス配下のすべてのオブジェクトが削除されるまで同期バッチ削除呼び出しを繰り返します。

## Request syntax\{#request-syntax}

```python
delete_files(
    volume_name: str,
    prefix: str | None = None,
    dir: bool = False,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> dict[str, Any]
```

**PARAMETERS:**

- **volume_name** (*str*) -

    **[REQUIRED]**

    ファイルを削除するボリュームの名前。
- **prefix** (*str | None*) -

    ファイルまたはディレクトリプレフィックスへの相対パス。
- **dir** (*bool*) -

    ディレクトリプレフィックスを再帰的に削除するには true に設定し、単一ファイルを削除するには false に設定します。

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
    result = client.volumes.delete_files(
        volume_name="incoming",
        prefix="samples/",
        dir=True,
    )
```
