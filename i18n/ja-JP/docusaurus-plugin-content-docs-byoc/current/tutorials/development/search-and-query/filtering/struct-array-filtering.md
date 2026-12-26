---
title: "StructArray 演算子 | BYOC"
slug: /struct-array-filtering
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "StructArray 演算子は、StructArray フィールド内のスカラーサブフィールドで述語を評価してエンティティをフィルタリングします。このページを、element_filter、MATCH_* 演算子ファミリー、および StructArray パスに対する行レベル述語の構文リファレンスとして使用してください。 | BYOC"
type: origin
displayed_sidebar: default
token: shared-struct-array-filtering
sidebar_label: "StructArray"
sidebar_position: 7
custom_edit_url: "https://github.com/milvus-io/milvus-docs/edit/v3.0.x/site/en/userGuide/search-query-get/boolean/struct-array-operators.md"

---

# StructArray 演算子

StructArray 演算子は、StructArray フィールド内のスカラーサブフィールドで述語を評価してエンティティをフィルタリングします。このページを、`element_filter`、`MATCH_*` 演算子ファミリー、および StructArray パスに対する行レベル述語の構文リファレンスとして使用してください。

StructArray のフィルタリングには、2つの演算子ファミリーと、一連の行レベルパス述語があります。

| フィルター形式 | 主な目的 | 結果の動作 |
| --- | --- | --- |
| `element_filter` | スカラー述語を満たす Struct 要素を照合します。 | 要素レベルの検索では、一致したヒットに要素オフセットが含まれる場合があります。行レベルのクエリまたはフィルター検索では、結果の形式は API と出力フィールドによって異なります。 |
| `MATCH_*` | スカラー述語を満たす Struct 要素の数に基づいてエンティティを選択します。 | 行レベルのフィルタリングです。これらの演算子自体は要素オフセットを返しません。 |
| 行レベルのパス述語 | `$[...]` 述語を使用せずに、1つの要素位置をテストする、Struct 要素をカウントする、または要素全体でサブフィールド値をテストします。 | 行レベルのフィルタリングです。これらの述語は要素オフセットを返しません。 |

StructArray 演算子では、スカラーサブフィールドと配列サブフィールドを使用します。ベクトルサブフィールドはベクトル検索パスで使用され、スカラー述語の入力ではありません。

## 使用する演算子の選択\{#when-to-use-which-operator}

フィルタリングの目的に応じて演算子を選択します。

| 目的 | 使用する演算子 |
| --- | --- |
| 要素レベルのベクトル検索を、スカラー条件に一致する要素に制限します。 | `element_filter` |
| 同じ Struct 要素内で複数のスカラー条件を照合します。 | `element_filter` |
| 少なくとも1つの Struct 要素が述語を満たすエンティティのみを返します。 | `MATCH_ANY` |
| すべての Struct 要素が述語を満たすエンティティのみを返します。 | `MATCH_ALL` |
| 述語を満たす Struct 要素の数が `N` 個以上・以下・完全一致のいずれかに該当するエンティティのみを返します。 | `MATCH_LEAST`、`MATCH_MOST`、または `MATCH_EXACT` |
| 最初のチャンクなど、特定の位置にある Struct 要素を確認します。 | `chunks[0][section]` などの位置パス |
| エンティティ内の Struct 要素数でフィルタリングします。 | `array_length(chunks)` |
| 同じ要素の条件を組み合わせずに、いずれかの Struct 要素がサブフィールド値を持つかどうかを確認します。 | `chunks[section]` などのサブフィールドパスに対する `array_contains`、`array_contains_any`、または `array_contains_all` |

## 例データ\{#example-data}

以下の部分的なエンティティ例では、**エンティティ A** と **エンティティ B** の `chunks` フィールドのみを示します。完全な挿入ペイロードではありません。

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

`element_filter(structArrayField, predicate)` を使用して、StructArray フィールド内の Struct 要素を照合します。

述語内では、`$[subfield]` を使用して現在の Struct 要素のスカラーサブフィールドを参照します。

```text
element_filter(chunks, $[section] == "index")
```

エンティティ A とエンティティ B の両方が一致します。示されている7つの要素すべてで `section` が `"index"` に設定されているためです。

述語内で複数の条件を使用する場合、すべての `$[subfield]` 参照が同じ Struct 要素に適用されます。

```text
element_filter(chunks, $[section] == "index" && $[quality_score] > 0.9)
```

