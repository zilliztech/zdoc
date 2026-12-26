---
title: "StructArray 演算子 | Cloud"
slug: /struct-array-filtering
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "StructArray 演算子は、StructArray フィールド内のスカラーサブフィールドに対する述語を評価することにより、エンティティをフィルタリングします。このページは、element_filter、MATCH_* 演算子ファミリー、および StructArray パスに対する行レベル述語の構文リファレンスとして使用してください。 | Cloud"
type: origin
displayed_sidebar: default
token: shared-struct-array-filtering
sidebar_label: "StructArray"
sidebar_position: 7
custom_edit_url: "https://github.com/milvus-io/milvus-docs/edit/v3.0.x/site/en/userGuide/search-query-get/boolean/struct-array-operators.md"

---

# StructArray 演算子

StructArray 演算子は、StructArray フィールド内のスカラーサブフィールドに対する述語を評価することにより、エンティティをフィルタリングします。このページは、`element_filter`、`MATCH_*` 演算子ファミリー、および StructArray パスに対する行レベル述語の構文リファレンスとして使用してください。

StructArray フィルタリングには、2つの演算子ファミリーと一連の行レベルパス述語があります。

| フィルター形式 | 主な目的 | 結果の動作 |
| --- | --- | --- |
| `element_filter` | スカラー述語を満たす Struct 要素に一致させます。 | 要素レベル検索では、一致したヒットに要素オフセットが含まれる場合があります。行レベルクエリまたはフィルター付き検索では、結果の形式は API と出力フィールドによって異なります。 |
| `MATCH_*` | スカラー述語を満たす Struct 要素の数に基づいてエンティティを選択します。 | 行レベルのフィルタリングです。これらの演算子自体は要素オフセットを返しません。 |
| 行レベルパス述語 | `$[...]` 述語を使用せずに、1つの要素位置をテストしたり、Struct 要素をカウントしたり、要素間でサブフィールド値をテストしたりします。 | 行レベルのフィルタリングです。これらの述語は要素オフセットを返しません。 |

StructArray 演算子では、スカラーサブフィールドと配列サブフィールドを使用します。ベクトルサブフィールドはベクトル検索パスで使用され、スカラー述語の入力にはなりません。

## どの演算子を使うべきか\{#when-to-use-which-operator}

フィルタリングの目的に応じて、適切な演算子を選択してください。

| 目的 | 使用するもの |
| --- | --- |
| スカラー条件に一致する要素に要素レベルベクトル検索を制限します。 | `element_filter` |
| 同じ Struct 要素内で複数のスカラー条件に一致させます。 | `element_filter` |
| 少なくとも 1つの Struct 要素が述語を満たすエンティティのみを返します。 | `MATCH_ANY` |
| すべての Struct 要素が述語を満たすエンティティのみを返します。 | `MATCH_ALL` |
| 少なくとも、最大で、またはちょうど `N` 個の Struct 要素が述語を満たすエンティティのみを返します。 | `MATCH_LEAST`、`MATCH_MOST`、または `MATCH_EXACT` |
| 特定の位置（最初のチャンクなど）にある Struct 要素を確認します。 | `chunks[0][section]` などの位置指定パス |
| エンティティ内の Struct 要素数でフィルタリングします。 | `array_length(chunks)` |
| 同じ要素に対する条件を組み合わせずに、いずれかの Struct 要素がサブフィールド値を持つかどうかを確認します。 | `chunks[section]` などのサブフィールドパスに対する `array_contains`、`array_contains_any`、または `array_contains_all` |

## サンプルデータ\{#example-data}

以下の部分的なエンティティ例は、**エンティティ A** と **エンティティ B** の `chunks` フィールドのみを示しています。これらは完全な挿入ペイロードではありません。

**エンティティ A**:

```json
{
    "chunks": [
        {
            "section": "index",
            "quality_score": 0.74,
            "has_code": true
        },
        {
            "section": "index",
            "quality_score": 0.72,
            "has_code": true
        },
        {
            "section": "index",
            "quality_score": 0.83,
            "has_code": true
        },
        {
            "section": "index",
            "quality_score": 0.87,
            "has_code": true
        }
    ]
}
```

