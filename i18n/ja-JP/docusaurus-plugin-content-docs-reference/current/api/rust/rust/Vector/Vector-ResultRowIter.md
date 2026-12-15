---
title: "ResultRowIter | Rust"
slug: /rust/rust/Vector-ResultRowIter
sidebar_label: "ResultRowIter"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "検索、ハイブリッド検索、クエリ、または取得結果の行に対する借用イテレーターです。対応するレスポンスの `rows()` から返され、`ResultRow` 値を生成し、列指向の結果データからフィールド値を直接読み取ります。 | Rust"
type: origin
token: shared-Vector-ResultRowIter
displayed_sidebar: rustSidebar

---

# ResultRowIter

検索、ハイブリッド検索、クエリ、または取得結果の行に対する借用イテレーターです。対応するレスポンスの `rows()` から返され、`ResultRow` 値を生成し、列指向の結果データからフィールド値を直接読み取ります。

```rust
pub struct ResultRowIter<'a>
```

このイテレーターは、`Item = ResultRow<'a>` を持つ `Iterator` を実装し、`ExactSizeIterator` と `FusedIterator` も実装しています。

**メソッド：**

- `next()`

    結果内の次の `ResultRow` を返し、行が尽きた場合は `None` を返します。

- `size_hint()`

    イテレーターに残っている行数を返します。

### ResultRow\{#resultrow}

イテレーターが生成する各要素は、1 つの行に対する借用された型保持ビューです。次のアクセサーを公開します。

- `index()` (*usize*)

    クエリ結果内での行の 0 始まりの位置です。

- `element_offset()` (*Option&lt;i64&gt;*)

    存在する場合は、一致した要素の親である struct-array、`ArrayOfVector`、または配列フィールド内でのオフセットです。

- `to_entity_row()` (*Result&lt;EntityRow&gt;*)

    行を所有された JSON オブジェクトとして実体化します。詳細は、[EntityRow](./Vector-EntityRow) を参照してください。

- `get(name)` (*Result&lt;ResultValue&lt;'a&gt;&gt;*)

    指定したフィールドの借用された型保持値です。コンパイル時にフィールド型が不明な場合に役立ちます。

- `is_null(name)` (*Result&lt;bool&gt;*)

    この行で指定したフィールドが null かどうかを示します。

- `get_bool(name)` / `get_i8(name)` / `get_i16(name)` / `get_i32(name)` / `get_i64(name)` / `get_f32(name)` / `get_f64(name)` / `get_str(name)`

    指定したフィールドの型付きスカラーゲッターです。

- `get_array_bool(name)` / `get_array_i8(name)` / `get_array_i16(name)` / `get_array_i32(name)` / `get_array_i64(name)` / `get_array_f32(name)` / `get_array_f64(name)` / `get_array_varchar(name)`

    指定したフィールドの型付き配列ゲッターです。

- `get_struct(name)`

    構造体（ネスト）フィールドを返します。

- `get_float_vector(name)` / `get_binary_vector(name)` / `get_float16_vector(name)` / `get_bfloat16_vector(name)` / `get_sparse_float_vector(name)` / `get_int8_vector(name)`

    指定したフィールドの型付きベクトルゲッターです。

- `get_geometry(name)`

    ジオメトリフィールドを返します。

- `get_timestamptz(name)`

    timestamptz フィールドを返します。

- `get_json(name)`

    JSON フィールドを返します。

## 例\{#example}

```rust
let resp = client.search(request).await?;
for row in resp.rows()? {
    println!("hit #{}", row.index());
}
```