エンティティ B のみが一致します。その3つの要素すべてが両方の条件を満たすためです。

エンティティレベルの述語を `element_filter` と組み合わせる場合は、式の末尾に `element_filter` を配置します。

```text
# Correct
category == "index" && element_filter(chunks, $[quality_score] > 0.9)

# Incorrect
element_filter(chunks, $[quality_score] > 0.9) && category == "index"
```

`category` の例は、`category` が定義されていない例データとは別に、式の順序を示すものです。

`element_filter` はフィルター式内で1回のみ使用できます。`element_filter` または `MATCH_*` を別の `element_filter` 内にネストしないでください。

## Match ファミリー演算子\{#match-family-operators}

述語を満たす Struct 要素の数に基づいてエンティティを選択する場合は、`MATCH_*` 演算子を使用します。各演算子の意味は以下の通りです。

| 演算子 | 意味 |
| --- | --- |
| `MATCH_ANY(field, predicate)` | 少なくとも1つの Struct 要素が述語を満たします。 |
| `MATCH_ALL(field, predicate)` | すべての Struct 要素が述語を満たします。 |
| `MATCH_LEAST(field, predicate, threshold=N)` | 少なくとも `N` 個の Struct 要素が述語を満たします。 |
| `MATCH_MOST(field, predicate, threshold=N)` | 最大 `N` 個の Struct 要素が述語を満たします。 |
| `MATCH_EXACT(field, predicate, threshold=N)` | ちょうど `N` 個の Struct 要素が述語を満たします。 |

`MATCH_ANY` と `element_filter` はどちらも、少なくとも1つの Struct 要素が述語を満たすことを表現できます。行レベルのフィルタリングのみが必要な場合は `MATCH_ANY` を使用します。要素レベルのベクトル検索に参加する Struct 要素を絞り込む場合など、要素レベルの制約が必要な場合は `element_filter` を使用します。

### MATCH_ANY\{#matchany}

`MATCH_ANY` は、StructArray 内の少なくとも1つの要素が述語を満たす場合に `true` と評価されます。

```text
MATCH_ANY(chunks, $[section] == "index")
```

エンティティ A とエンティティ B はどちらも、`section` が `"index"` に設定された要素を少なくとも1つ持つため、一致します。

空の StructArray の場合、`MATCH_ANY` は `false` を返します。

### MATCH_ALL\{#matchall}

`MATCH_ALL` は、StructArray 内のすべての要素が述語を満たす場合に `true` と評価されます。

```text
MATCH_ALL(chunks, $[has_code] == true)
```

エンティティ A とエンティティ B はどちらも、示されているすべての要素で `has_code` が `true` に設定されているため、一致します。

空の StructArray の場合、`MATCH_ALL` は `true` を返します。

### MATCH_LEAST\{#matchleast}

`MATCH_LEAST` は、述語を満たす要素の数が `threshold` 以上の場合に `true` と評価されます。

```text
MATCH_LEAST(chunks, $[quality_score] > 0.9, threshold=2)
```

エンティティ B のみが一致します。エンティティ A の条件を満たす要素は 0 個で、エンティティ B は 3 個です。

`MATCH_LEAST` の場合、`threshold` は正の整数である必要があります。

### MATCH_MOST\{#matchmost}

`MATCH_MOST` は、述語を満たす要素の数が `threshold` 以下の場合に `true` と評価されます。

```text
MATCH_MOST(chunks, $[has_code] == true, threshold=1)
```

どちらのエンティティも一致しません。エンティティ A の条件を満たす要素は 4 個で、エンティティ B は 3 個です。

`MATCH_MOST` の場合、`threshold` は 0 または正の整数です。

### MATCH_EXACT\{#matchexact}

`MATCH_EXACT` は、述語を満たす要素の数が `threshold` と正確に一致する場合に `true` と評価されます。

```text
MATCH_EXACT(chunks, $[section] == "filter", threshold=1)
```

どちらのエンティティにも `section` が `"filter"` に設定された要素がないため、どちらも一致しません。

`MATCH_EXACT` の場合、`threshold` は 0 または正の整数です。

## StructArray パスに対する行レベル述語\{#row-level-predicates-on-structarray-paths}

`element_filter` と `MATCH_*` に加えて、通常のフィルター式では StructArray フィールドまたはそのスカラーサブフィールドの1つを直接参照できます。これらの述語はエンティティレベルで評価され、要素オフセットを返しません。

### サブフィールドへのアクセス\{#subfield-access}