**エンティティ B**:

```json
{
    "chunks": [
        {
            "section": "index",
            "quality_score": 0.95,
            "has_code": true
        },
        {
            "section": "index",
            "quality_score": 0.92,
            "has_code": true
        },
        {
            "section": "index",
            "quality_score": 0.97,
            "has_code": true
        }
    ]
}
```

## 要素フィルター\{#element-filter}

`element_filter(structArrayField, predicate)` を使用して、StructArray フィールド内の Struct 要素に一致させます。

述語内では、`$[subfield]` を使用して現在の Struct 要素のスカラーサブフィールドを参照します。

```text
element_filter(chunks, $[section] == "index")
```

エンティティ A とエンティティ B の両方が一致します。示されている 7つの要素はすべて `section` が `"index"` に設定されています。

述語の内部で複数の条件を使用する場合、すべての `$[subfield]` 参照は同じ Struct 要素に適用されます。

```text
element_filter(chunks, $[section] == "index" && $[quality_score] > 0.9)
```

エンティティ B のみが一致します。その 3つの要素はすべて両方の条件を満たしています。

エンティティレベルの述語と `element_filter` を組み合わせる場合は、式の末尾に `element_filter` を配置してください。

```text
# Correct
category == "index" && element_filter(chunks, $[quality_score] > 0.9)

# Incorrect
element_filter(chunks, $[quality_score] > 0.9) && category == "index"
```

`category` の例は、`category` を定義していないサンプルデータとは関係なく、式の順序を説明するものです。

`element_filter` はフィルター式内に 1 回しか出現できません。別の `element_filter` の中に `element_filter` や `MATCH_*` をネストしないでください。

## MATCH ファミリー演算子\{#match-family-operators}

エンティティを選択する基準が、述語を満たす Struct 要素の数である場合は、`MATCH_*` 演算子を使用します。各演算子の意味は次の通りです。

| 演算子 | 意味 |
| --- | --- |
| `MATCH_ANY(field, predicate)` | 少なくとも 1つの Struct 要素が述語を満たします。 |
| `MATCH_ALL(field, predicate)` | すべての Struct 要素が述語を満たします。 |
| `MATCH_LEAST(field, predicate, threshold=N)` | 少なくとも `N` 個の Struct 要素が述語を満たします。 |
| `MATCH_MOST(field, predicate, threshold=N)` | 最大で `N` 個の Struct 要素が述語を満たします。 |
| `MATCH_EXACT(field, predicate, threshold=N)` | ちょうど `N` 個の Struct 要素が述語を満たします。 |

`MATCH_ANY` と `element_filter` はどちらも、少なくとも 1つの Struct 要素が述語を満たすことを表現できます。行レベルフィルタリングのみが必要な場合は `MATCH_ANY` を使用してください。要素レベルベクトル検索に参加する Struct 要素をフィルタリングするなど、要素レベルの制約が必要な場合は `element_filter` を使用してください。

### MATCH_ANY\{#matchany}

`MATCH_ANY` は、StructArray 内の少なくとも 1つの要素が述語を満たす場合に `true` と評価されます。

```text
MATCH_ANY(chunks, $[section] == "index")
```

エンティティ A とエンティティ B はどちらも、`section` が `"index"` に設定された要素が少なくとも 1つあるため一致します。

空の StructArray に対しては、`MATCH_ANY` は `false` を返します。

### MATCH_ALL\{#matchall}

`MATCH_ALL` は、StructArray 内のすべての要素が述語を満たす場合に `true` と評価されます。

```text
MATCH_ALL(chunks, $[has_code] == true)
```

示されているすべての要素で `has_code` が `true` に設定されているため、エンティティ A とエンティティ B の両方が一致します。

空の StructArray に対しては、`MATCH_ALL` は `true` を返します。

### MATCH_LEAST\{#matchleast}

`MATCH_LEAST` は、述語を満たす要素数が `threshold` 以上である場合に `true` と評価されます。

```text
MATCH_LEAST(chunks, $[quality_score] > 0.9, threshold=2)
```

