---
title: "Search() | C++"
slug: /cpp/cpp/Vector-Search
sidebar_label: "Search()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "指定されたパラメーターに基づいてコレクションを検索し、結果を返します。 | C++"
type: docx
token: QAA0daStropumHxwdk2cN4LUnPg
sidebar_position: 8
keywords: 
  - ベクトル埋め込み
  - ベクトルストア
  - オープンソースのベクトルデータベース
  - ベクトルインデックス
  - zilliz
  - zilliz cloud
  - クラウド
  - Search()
  - cppv30
displayed_sidebar: cppSidebar

---

# Search()

**非推奨のオーバーロード。** 先頭に `field_name` を取るベクトル `Add*` オーバーロードは非推奨です。`AnnsField()` を一度設定し、`field_name` を取らない対応するオーバーロードを使用してください。

指定されたパラメーターに基づいてコレクションを検索し、結果を返します。

```cpp
Status Search(const SearchRequest& request, SearchResponse& response)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = SearchRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithPartitionNames(partition_names)
    .AddPartitionName(partition_name)
    .WithOutputFields(output_field_names)
    .AddOutputField(output_field)
    .WithConsistencyLevel(consistency_level)
    .AddBinaryVector(vector)
    .AddFloatVector(vector)
    .AddSparseVector(vector)
    .AddFloat16Vector(vector)
    .AddBFloat16Vector(vector)
    .AddEmbeddedText(text)
    .AddInt8Vector(vector)
    .AddEmbeddingList(emb_list)
    .WithBinaryVectors(vectors)
    .WithFloatVectors(vectors)
    .WithSparseVectors(vectors)
    .WithFloat16Vectors(vectors)
    .WithBFloat16Vectors(vectors)
    .WithEmbeddedTexts(texts)
    .WithInt8Vectors(vectors)
    .WithEmbeddingLists(emb_lists)
    .WithIDs(id_array)
    .WithMetricType(metric_type)
    .AddExtraParam(key, value)
    .WithExtraParams(params)
    .WithLimit(limit)
    .WithFilter(filter)
    .WithAnnsField(ann_field)
    .AddFilterTemplate(key, filter_template)
    .WithFilterTemplates(filter_templates)
    .WithOffset(offset)
    .WithRoundDecimal(round_decimal)
    .WithIgnoreGrowing(ignore_growing)
    .WithGroupByField(field_name)
    .WithGroupSize(group_size)
    .WithStrictGroupSize(strict_group_size)
    .WithRadius(radius)
    .WithRangeFilter(filter)
    .SetRange(range_filter, radius)
    .WithRerank(ranker)
    .WithFunctionChains(function_chains)
    .AddFunctionChain(function_chain)
    .WithTimezone(timezone)
    .WithTimeFields(time_fields)
    .WithHighlighter(highlighter)
    .WithSearchAggregation(aggregation)
    .WithOrderByFields(order_by_fields)
    .AddOrderByField(order_by_field);
```

**リクエストメソッド：**

- `WithDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合は、デフォルトのデータベースを使用します。

- `SetDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合は、デフォルトのデータベースを使用します。

- `WithCollectionName(const std::string& collection_name)`

    コレクションの名前を設定します。

- `SetCollectionName(const std::string& collection_name)`

    コレクション名を設定します。

- `WithPartitionNames(std::set<std::string>&& partition_names)`

    パーティション名を設定します。パーティション名が空の場合は、コレクション全体をクエリします。

- `SetPartitionNames(std::set<std::string>&& partition_names)`

    パーティション名を設定します。パーティション名が空の場合は、コレクション全体がクエリされます。

- `AddPartitionName(const std::string& partition_name)`

    パーティション名を追加します。

- `WithOutputFields(std::set<std::string>&& output_field_names)`

    出力フィールド名を設定します。

- `SetOutputFields(std::set<std::string>&& output_field_names)`

    出力フィールド名を設定します。

- `AddOutputField(const std::string& output_field)`

    出力フィールドを追加します。