#### 位置で Struct 要素にアクセスする\{#access-a-struct-element-by-position}

`structArrayField[index][subfield]` を使用して、0 から始まる位置にある Struct 要素の1つのスカラーサブフィールドを参照します。最初に位置を書き、次にサブフィールド名を書きます。逆順のパス `chunks[quality_score][0] > 0.8` は無効です。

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

エンティティ A とエンティティ B について、最初のセクション述語は両方のエンティティに一致し、2 番目のスコア述語はエンティティ B のみに一致し、厳密なスコア範囲にはどちらも一致しません。`page` 述語は一般的な例であり、例データでは `page` を定義していません。

位置パスは、スカラーサブフィールドに対する比較、`in`、`not in`、および連鎖範囲述語をサポートします。StructArray フィールドにその位置の要素がない場合、エンティティは一致しません。

### ARRAY 演算子\{#array-operators}

#### 位置で配列サブフィールドにアクセスする\{#access-array-subfields-by-position}

位置パスは、スカラーの `ARRAY` サブフィールドも参照できます。`chunks[0][tags]` は最初の Struct 要素の内部配列です。配列リテラルとの `==` および `!=`、`array_contains`、`array_contains_any`、`array_contains_all`、`array_length` をサポートします。比較演算子、`in`、`like`、および算術演算は拒否されます。

```python
# The first chunk is tagged "tuning".
array_contains(chunks[0][tags], "tuning")

# The first chunk has exactly these tags, in this order.
chunks[0][tags] == ["search", "tuning"]

# The first chunk has at least two tags.
array_length(chunks[0][tags]) >= 2
```

`array_contains(chunks[tags], "tuning")` のように配列サブフィールドパス全体に対する `array_contains*`、`==`、`!=` は、そのパスが Struct 要素ごとに1つの内部配列を保持するため拒否されます。代わりに `MATCH_ANY(chunks, array_contains($[tags], "tuning"))` を使用してください。

#### Struct 要素をカウントする\{#count-struct-elements}

`array_length(structArrayField)` を使用して、エンティティ内の Struct 要素数でフィルタリングします。`array_length(chunks[section])` のようにサブフィールドパスに対する `array_length` は、各サブフィールドが Struct 要素ごとに1つの値を保持するため、同じカウントを返します。

```text
# Articles with at least three chunks.
array_length(chunks) >= 3

# Articles with exactly one chunk.
array_length(chunks) == 1
```

親フィールドのカウント述語は、`>= 3` の場合は両方のエンティティに一致し、`== 1` の場合はどちらにも一致しません。サブフィールドパスの値もカウントできます。

```text
ARRAY_LENGTH(chunks[quality_score]) == 3
```

`quality_score` サブフィールドに3つの値があるため、エンティティ B のみが一致します。

#### 要素全体でサブフィールド値をテストする\{#test-subfield-values-across-elements}

たとえば、いずれかの品質スコアが `0.74` と等しいかどうかをテストします。

```text
ARRAY_CONTAINS(chunks[quality_score], 0.74)
```

エンティティ A のみが一致します。

スカラーサブフィールドパスで `array_contains`、`array_contains_any`、または `array_contains_all` を使用して、エンティティ内のすべての Struct 要素にわたるそのサブフィールドの値をテストします。各サブフィールドパスは個別に評価されるため、異なるサブフィールドの条件を異なる Struct 要素が満たすことができます。

```text
# At least one chunk belongs to the "index" section.
array_contains(chunks[section], "index")

# At least one chunk belongs to the "index" or the "search" section.
array_contains_any(chunks[section], ["index", "search"])

# The chunks cover both the "index" and the "search" sections,
# not necessarily in the same chunk.
array_contains_all(chunks[section], ["index", "search"])
```

例データでは、`array_contains` と `array_contains_any` の式は両方のエンティティに一致します。どちらのエンティティにも `"search"` セクションがないため、`array_contains_all` の式はどちらにも一致しません。これらの例は、異なるサブフィールドで異なる要素が条件を満たすことを示すものではありません。

`array_contains(chunks[section], "index")` は `MATCH_ANY(chunks, $[section] == "index")` と同じエンティティを選択します。`$[...]` 述語は要素ごとに評価されるため、複数の条件を同じ Struct 要素で満たす必要がある場合は `MATCH_*` または `element_filter` を使用します。

### null 許容 StructArray フィールドが null かどうかをテストする\{#test-whether-a-nullable-structarray-field-is-null}