エンティティ B のみが一致します。エンティティ A には条件を満たす要素が 0 個、エンティティ B には 3 個あります。

`MATCH_LEAST` では、`threshold` は正の整数である必要があります。

### MATCH_MOST\{#matchmost}

`MATCH_MOST` は、述語を満たす要素数が `threshold` 以下である場合に `true` と評価されます。

```text
MATCH_MOST(chunks, $[has_code] == true, threshold=1)
```

どちらのエンティティも一致しません。エンティティ A には条件を満たす要素が 4 個、エンティティ B には 3 個あります。

`MATCH_MOST` では、`threshold` は 0 または正の整数にできます。

### MATCH_EXACT\{#matchexact}

`MATCH_EXACT` は、述語を満たす要素数が `threshold` と正確に等しい場合に `true` と評価されます。

```text
MATCH_EXACT(chunks, $[section] == "filter", threshold=1)
```

どちらのエンティティにも `section` が `"filter"` に設定された要素がないため、一致しません。

`MATCH_EXACT` では、`threshold` は 0 または正の整数にできます。

## StructArray パスに対する行レベル述語\{#row-level-predicates-on-structarray-paths}

`element_filter` と `MATCH_*` に加えて、通常のフィルター式では StructArray フィールドまたはそのスカラーサブフィールドの 1つを直接参照できます。これらの述語はエンティティレベルで評価され、要素オフセットを返しません。

### サブフィールドアクセス\{#subfield-access}

#### 位置による Struct 要素へのアクセス\{#access-a-struct-element-by-position}

`structArrayField[index][subfield]` を使用して、0 から始まる位置にある Struct 要素の 1つのスカラーサブフィールドを参照します。位置を先に書き、その後にサブフィールド名を記述します。逆順のパス `chunks[quality_score][0] > 0.8` は無効です。

たとえば、最初の要素の品質スコアをテストします。

```text
chunks[0][quality_score] > 0.8
```

この式に一致するのはエンティティ B のみです。

```text
# The first chunk belongs to the "index" section.
chunks[0][section] == "index"

# The second chunk has a high quality score.
chunks[1][quality_score] > 0.9

# The first chunk is on page 1, 2, or 3.
chunks[0][page] in [1, 2, 3]

# Chained range on a positional path.
0.8 < chunks[0][quality_score] < 0.95
```

エンティティ A とエンティティ B では、最初のセクション述語は両方のエンティティに一致し、2 番目のスコア述語はエンティティ B のみに一致し、厳密なスコア範囲はどちらにも一致しません。`page` 述語は一般的な例であり、サンプルデータには `page` が定義されていません。

位置指定パスでは、スカラーサブフィールドに対する比較、`in`、`not in`、および連鎖範囲述語がサポートされます。エンティティの StructArray フィールドにその位置の要素がない場合、そのエンティティは一致しません。

### ARRAY 演算子\{#array-operators}

#### 位置による配列サブフィールドへのアクセス\{#access-array-subfields-by-position}

位置指定パスは、スカラー `ARRAY` サブフィールドも参照できます。`chunks[0][tags]` は最初の Struct 要素の内側の配列です。配列リテラルとの `==` および `!=`、`array_contains`、`array_contains_any`、`array_contains_all`、`array_length` をサポートします。これに対する比較演算子、`in`、`like`、および算術演算は拒否されます。

```python
# The first chunk is tagged "tuning".
array_contains(chunks[0][tags], "tuning")

# The first chunk has exactly these tags, in this order.
chunks[0][tags] == ["search", "tuning"]

# The first chunk has at least two tags.
array_length(chunks[0][tags]) >= 2
```

配列サブフィールドパス全体に対する `array_contains*`、`==`、および `!=`（たとえば `array_contains(chunks[tags], "tuning")`）は、そのパスが Struct 要素ごとに 1つの内側の配列を保持するため、拒否されます。代わりに `MATCH_ANY(chunks, array_contains($[tags], "tuning"))` を使用してください。

#### Struct 要素をカウントする\{#count-struct-elements}

