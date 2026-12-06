---
title: "get_compaction_plans() | Rust"
slug: /rust/rust/Management-get_compaction_plans
sidebar_label: "get_compaction_plans()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Compaction アクションに対して生成された実行プラン、またはリクエストでコレクション名を指定して選択した場合に、コレクションにまだ保持されているすべての Compaction タスクを取得します。 | Rust"
type: origin
token: shared-Management-get_compaction_plans
displayed_sidebar: rustSidebar

---

# get_compaction_plans()

Compaction アクションに対して生成された実行プラン、またはリクエストでコレクション名を指定して選択した場合に、コレクションにまだ保持されているすべての Compaction タスクを取得します。

```rust
pub async fn get_compaction_plans(&self, request: GetCompactionPlansRequest) -> Result<GetCompactionPlansResponse>
```

## リクエスト構文\{#request-syntax}

```rust
let request = GetCompactionPlansRequest::builder()
    .compaction_id(compaction_id)
    .build()?;
```

**リクエストフィールド:**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合はデフォルトデータベースを使用します。これは、`collection_name` で保持中のタスクを選択した場合にのみ適用されます。

- `compaction_id: i64`

    [Compact](./Management-compact) で返される Compaction アクションの識別子です。`collection_name` が設定されていない場合は、0 より大きい値である必要があります。

- `collection_name: Option<String>`

    保持中の Compaction タスクが返されるコレクションの名前です。設定すると、選択基準として `compaction_id` を置き換えます。また、0 以外の `compaction_id` と組み合わせることはできません。

**戻り値の型:**

*Result\<GetCompactionPlansResponse\>*

**戻り値:**

Compaction の状態とマージプランを含む **GetCompactionPlansResponse** です。操作が失敗した場合は `Error` を返します。

```rust
GetCompactionPlansResponse
    compaction_id() // -> i64
    collection_name() // -> &str
    state() // -> CompactionStateCode
    merges() // -> &[CompactionMerge]
```

**メソッド:**

<NextChannel action="exclude">

- `compaction_id()` (*i64*) -

    リクエストからそのまま返される Compaction ID です。コレクション名で保持中のタスクを選択した場合は `0` です。

- `collection_name()` (*&str*) -

    保持中のタスクを選択するために使用されたコレクション名です。リクエストで 1 つの Compaction ID を選択した場合は、空の文字列になります。

- `state()` (*CompactionStateCode*) -

    Compaction アクションの集約状態です。詳細は、[CompactionStateCode](./Management-CompactionStateCode) を参照してください。

- `merges()` (*&[CompactionMerge]*) -

    アクションによって生成された Compaction タスクまたはマージプランです。詳細は、[CompactionMerge](./Management-CompactionMerge) を参照してください。

</NextChannel>

<NextChannel action="include">

- `compaction_id()` (*i64*)

    リクエストからそのまま返される Compaction ID です。コレクション名で保持中のタスクを選択した場合は `0` です。

- `collection_name()` (*&str*)

    保持中のタスクを選択するために使用されたコレクション名です。リクエストで 1 つの Compaction ID を選択した場合は、空の文字列になります。

- `state()` (*CompactionStateCode*)

    Compaction アクションの集約状態です。詳細は、[CompactionStateCode](./Management-CompactionStateCode) を参照してください。

- `merges()` (*&[CompactionMerge]*)

    アクションによって生成された Compaction タスクまたはマージプランです。詳細は、[CompactionMerge](./Management-CompactionMerge) を参照してください。

</NextChannel>

## 例\{#example}

```rust
let request = GetCompactionPlansRequest::builder()
    .compaction_id(compaction_id)
    .build()?;
let resp = client.get_compaction_plans(request).await?;
println!("merges: {}", resp.merges().len());
```