- `WithConsistencyLevel(ConsistencyLevel consistency_level)`

    整合性レベルを設定します。[Consistency Level](https://milvus.io/docs/consistency.md#Consistency-Level)。

- `SetConsistencyLevel(::milvus::ConsistencyLevel consistency_level)`

    整合性レベルを設定します。

- `AddBinaryVector(const std::string& vector)`

    検索リクエストにバイナリベクトルを追加します。このメソッドは、文字列配列を uint8 配列に自動変換します。

- `AddBinaryVector(const BinaryVecFieldData::ElementT& vector)`

    検索リクエストにバイナリベクトルを追加します。

- `AddFloatVector(const FloatVecFieldData::ElementT& vector)`

    検索リクエストに float ベクトルを追加します。

- `AddSparseVector(const SparseFloatVecFieldData::ElementT& vector)`

    検索リクエストにスパースベクトルを追加します。

- `AddSparseVector(const nlohmann::json& vector)`

    サポートされている JSON 表現から検索リクエストにスパースベクトルを追加します。

- `AddFloat16Vector(const Float16VecFieldData::ElementT& vector)`

    検索リクエストに float16 ベクトルを追加します。

- `AddFloat16Vector(const std::vector<float>& vector)`

    検索リクエストに float16 ベクトルを追加します。float 値は float16 に変換されます。

- `AddBFloat16Vector(const BFloat16VecFieldData::ElementT& vector)`

    検索リクエストに bfloat16 ベクトルを追加します。

- `AddBFloat16Vector(const std::vector<float>& vector)`

    検索リクエストに bfloat16 ベクトルを追加します。float 値は bfloat16 に変換されます。

- `AddEmbeddedText(const std::string& text)`

    検索リクエストにテキストを追加します。BM25 関数でのみ機能します。

- `AddInt8Vector(const Int8VecFieldData::ElementT& vector)`

    検索リクエストに int8 ベクトルを追加します。

- `AddEmbeddingList(EmbeddingList&& emb_list)`

    構造体フィールドの検索リクエストに埋め込みリストを追加します。

- `WithBinaryVectors(const std::vector<std::string>& vectors)`

    検索リクエストにバイナリベクトルを割り当てます。このメソッドは、文字列配列を uint8 配列に自動変換します。注：このメソッドはリクエストのベクトルリストをリセットします。

- `WithBinaryVectors(std::vector<BinaryVecFieldData::ElementT>&& vectors)`

    検索リクエストにバイナリベクトルを割り当てます。注：このメソッドはリクエストのベクトルリストをリセットします。

- `WithFloatVectors(std::vector<FloatVecFieldData::ElementT>&& vectors)`

    検索リクエストに float ベクトルを割り当てます。注：このメソッドはリクエストのベクトルリストをリセットします。

- `WithSparseVectors(std::vector<SparseFloatVecFieldData::ElementT>&& vectors)`

    検索リクエストにスパースベクトルを割り当てます。注：このメソッドはリクエストのベクトルリストをリセットします。

- `WithSparseVectors(const std::vector<nlohmann::json>& vectors)`

    サポートされている JSON 表現から検索リクエストにスパースベクトルを割り当てます。注：このメソッドはリクエストのベクトルリストをリセットします。

- `WithFloat16Vectors(std::vector<Float16VecFieldData::ElementT>&& vectors)`

    検索リクエストに float16 ベクトルを割り当てます。注：このメソッドはリクエストのベクトルリストをリセットします。

- `WithFloat16Vectors(const std::vector<std::vector<float>>& vectors)`

    検索リクエストに float16 ベクトルを割り当てます。float 入力は float16 に変換されます。注：このメソッドはリクエストのベクトルリストをリセットします。

- `WithBFloat16Vectors(std::vector<BFloat16VecFieldData::ElementT>&& vectors)`

    検索リクエストに bfloat16 ベクトルを割り当てます。注：このメソッドはリクエストのベクトルリストをリセットします。

- `WithBFloat16Vectors(const std::vector<std::vector<float>>& vectors)`

    検索リクエストに bfloat16 ベクトルを割り当てます。float 入力は bfloat16 に変換されます。注：このメソッドはリクエストのベクトルリストをリセットします。

- `WithEmbeddedTexts(std::vector<std::string>&& texts)`

    検索リクエストにテキストを割り当てます。BM25 関数でのみ機能します。注：このメソッドはリクエストのベクトルリストをリセットします。

- `WithInt8Vectors(std::vector<Int8VecFieldData::ElementT>&& vectors)`

    検索リクエストに int8 ベクトルを割り当てます。注：このメソッドはリクエストのベクトルリストをリセットします。

- `WithEmbeddingLists(std::vector<EmbeddingList>&& emb_lists)`

    構造体フィールドの検索リクエストに埋め込みリストを割り当てます。注：このメソッドはリクエストのベクトルリストをリセットします。

- `WithIDs(std::vector<int64_t>&& id_array)`

    ベクトルが検索対象として使用される整数の主キーを設定します。注：ID と対象ベクトルは同時に指定できません。

- `SetIDs(std::vector<int64_t>&& id_array)`

    ベクトルが検索対象として使用される整数の主キーを設定します。注：ID と対象ベクトルは同時に指定できません。

- `WithIDs(std::vector<std::string>&& id_array)`

    ベクトルが検索対象として使用される文字列の主キーを設定します。注：ID と対象ベクトルは同時に指定できません。

- `SetIDs(std::vector<std::string>&& id_array)`

    ベクトルが検索対象として使用される文字列の主キーを設定します。注：ID と対象ベクトルは同時に指定できません。

- `WithMetricType(::milvus::MetricType metric_type)`

    メトリクスタイプを指定します。

- `SetMetricType(::milvus::MetricType metric_type)`

    メトリクスタイプを指定します。

- `AddExtraParam(const std::string& key, const std::string& value)`

    "nlist"、"ef" などの追加パラメーターを追加します。

- `WithExtraParams(const std::unordered_map<std::string, std::string>& params)`

    "nlist"、"ef" などの追加パラメーターを追加します。

- `WithLimit(int64_t limit)`

    検索制限（topk）を設定します。注：この値は ExtraParams に格納されます。

- `SetLimit(int64_t limit)`

    検索制限（topk）を設定します。

- `WithFilter(std::string filter)`

    フィルター式を設定します。

- `SetFilter(std::string filter)`

    フィルター式を設定します。

- `WithAnnsField(const std::string& ann_field)`

    ANN 検索の対象フィールドを設定します。

- `SetAnnsField(const std::string& ann_field)`

    ANN 検索の対象フィールドを設定します。

- `AddFilterTemplate(std::string key, const nlohmann::json& filter_template)`

    フィルター式内のプレースホルダーに1つの値を追加します。これは、リクエストに空でないフィルターがある場合にのみ使用され、大きなリテラル値の繰り返し解析を回避します。

- `WithFilterTemplates(std::unordered_map<std::string, nlohmann::json>&& filter_templates)`

    フィルター式で使用されるすべてのプレースホルダー値を置き換えます。キーは \{age\} や \{city\} などのプレースホルダーに対応し、値はブール値、数値、文字列、または配列データにできます。

- `SetFilterTemplates(std::unordered_map<std::string, nlohmann::json>&& filter_templates)`

    フィルターテンプレートを設定します。

- `WithOffset(int64_t offset)`

    オフセット値を設定します。注：この値は ExtraParams に格納されます。

- `SetOffset(int64_t offset)`

    オフセット値を設定します。注：この値は ExtraParams に格納されます。

- `WithRoundDecimal(int64_t round_decimal)`

    小数の丸め値を設定します。

- `SetRoundDecimal(int64_t round_decimal)`

    小数の丸め値を設定します。

- `WithIgnoreGrowing(bool ignore_growing)`

    growing を無視するフラグを設定します。

- `SetIgnoreGrowing(bool ignore_growing)`

    growing を無視するフラグを設定します。

- `WithGroupByField(const std::string& field_name)`

    グループ化するフィールド値を設定します。

- `SetGroupByField(const std::string& field_name)`

    グループ化するフィールド値を設定します。

- `WithGroupSize(int64_t group_size)`

    グループサイズ値を設定します。

- `SetGroupSize(int64_t group_size)`

    グループサイズ値を設定します。

- `WithStrictGroupSize(bool strict_group_size)`

    厳密なグループサイズフラグを設定します。

- `SetStrictGroupSize(bool strict_group_size)`

    厳密なグループサイズフラグを設定します。

- `WithRadius(double radius)`

    範囲の半径を設定します。注：この値は ExtraParams に格納されます。

- `SetRadius(double value)`

    範囲の半径を設定します。注：この値は ExtraParams に格納されます。

- `WithRangeFilter(double filter)`

    範囲フィルターを設定します。注：この値は ExtraParams に格納されます。

- `SetRangeFilter(double value)`

    範囲フィルターを設定します。注：この値は ExtraParams に格納されます。

- `SetRange(double range_filter, double radius)`

    範囲フィルターと半径を同時に設定します。`radius` は検索の外側の境界を設定しますが、`range_filter` は必要に応じて内側の境界を定義するために使用でき、ベクトルが一致と見なされるためには、その距離範囲内に収まる必要があります。注：この値は ExtraParams に格納されます。

- `WithRerank(const FunctionScorePtr& ranker)`

    リランカーを設定します。Boost/Decay/Model, など、複数のリランク関数を使用できます。[Boost Ranker](https://milvus.io/docs/boost-ranker.md) とその関連ページを参照してください。

- `SetRerank(const FunctionScorePtr& ranker)`

    リランカーを設定します。Boost/Decay/Model, など、複数のリランク関数を使用できます。詳細については、ドキュメント https://milvus.io/docs/boost-ranker.md を参照してください。

- `WithFunctionChains(std::vector<FunctionChain>&& function_chains)`

    検索結果の後処理に使用する関数チェーンを設定します。[Function](./Function-Function) チェーンとリランクは同時に使用できません。[FunctionChain](./FunctionChain-FunctionChain) を参照してください。

- `SetFunctionChains(std::vector<FunctionChain>&& function_chains)`

    関数チェーンを設定します。[Function](./Function-Function) チェーンとリランクは同時に使用できません。

- `AddFunctionChain(const FunctionChain& function_chain)`

    検索結果の後処理に使用する関数チェーンを追加します。[Function](./Function-Function) チェーンとリランクは同時に使用できません。

- `WithTimezone(const std::string& timezone)`

    タイムゾーンを設定します。Timestamptz フィールドに有効です。検索のタイムゾーン設定については、[Temporarily set a timezone](https://milvus.io/docs/single-vector-search.md#Temporarily-set-a-timezone-for-a-search) を参照してください。

- `SetTimezone(const std::string& timezone)`

    タイムゾーンを設定します。Timestamptz フィールドに有効です。注：この値は ExtraParams に格納されます。

- `TimeFields() const`

    Timestamptz フィールドから抽出するタイムスタンプ要素を取得します。`"year, month, day"` などのカンマ区切りのリストを返します。注：この値は ExtraParams に格納されます。

- `SetTimeFields(const std::string& time_fields)`

    Timestamptz フィールドから抽出するタイムスタンプ要素を設定します。例：`"year, month, day"`。注：この値は ExtraParams に格納されます。

- `WithTimeFields(const std::string& time_fields)`

    Timestamptz フィールドから抽出するタイムスタンプ要素を設定します。例：`"year, month, day"`。注：この値は ExtraParams に格納されます。

- `WithHighlighter(const HighlighterPtr& highlighter)`

    検索ハイライターを設定します。[Highlighter](./Highlighter-Highlighter) を参照してください。

- `SetHighlighter(const HighlighterPtr& highlighter)`

    検索ハイライターを設定します。[Highlighter](./Highlighter-Highlighter) を参照してください。

- `WithSearchAggregation(const SearchAggregationPtr& aggregation)`

    検索集計設定を設定します。[SearchAggregation](./Vector-SearchAggregation) を参照してください。

- `SetSearchAggregation(const SearchAggregationPtr& aggregation)`

    検索集計設定を設定します。[SearchAggregation](./Vector-SearchAggregation) を参照してください。

- `WithOrderByFields(std::vector<OrderByField>&& order_by_fields)`

    検索結果の並べ替えに使用するフィールドを設定します。

- `SetOrderByFields(std::vector<OrderByField>&& order_by_fields)`

    検索結果の並べ替えに使用するフィールドを設定します。

- `AddOrderByField(OrderByField order_by_field)`

    検索結果の並べ替えに使用するフィールドを追加します。

### クエリベクトルの型\{#query-vector-types}

リクエストは、対象フィールドの [DataType](./Collections-DataType) に一致するクエリベクトル表現を1つ受け入れます。対応する追加メソッドまたはバッチビルダーメソッドを使用してください。これらはクエリ入力であり、コレクションの列ペイロードではありません。

<table>
   <tr>
     <th><p>スキーマ [DataType](./Collections-DataType)</p></th>
     <th><p>リクエストメソッド</p></th>
     <th><p>C++ 表現</p></th>
     <th><p>注意</p></th>
   </tr>
   <tr>
     <td><p>FLOAT_VECTOR</p></td>
     <td><p>AddFloatVector(), WithFloatVectors()</p></td>
     <td><p>std::ベクトル&lt;float&gt;</p></td>
     <td><p>密な float ベクトル</p></td>
   </tr>
   <tr>
     <td><p>BINARY_VECTOR</p></td>
     <td><p>AddBinaryVector(), WithBinaryVectors()</p></td>
     <td><p>バイナリバイトまたは文字列による簡易入力</p></td>
     <td><p>専用のバイナリベクトル表現を使用します。</p></td>
   </tr>
   <tr>
     <td><p>SPARSE_FLOAT_VECTOR</p></td>
     <td><p>AddSparseVector(), WithSparseVectors()</p></td>
     <td><p>std::map\<uint32_t, float> またはサポートされている JSON 形式</p></td>
     <td><p>スパースなインデックスと値のペア</p></td>
   </tr>
   <tr>
     <td><p>FLOAT16_VECTOR</p></td>
     <td><p>AddFloat16Vector(), WithFloat16Vectors()</p></td>
     <td><p>std::ベクトル&lt;uint16_t&gt; または変換可能な float ベクトル</p></td>
     <td><p>float オーバーロードは変換を実行します。</p></td>
   </tr>
   <tr>
     <td><p>BFLOAT16_VECTOR</p></td>
     <td><p>AddBFloat16Vector(), WithBFloat16Vectors()</p></td>
     <td><p>std::ベクトル&lt;uint16_t&gt; または変換可能な float ベクトル</p></td>
     <td><p>float オーバーロードは変換を実行します。</p></td>
   </tr>
   <tr>
     <td><p>INT8_VECTOR</p></td>
     <td><p>AddInt8Vector(), WithInt8Vectors()</p></td>
     <td><p>std::ベクトル&lt;int8_t&gt;</p></td>
     <td><p>密な符号付きバイトベクトル</p></td>
   </tr>
   <tr>
     <td><p>[Function](./Function-Function) または構造体フィールド入力</p></td>
     <td><p>AddEmbeddedText() / WithEmbeddedTexts(); AddEmbeddingList() / WithEmbeddingLists()</p></td>
     <td><p>std::string または EmbeddingList</p></td>
     <td><p>サポートされている関数には埋め込みテキストを、構造体フィールドの ANN 検索には埋め込みリストを使用します。</p></td>
   </tr>
</table>

- `SetSkipRLS(bool skip_rls)`

    このリクエストで行レベルのセキュリティの適用をバイパスするかどうかを設定します。

- `WithSkipRLS(bool skip_rls)`

    このリクエストで行レベルのセキュリティの適用をバイパスするかどうかを設定します。

- `SetRLSPrincipal(const std::string& principal)`

    このリクエストのアプリケーションレベルの行レベルセキュリティプリンシパルを設定します。

- `WithRLSPrincipal(const std::string& principal)`

    このリクエストのアプリケーションレベルの行レベルセキュリティプリンシパルを設定します。

**戻り値：**

*[Status](./Client-Status)*

操作が成功したかどうかを示すステータスを返します。

### [FieldData](./Vector-FieldData)\{#fielddata}

フィールドペイロードは、[FieldData](./Vector-FieldData)、その具象エイリアス、および `FieldDataPtr` を使用します。テンプレートメソッド、配列とバイナリの特殊化、サポートされているペイロード形式については、そのページを参照してください。

### EmbeddingList\{#embeddinglist}

[EmbeddingList](./Vector-EmbeddingList) を参照してください。

### SearchResults\{#searchresults}

`SearchResponse::Results()` は、検索呼び出し全体に対して1つの `SearchResults` オブジェクトを返します。`SearchResults` は、クエリベクトルの順序を維持しながら、クエリベクトルごとに1つの `SingleResult` を含みます。

このクラスは、`SearchResponse` または `HybridSearchResponse` で `Results()` を呼び出すことによって返されます。

```cpp
SearchResults();
explicit SearchResults(std::vector<SingleResult>&& results);
```

**メソッド：**

- `const std::vector<SingleResult>& Results() const`

    リクエストにベクトルが追加された順序と同じ順序で、クエリベクトルごとに1つの `SingleResult` を返します。

- `const std::vector<float>& Recalls() const`

    クエリベクトルごとの再現率の値。`enable_recall_calculation` が `true` に設定された Zilliz Cloud インスタンスで検索が実行された場合にのみ設定されます。それ以外の場合、ベクトルは空です。

#### SearchResponse の統計情報\{#searchresponse-statistics}

`SearchResponse` オブジェクトは、検索のコストを表す実行統計を公開します。

**メソッド：**

- `int64_t Cost() const`

    検索の実行コストをコスト単位で返します。報告されない場合は -1 を返します。

- `int64_t ScannedRemoteBytes() const`

    リモートストレージからスキャンされたバイト数を返します。

- `int64_t ScannedTotalBytes() const`

    スキャンされた合計バイト数を返します。

- `float CacheHitRatio() const`

    キャッシュヒット率を 0.0 から 1.0 までの値として返します。

- `uint64_t SessionTs() const`

    セッション内の整合性を保証するために使用される、検索のセッションタイムスタンプを返します。

- `const AggregationBuckets& AggregationBuckets() const`

    検索クエリごとにグループ化された集計バケットを返します。外側のベクトルはクエリの順序に従います。バケットがないクエリは空の内側ベクトルを保持するため、そのインデックスは検索リクエストと整合したままになります。[SearchAggregation](./Vector-SearchAggregation) を参照してください。

#### SingleResult\{#singleresult}

`SingleResult` は、スコア、主キー、および要求された出力フィールドを含む、1つのクエリベクトルの上位 k 件のヒットを含みます。`SearchResults` は、これらのクエリごとの結果を含む外側のコレクションです。

```cpp
struct SingleResult {
    SingleResult(const std::string& pk_name, const std::string& score_name,
                 std::vector<FieldDataPtr>&& output_fields,
                 const std::set<std::string>& output_names);
};

using SingleResultPtr = std::shared_ptr<SingleResult>;
```

**メソッド：**

- `const std::vector<float>& Scores() const`

    このクエリベクトルの類似度スコアまたは距離を返します。

- `IDArray Ids() const`

    ヒットの主キー値を返します。主キーフィールドの型を保持する必要がある場合は、OutputField() を優先してください。

- `const std::string& PrimaryKeyName() const`

    サーバーによって報告された主キーフィールド名を返します。

- `const std::string& ScoreName() const`

    衝突回避のプレフィックスを含む、結果のスコアフィールド名を返します。

- `FieldDataPtr OutputField(const std::string& name) const`

    名前で要求された出力フィールドを1つ返します。テンプレートオーバーロードは、それを要求された具象 [FieldData](./Vector-FieldData) 型にキャストします。

- `const std::vector<FieldDataPtr>& OutputFields() const`

    要求されたすべての出力フィールドを FieldDataPtr 値として返します。

- `const std::set<std::string>& OutputFieldNames() const`

    要求された出力フィールドの名前を返します。

- `Status OutputRows(EntityRows& rows) const`

    すべてのヒットを行指向のエンティティデータとして具体化します。

- `Status OutputRow(int i, EntityRow& row) const`

    0 ベースのインデックスで1つのヒットを具体化します。

- `uint64_t GetRowCount() const`

    この結果内のヒット数を返します。

- `Status OutputHighlightResult(int i, HighlightResults& result) const`

    1 行のハイライト結果を返します。インデックスが範囲外の場合は `INVALID_ARGUMENT` を返します。

- `SingleResult& WithHighlightResults(std::vector<HighlightResults>&& highlight_results)`

    この検索結果のフィールドごとのハイライト結果を設定します。

- `void Clear()`

    結果データをクリアします。

- `Status FilterRows(const std::vector<uint64_t>& keep_indices)`

    `keep_indices` にインデックスが含まれる行のみを保持し、それ以外の行は破棄します。検索イテレーターのクライアント側ページフィルターによって使用されます。

**エラー処理：**

- **[Status](./Client-Status)**

    失敗は返された [Status](./Client-Status) を介して報告されます。SDK は内部例外を非 OK の [Status](./Client-Status) に変換します。パブリック API 呼び出しは例外をスローしません。失敗の詳細については、`status.IsOk()` と `status.Message()` を確認してください。

#### 出力フィールドの型\{#output-field-types}

要求されたエンティティフィールドは、`FieldDataPtr` を介して返されます。具象 `XxxFieldData` 型は、フィールドのスキーマ [DataType](./Collections-DataType) に従います。ベースポインターには `OutputField(name)` を、チェック付きの共有ポインターキャストには `OutputField<T>(name)` を使用してください。

ポインターの規則は `XxxFieldDataPtr = std::shared_ptr<XxxFieldData>` です。この結果表現は検索インターフェイスとクエリインターフェイスで共有され、ポインターエイリアスが個別の API ページになるわけではありません。

### FunctionScore\{#functionscore}

[FunctionScore](./Vector-FunctionScore) を参照してください。

## 例\{#example}

C++ SDK で Search() を使用する例を示します。

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
util::CheckStatus(client->Connect(connect_param));

auto request = milvus::SearchRequest();
milvus::SearchResponse response;
util::CheckStatus(client->Search(request, response));
```