`array_length(structArrayField)` を使用して、エンティティ内の Struct 要素数でフィルタリングします。`array_length(chunks[section])` など、サブフィールドパスに対する `array_length` は、各サブフィールドが Struct 要素ごとに 1つの値を保持するため、同じ数を返します。

```text
# Articles with at least three chunks.
array_length(chunks) >= 3

# Articles with exactly one chunk.
array_length(chunks) == 1
```

親フィールドのカウント述語では、`>= 3` の場合は両方のエンティティが一致し、`== 1` の場合はどちらも一致しません。サブフィールドパスで値をカウントすることもできます。

```text
ARRAY_LENGTH(chunks[quality_score]) == 3
```

`quality_score` サブフィールドに 3つの値があるため、エンティティ B のみが一致します。

#### 要素間でのサブフィールド値のテスト\{#test-subfield-values-across-elements}

たとえば、いずれかの品質スコアが `0.74` に等しいかどうかをテストします。

```text
ARRAY_CONTAINS(chunks[quality_score], 0.74)
```

一致するのはエンティティ A のみです。

スカラーサブフィールドパスで `array_contains`、`array_contains_any`、または `array_contains_all` を使用して、エンティティ内のすべての Struct 要素にわたってそのサブフィールドの値をテストします。各サブフィールドパスは個別に評価されるため、異なるサブフィールドに対する条件は、異なる Struct 要素によって満たされる可能性があります。

```text
# At least one chunk belongs to the "index" section.
array_contains(chunks[section], "index")

# At least one chunk belongs to the "index" or the "search" section.
array_contains_any(chunks[section], ["index", "search"])

# The chunks cover both the "index" and the "search" sections,
# not necessarily in the same chunk.
array_contains_all(chunks[section], ["index", "search"])
```

サンプルデータでは、`array_contains` 式と `array_contains_any` 式は両方のエンティティに一致します。`array_contains_all` 式は、どちらのエンティティにも `"search"` セクションがないため、どちらにも一致しません。これらの例は、異なるサブフィールド上の条件が異なる要素によって満たされることを示すものではありません。

`array_contains(chunks[section], "index")` は、`MATCH_ANY(chunks, $[section] == "index")` と同じエンティティを選択します。複数の条件を同じ Struct 要素に対して満たす必要がある場合は、`MATCH_*` または `element_filter` を使用してください。`$[...]` 述語は要素ごとに評価されるためです。

### NULL 許容の StructArray フィールドが null かどうかのテスト\{#test-whether-a-nullable-structarray-field-is-null}

NULL 許容の StructArray フィールドに対して `IS NULL` または `IS NOT NULL` を使用し、フィールド値全体をテストします。NULL は StructArray フィールド全体に適用されるため、これらの述語はフィールド名のみを受け入れ、サブフィールドパスは受け入れません。

```text
# Entities that have no chunks value.
chunks is null

# Entities that have a chunks value.
chunks is not null
```