null 許容の StructArray フィールドで `IS NULL` または `IS NOT NULL` を使用して、フィールド値全体をテストします。NULL は StructArray フィールド全体に適用されるため、これらの述語はフィールド名のみを受け付け、サブフィールドパスは受け付けません。

```text
# Entities that have no chunks value.
chunks is null

# Entities that have a chunks value.
chunks is not null
```

適用範囲については、[null 許容および動的スキーマの制限](./struct-array-limits#nullable-and-dynamic-schema-limits) を参照してください。エンティティ A とエンティティ B はどちらも NULL ではない StructArray 値を持ちます。

## サポートされる述語\{#supported-predicates}

`$[...]` 構文は、現在の Struct 要素のスカラー値を表します。述語のサポートは、スカラーサブフィールドの型によって異なります。

| サブフィールド型 | 要素レベルの述語サポート |
| --- | --- |
| `BOOL` | `$[has_code] == true` や `!($[has_code] == true)` などのスカラー述語です。`$[has_code]` のような裸のブール式は避けてください。 |
| `INT8`, `INT16`, `INT32`, `INT64` | 比較、連鎖範囲、`in`、`not in`、`+`、`-`、`*`、`/`、または `%` を使用した算術式とそれに続く比較、および論理的な組み合わせです。 |
| `FLOAT`, `DOUBLE` | 比較、連鎖範囲、`in`、`not in`、`+`、`-`、`*`、または `/` を使用した算術式とそれに続く比較、および論理的な組み合わせです。浮動小数点サブフィールドでは `%` 演算子はサポートされません。 |
| `VARCHAR` | 文字列比較、連鎖範囲、`in`、`not in`、`like`、`=~`、`!~`、および論理的な組み合わせです。 |
| スカラーの `ARRAY` サブフィールド | `$[tags]` に対する `array_contains`、`array_contains_any`、`array_contains_all`、`array_length`、および `$[tags] is null` と `$[tags] is not null` です。`$[tags]` に対する比較演算子、`in`、`like` は拒否されます。 |
| 要素ごとに null を許容するサブフィールド | `$[subfield] is null` と `$[subfield] is not null` は、現在の Struct 要素の値が null かどうかをテストします。null 値を保持できないサブフィールドでは、`is null` は常に false です。 |
| ベクトルサブフィールド | 要素ごとに null を許容するベクトルサブフィールドに対する `$[emb] is null` と `$[emb] is not null` を除き、`$[...]` のスカラー述語入力としてはサポートされません。代わりに、EmbeddingList 検索または要素レベルのベクトル検索でベクトルサブフィールドを使用してください。 |

`&&`、`||`、`!` などの論理演算子は述語式に適用されます。たとえば、`!$[has_code]` の代わりに `!($[has_code] == true)` と記述します。

## 要素レベル述語での null 値\{#null-values-in-element-level-predicates}

要素ごとに null を許容するサブフィールドは、Struct 要素内で null 値を保持できます。null 値は StructArray 述語で3値論理に従います。

- null サブフィールド値に対する比較、`in`、`like`、または算術述語は、false ではなく不明になります。`&&`、`\|\|`、`!` は不明の結果を伝播するため、`$[lang]` が null の場合、`!($[lang] == "en")` も依然として不明です。

- `element_filter` は、述語が true の Struct 要素のみを保持します。不明な要素は一致しません。

- `MATCH_*` は不明な要素を不一致としてカウントします。いずれかの要素が不明な場合、`MATCH_ALL` は false ですが、空の StructArray は依然として `MATCH_ALL` を満たします。

- `$[subfield] is null` と `$[subfield] is not null` は常に true または false です。これらは現在の要素の有効性を読み取るため、`$[lang] is null` は `lang` の値が null の要素と正確に一致します。

- 配列サブフィールドでは、`$[tags]` に対する `array_contains*` は null の内部値をスキップし、null の内部配列には決して一致せず、`array_length($[tags])` は null の内部値をカウントし、`$[tags] is null` は null の内部配列の場合にのみ true です。

```python
# Chunks whose language is unknown.
element_filter(chunks, $[lang] is null)

# Entities where every chunk has a detected language.
MATCH_ALL(chunks, $[lang] is not null)

# Entities with at least one chunk tagged "tuning".
MATCH_ANY(chunks, array_contains($[tags], "tuning"))
```

行レベルの位置パスも同じルールに従います。最初の要素の `lang` 値が null の場合、エンティティにその位置の要素がない場合、または StructArray フィールドが null の場合、`chunks[0][lang] == "en"` は不明になるため、エンティティは一致しません。

<NextChannel action="include">

### StructArray 要素でベクトルが欠落しているエンティティを検索する\{#find-entities-with-missing-vectors-in-structarray-elements}

各製品が、説明の各部分を `chunks` という StructArray フィールドに格納しているとします。各チャンクには `embedding` というベクトルサブフィールドがあり、ベクトルが欠落している場合は NULL を許容します。製品 A には 2 つのチャンクがあり、そのうち 1 つはベクトルが欠落しています。製品 B の両方のチャンクにはベクトルがあります。

スキーマの設定については、[Struct 要素での null 値の許可](./create-struct-array#allow-null-values-in-struct-elements) を参照してください。

ベクトルが欠落しているチャンクが少なくとも 1 つある製品を検索するには、このフィルターを `query()` に渡します。

```text
MATCH_ANY(chunks, $[embedding] IS NULL)
```

`$[embedding]` は現在のチャンク内のベクトルを参照します。`MATCH_ANY` は、少なくとも 1 つのチャンクに NULL ベクトルがある場合に製品を選択します。クエリは製品 A を返します。

## VARCHAR サブフィールドでのテキストマッチ\{#text-matching-on-varchar-subfields}

Milvus v3.0.x と互換性のあるクラスターでは、`enable_analyzer=True` と `enable_match=True` の両方を設定したスカラーの `VARCHAR` サブフィールドが、`element_filter` 内と 5 つすべての `MATCH_*` 量化子（`MATCH_ANY`、`MATCH_ALL`、`MATCH_LEAST`、`MATCH_MOST`、`MATCH_EXACT`）内で `TEXT_MATCH`、`PHRASE_MATCH`、`TEXT_MATCH_FUZZY` をサポートします。

これらの関数は、トップレベルの `VARCHAR` フィールドと同じアナライザー設定とパラメーター（`minimum_should_match`、フレーズの `slop`、`max_edit_distance` など。いずれも整数である必要があります）を受け入れます。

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

以下の動作と制約に注意してください。

- **同一要素内の条件**: `element_filter` または `MATCH_*` 述語で `&&` を使用して複数のサブフィールド条件を組み合わせる場合、すべての条件を同じ Struct 要素で満たす必要があります。`MATCH_ANY(reviews, $[lang] == "en" && PHRASE_MATCH($[body], "new york"))` は、`lang` が `"en"` に設定され、その `body` に `"new york"` という正確なフレーズが含まれるレビュー要素が 1 つある場合にのみエンティティを選択します。本文が異なる英語のレビューと、フレーズを含む別のレビューとを組み合わせても、フィルターには一致しません。

- **要素ごとのインデックス作成とフレーズの分離**: 各 Struct 要素は、要素オフセット順に独自のドキュメントとしてインデックスに登録されます。フレーズの位置は個々の要素内で分離されるため、どのような slop 値でも、2 つの別々の要素にまたがってフレーズが一致することはありません。たとえば、2 つの別々の要素に格納されたレビュー本文 `"new"` と `"york"` は、`PHRASE_MATCH($[body], "new york")` を満たすことはありません。

- **null 値と空配列のセマンティクス**: null のサブフィールド値は要素の位置と有効性を保持し、前述の要素レベルの null ルールに従います。述語は不明になり、外側の量化子はその要素を不一致としてカウントします（[要素レベル述語での null 値](#null-values-in-element-level-predicates) を参照してください）。空の StructArray は要素数が 0 で、それに対して `MATCH_ANY` は `false` を返し、`MATCH_ALL` は `true` を返します。

- **追加されたサブフィールド**: アナライザーフラグを設定して既存のコレクションに追加されたスカラーの `VARCHAR` サブフィールドでも、テキストマッチは機能します。サブフィールドより前に存在していた Struct 要素は null 値として読み取られ、テキスト述語に一致することはありません。

- **アナライザー**: `analyzer_params` で単一のアナライザーを設定します。`multi_analyzer_params` は StructArray の `VARCHAR` サブフィールドではサポートされず、テキストハイライト（`LexicalHighlighter`）も同様にサポートされません。

- **適用範囲**: テキストマッチ関数は、`element_filter` または `MATCH_*` 内の StructArray のスカラー `VARCHAR` サブフィールドでのみサポートされます。トップレベルの `Array<VARCHAR>` フィールド、ネストされた配列サブフィールド、または `element_filter` / `MATCH_*` 外の `$[subfield]` 式ではサポートされません。

- **レガシーコレクション**: StructArray のテキストマッチサポートより前に作成され、`enable_analyzer` または `enable_match` が保存されていた `VARCHAR` サブフィールドは、無効なままです。

</NextChannel>

## サポートされない述語\{#unsupported-predicates}

要素レベルの `$[...]` 述語は、以下をサポートしません。

<NextChannel action="exclude">

- テキストマッチ関数（`text_match(field, "...")` や `phrase_match(field, "...")` など）はサポートされません。

- JSON パス構文、JSON パスに対する `exists`、または `json_contains`、`json_contains_all`、`json_contains_any` などの JSON 関数はサポートされません。

- スカラーサブフィールドの `$[subfield]` に対する `array_contains`、`array_contains_all`、`array_contains_any`、`array_length` などの配列コンテナー関数はサポートされません。代わりに、行レベル述語で `chunks[section]` などのサブフィールドパスに対してこれらの関数を使用してください。スカラーの `ARRAY` サブフィールドの `$[tags]` ではサポートされます。


- `$[tags][0]` のような配列サブフィールドへの添字、および `$[tags]` に対する `like` はサポートされません。

- ジオメトリ / GIS 関数はサポートされません。

- Timestamptz 式はサポートされません。

- `random_sample(...)` はサポートされません。

- フィールドレベルのベクトル述語はサポートされません。

- 特定の関数シグネチャと実行パスが StructArray の要素レベル述語を明示的にサポートしている場合を除き、汎用フィルター関数呼び出しはサポートされません。

</NextChannel>

<NextChannel action="include">

- JSON パス構文、JSON パスに対する `exists`、または `json_contains`、`json_contains_all`、`json_contains_any` などの JSON 関数はサポートされません。

- スカラーサブフィールドの `$[subfield]` に対する `array_contains`、`array_contains_all`、`array_contains_any`、`array_length` などの配列コンテナー関数はサポートされません。代わりに、行レベル述語で `chunks[section]` などのサブフィールドパスに対してこれらの関数を使用してください。スカラーの `ARRAY` サブフィールドの `$[tags]` ではサポートされます。


- `$[tags][0]` のような配列サブフィールドへの添字、および `$[tags]` に対する `like` はサポートされません。

- ジオメトリ / GIS 関数はサポートされません。

- Timestamptz 式はサポートされません。

- `random_sample(...)` はサポートされません。

- フィールドレベルのベクトル述語はサポートされません。

- 特定の関数シグネチャと実行パスが StructArray の要素レベル述語を明示的にサポートしている場合を除き、汎用フィルター関数呼び出しはサポートされません。

</NextChannel>

## 構文ルール\{#syntax-rules}

次の構文ルールに従ってください。

- `MATCH_*` 演算子名では大文字と小文字を区別しません。

- `$[subfield]` は `element_filter` または `MATCH_*` の述語内でのみ使用します。たとえば、`array_length($[section])` は拒否されます。

- `$[subfield]` を JSON パス、配列コンテナー、またはベクトルフィールド参照として使用しないでください。

- `element_filter` または `MATCH_*` を別の StructArray 演算子内にネストしないでください。

- `MATCH_LEAST`、`MATCH_MOST`、`MATCH_EXACT` には名前付きの `threshold=N` を使用します。

- 位置パスでは、要素の位置をサブフィールド名の前に記述します（`chunks[0][section]` とし、`chunks[section][0]` とはしません）。

- `IS NULL` と `IS NOT NULL` は、`chunks is null` のような StructArray フィールド全体、または `element_filter` か `MATCH_*` 内の `$[subfield]` でのみ使用します。`chunks[section]` のようなサブフィールドパスでは使用しないでください。


- 配列サブフィールドに添字を付けないでください。`$[tags][0]` と `chunks[0][tags][0]` はサポートされません。

- 空の StructArray に対する `MATCH_ANY` は `false` を返します。

- 空の StructArray に対する `MATCH_ALL` は `true` を返します。

## 関連項目\{#see-also}

関連するガイダンスについては、以下を参照してください。

- [StructArray でのフィルター検索](./filtered-search-with-struct-arrays)

- [StructArray を使用した基本のベクトル検索](./search-with-struct-array)

- [StructArray フィールドのインデックス作成](./index-struct-array)

- [StructArray の制限](./struct-array-limits)