適用可能性については、[NULL 許容と動的スキーマの制限](./struct-array-limits#nullable-and-dynamic-schema-limits) を参照してください。エンティティ A とエンティティ B はどちらも NULL 以外の StructArray 値を持っています。

## サポートされる述語\{#supported-predicates}

`$[...]` 構文は、現在の Struct 要素のスカラー値を表します。述語のサポートは、スカラーサブフィールドの型によって異なります。

| サブフィールド型 | 要素レベル述語のサポート |
| --- | --- |
| `BOOL` | `$[has_code] == true` や `!($[has_code] == true)` のようなスカラー述語。`$[has_code]` のような単独の boolean 式は避けてください。 |
| `INT8`、`INT16`、`INT32`、`INT64` | 比較、連鎖範囲、`in`、`not in`、`+`、`-`、`*`、`/`、`%` を使った算術式の後に比較を続ける形式、および論理結合。 |
| `FLOAT`、`DOUBLE` | 比較、連鎖範囲、`in`、`not in`、`+`、`-`、`*`、`/` を使った算術式の後に比較を続ける形式、および論理結合。浮動小数点サブフィールドでは `%` 演算子はサポートされません。 |
| `VARCHAR` | 文字列比較、連鎖範囲、`in`、`not in`、`like`、`=~`、`!~`、および論理結合。 |
| スカラー `ARRAY` サブフィールド | `$[tags]` に対する `array_contains`、`array_contains_any`、`array_contains_all`、`array_length` に加えて、`$[tags] is null` と `$[tags] is not null` を使用できます。`$[tags]` に対する比較演算子、`in`、および `like` は拒否されます。 |
| 要素レベルの null を許容するサブフィールド | `$[subfield] is null` と `$[subfield] is not null` は、現在の Struct 要素内の値が null かどうかをテストします。null 値を保持できないサブフィールドでは、`is null` は常に false です。 |
| ベクトルサブフィールド | `$[...]` スカラー述語の入力としてはサポートされません。ただし、要素レベルの null を許容するベクトルサブフィールドに対する `$[emb] is null` と `$[emb] is not null` は例外です。代わりに、EmbeddingList 検索または要素レベルベクトル検索でベクトルサブフィールドを使用してください。 |

`&&`、`||`、`!` などの論理演算子は述語式に適用されます。たとえば、`!$[has_code]` ではなく `!($[has_code] == true)` と記述してください。

## 要素レベル述語における null 値\{#null-values-in-element-level-predicates}

要素レベルの null を許容するサブフィールドは、Struct 要素内で null 値を保持できます。StructArray 述語では、null 値は三値論理に従います。

- null のサブフィールド値に対する比較、`in`、`like`、または算術述語は、false ではなく unknown になります。`&&`、`\|\|`、および `!` は unknown の結果を伝播するため、`$[lang]` が null の場合、`!($[lang] == "en")` は引き続き unknown です。

- `element_filter` は、述語が true である Struct 要素のみを保持します。unknown の要素は一致しません。

- `MATCH_*` は、unknown の要素を不一致としてカウントします。いずれかの要素が unknown の場合、`MATCH_ALL` は false になりますが、空の StructArray は引き続き `MATCH_ALL` を満たします。

- `$[subfield] is null` と `$[subfield] is not null` は常に true または false になります。これらは現在の要素の有効性を読み取るため、`$[lang] is null` は `lang` 値が null である要素に正確に一致します。

- 配列サブフィールドでは、`$[tags]` に対する `array_contains*` は内側の null 値をスキップし、内側の配列が null の場合とは決して一致しません。`array_length($[tags])` は内側の null 値をカウントし、`$[tags] is null` は内側の配列が null の場合にのみ true になります。

```python
# Chunks whose language is unknown.
element_filter(chunks, $[lang] is null)

# Entities where every chunk has a detected language.
MATCH_ALL(chunks, $[lang] is not null)

# Entities with at least one chunk tagged "tuning".
MATCH_ANY(chunks, array_contains($[tags], "tuning"))
```

行レベルの位置指定パスも同じルールに従います。最初の要素の `lang` 値が null の場合、エンティティにその位置の要素がない場合、または StructArray フィールドが null の場合、`chunks[0][lang] == "en"` は unknown になるため、エンティティは一致しません。

<NextChannel action="include">

### StructArray 要素内でベクトルが欠落しているエンティティを検索する\{#find-entities-with-missing-vectors-in-structarray-elements}

各製品が説明の一部を `chunks` という名前の StructArray フィールドに格納しているとします。各チャンクには `embedding` という名前のベクトルサブフィールドがあり、ベクトルが欠落している場合は NULL を許容します。製品 A には 2つのチャンクがあり、そのうち 1つでベクトルが欠落しています。製品 B の 2つのチャンクにはどちらもベクトルがあります。

スキーマの設定については、[Struct 要素での null 値の許容](./create-struct-array#allow-null-values-in-struct-elements) を参照してください。

ベクトルが欠落しているチャンクを少なくとも 1つ持つ製品を検索するには、このフィルターを `query()` に渡します。

```text
MATCH_ANY(chunks, $[embedding] IS NULL)
```

`$[embedding]` は現在のチャンク内のベクトルを参照します。`MATCH_ANY` は、チャンクの少なくとも 1つに NULL ベクトルがある製品を選択します。クエリは製品 A を返します。

## VARCHAR サブフィールドに対するテキストマッチ\{#text-matching-on-varchar-subfields}

Milvus v3.0.x と互換性のあるクラスターでは、`enable_analyzer=True` と `enable_match=True` の両方を設定したスカラー `VARCHAR` サブフィールドは、`element_filter` 内および 5つすべての `MATCH_*` 数量子（`MATCH_ANY`、`MATCH_ALL`、`MATCH_LEAST`、`MATCH_MOST`、`MATCH_EXACT`）で `TEXT_MATCH`、`PHRASE_MATCH`、`TEXT_MATCH_FUZZY` をサポートします。

これらの関数は、トップレベルの `VARCHAR` フィールドと同じアナライザー設定と、`minimum_should_match`、フレーズの `slop`、`max_edit_distance` などのパラメーター（いずれも整数である必要があります）を受け入れます。

```python
# Keyword match with minimum_should_match
element_filter(chunks, TEXT_MATCH($[text], "vector index", minimum_should_match=2))

# A review element must be English AND contain the exact phrase
MATCH_ANY(reviews, $[lang] == "en" && PHRASE_MATCH($[body], "new york"))

# Phrase match with slop combined with another subfield predicate
MATCH_ANY(chunks, $[section] == "index" && PHRASE_MATCH($[text], "vector index", 2))

# Exact count of elements matching a phrase
MATCH_EXACT(chunks, PHRASE_MATCH($[text], "hybrid search", 1), threshold=1)

# Fuzzy text match with max_edit_distance
MATCH_ANY(chunks, TEXT_MATCH_FUZZY($[text], "vectro", max_edit_distance=1))
```

次の動作と制約に注意してください。

- **同一要素の条件**: `element_filter` または `MATCH_*` 述語で `&&` を使用して複数のサブフィールド条件を組み合わせる場合、すべての条件は同じ Struct 要素で満たされる必要があります。`MATCH_ANY(reviews, $[lang] == "en" && PHRASE_MATCH($[body], "new york"))` は、1つのレビュー要素で `lang` が `"en"` に設定され、その `body` に `"new york"` というフレーズが正確に含まれている場合にのみ、エンティティを選択します。本文が異なる英語のレビューと、本文にそのフレーズを含む別のレビューの両方があっても、フィルターには一致しません。

- **要素ごとのインデックス作成とフレーズの分離**: 各 Struct 要素は、要素オフセット順にそれぞれ別のドキュメントとしてインデックス化されます。フレーズの位置は個々の要素内で分離されているため、どのような slop 値であっても、フレーズが 2つの別個の要素にまたがって一致することはありません。たとえば、2つの別個の要素に格納されたレビュー本文 `"new"` と `"york"` は、`PHRASE_MATCH($[body], "new york")` を満たすことはありません。

- **null と空配列のセマンティクス**: null のサブフィールド値は、要素の位置と有効性を保持し、前述の要素レベルの null ルールに従います。述語は unknown になり、外側の数量子はその要素を不一致としてカウントします（[要素レベル述語における null 値](#null-values-in-element-level-predicates) を参照）。空の StructArray の要素数は 0 で、`MATCH_ANY` は `false` を返しますが、`MATCH_ALL` は `true` を返します。

- **追加されたサブフィールド**: テキストマッチは、アナライザーフラグを設定した状態で既存のコレクションに追加されたスカラー `VARCHAR` サブフィールドでも機能します。サブフィールドの追加より前に存在していた Struct 要素は null 値として読み取られ、テキスト述語に一致することはありません。

- **アナライザー**: 単一のアナライザーを `analyzer_params` で設定します。`multi_analyzer_params` は StructArray の `VARCHAR` サブフィールドではサポートされず、テキストハイライト（`LexicalHighlighter`）も同様にサポートされていません。

- **適用範囲**: テキストマッチ関数は、`element_filter` または `MATCH_*` 内にある StructArray のスカラー `VARCHAR` サブフィールドでのみサポートされます。トップレベルの `Array<VARCHAR>` フィールド、ネストされた配列サブフィールド、または `element_filter` / `MATCH_*` の外にある `$[subfield]` 式ではサポートされません。

- **レガシーコレクション**: StructArray のテキストマッチに対応する前に作成され、`enable_analyzer` または `enable_match` が保存されている `VARCHAR` サブフィールドは、非アクティブのままです。

</NextChannel>

## サポートされない述語\{#unsupported-predicates}

要素レベルの `$[...]` 述語は次をサポートしません。

<NextChannel action="exclude">

- `text_match(field, "...")` や `phrase_match(field, "...")` などのテキストマッチ関数。

- JSON パス構文、JSON パスに対する `exists`、または `json_contains`、`json_contains_all`、`json_contains_any` などの JSON 関数。

- スカラーサブフィールドの `$[subfield]` に対する `array_contains`、`array_contains_all`、`array_contains_any`、`array_length` などの配列コンテナ関数。代わりに、行レベル述語の `chunks[section]` などのサブフィールドパスでこれらの関数を使用してください。スカラー `ARRAY` サブフィールドの `$[tags]` ではサポートされます。


- `$[tags][0]` などの配列サブフィールドへの添字アクセス、および `$[tags]` に対する `like`。

- Geometry / GIS 関数。

- Timestamptz 式。

- `random_sample(...)`。

- フィールドレベルのベクトル述語。

- 特定の関数シグネチャと実行パスが StructArray 要素レベル述語を明示的にサポートしている場合を除き、汎用フィルター関数呼び出し。

</NextChannel>

<NextChannel action="include">

- JSON パス構文、JSON パスに対する `exists`、または `json_contains`、`json_contains_all`、`json_contains_any` などの JSON 関数。

- スカラーサブフィールドの `$[subfield]` に対する `array_contains`、`array_contains_all`、`array_contains_any`、`array_length` などの配列コンテナ関数。代わりに、行レベル述語の `chunks[section]` などのサブフィールドパスでこれらの関数を使用してください。スカラー `ARRAY` サブフィールドの `$[tags]` ではサポートされます。


- `$[tags][0]` などの配列サブフィールドへの添字アクセス、および `$[tags]` に対する `like`。

- Geometry / GIS 関数。

- Timestamptz 式。

- `random_sample(...)`。

- フィールドレベルのベクトル述語。

- 特定の関数シグネチャと実行パスが StructArray 要素レベル述語を明示的にサポートしている場合を除き、汎用フィルター関数呼び出し。

</NextChannel>

## 構文ルール\{#syntax-rules}

次の構文ルールに従ってください。

- `MATCH_*` 演算子名では大文字と小文字を区別しません。

- `$[subfield]` は `element_filter` または `MATCH_*` 述語の内部でのみ使用してください。たとえば、`array_length($[section])` は拒否されます。

- `$[subfield]` を JSON パス、配列コンテナ、またはベクトルフィールド参照として使用しないでください。

- 別の StructArray 演算子の内部に `element_filter` や `MATCH_*` をネストしないでください。

- `MATCH_LEAST`、`MATCH_MOST`、`MATCH_EXACT` では、名前付きの `threshold=N` を使用してください。

- 位置指定パスでは、サブフィールド名の前に要素位置を記述します。`chunks[0][section]` と記述し、`chunks[section][0]` とは記述しません。

- `IS NULL` と `IS NOT NULL` は、`chunks is null` などの StructArray フィールド全体に対してのみ使用するか、`element_filter` または `MATCH_*` 内の `$[subfield]` に対して使用してください。`chunks[section]` などのサブフィールドパスでは使用しないでください。


- 配列サブフィールドに添字アクセスしないでください。`$[tags][0]` と `chunks[0][tags][0]` はサポートされません。

- 空の StructArray に対する `MATCH_ANY` は `false` を返します。

- 空の StructArray に対する `MATCH_ALL` は `true` を返します。

## 参考情報\{#see-also}

関連するガイダンスについては、次を参照してください。

- [StructArray を使用したフィルター付き検索](./filtered-search-with-struct-arrays)

- [StructArray を使用した基本ベクトル検索](./search-with-struct-array)

- [StructArray フィールドのインデックス作成](./index-struct-array)

- [StructArray の制限](./struct-array-limits)
