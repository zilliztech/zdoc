---
title: "SearchIterator() | C++"
slug: /cpp/cpp/Vector-SearchIterator
sidebar_label: "SearchIterator()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "バッチ単位でベクトル検索結果を返すイテレーターを作成します。イテレーターの使用中は MilvusClientV2 の接続を維持してください。結果の順序は保証されません。SDK が内部的に主キーフィールド名を割り当てるため、リクエストは可変です。 | C++"
type: docx
token: UJArdNCrIoKR78xBrKqcwtgUnQc
sidebar_position: 9
keywords: 
  - Serverless ベクトルデータベース
  - milvus オープンソース
  - milvus の仕組み
  - Zilliz ベクトルデータベース
  - zilliz
  - zilliz cloud
  - クラウド
  - SearchIterator()
  - cppv30
displayed_sidebar: cppSidebar

---

import Admonition from '@theme/Admonition';

# SearchIterator()

**非推奨のオーバーロード。** 先頭に `field_name` を受け取るベクトルの `Add*` オーバーロードは非推奨です。`AnnsField()` を一度設定し、`field_name` を受け取らない対応するオーバーロードを使用してください。

バッチ単位でベクトル検索結果を返すイテレーターを作成します。イテレーターの使用中は MilvusClientV2 の接続を維持してください。結果の順序は保証されません。SDK が内部的に主キーフィールド名を割り当てるため、リクエストは可変です。

```cpp
Status SearchIterator(SearchIteratorRequest& request, SearchIteratorPtr& response)
```

<Admonition type="info" icon="📘" title="Notes">

イテレーターの使用中は MilvusClientV2 の接続を切断しないでください。返されるエンティティの順序は保証されません。詳細については、[このドキュメント](https://milvus.io/docs/with-iterators.md) を参照してください。

</Admonition>

## リクエスト構文\{#request-syntax}

```cpp
auto request = SearchIteratorRequest()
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
    .WithHighlighter(highlighter)
    .WithSearchAggregation(aggregation)
    .WithOrderByFields(order_by_fields)
    .AddOrderByField(order_by_field);
```

**リクエストメソッド：**

- `WithDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合はデフォルトのデータベースを使用します。

- `SetDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合はデフォルトのデータベースを使用します。

- `WithCollectionName(const std::string& collection_name)`

    コレクションの名前を設定します。

- `SetCollectionName(const std::string& collection_name)`

    コレクション名を設定します。

- `WithPartitionNames(std::set<std::string>&& partition_names)`

    パーティション名を設定します。パーティション名が空の場合は、コレクション全体をクエリします。

- `SetPartitionNames(std::set<std::string>&& partition_names)`

    パーティション名を設定します。パーティション名が空の場合は、コレクション全体をクエリします。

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

    バイナリベクトルを検索リクエストに追加します。このメソッドは、文字列配列を自動的に uint8 配列に変換します。

- `AddBinaryVector(const BinaryVecFieldData::ElementT& vector)`

    バイナリベクトルを検索リクエストに追加します。

- `AddFloatVector(const FloatVecFieldData::ElementT& vector)`

    float ベクトルを検索リクエストに追加します。

- `AddSparseVector(const SparseFloatVecFieldData::ElementT& vector)`

    スパースベクトルを検索リクエストに追加します。

- `AddSparseVector(const nlohmann::json& vector)`

    サポートされている JSON 表現からスパースベクトルを検索リクエストに追加します。

- `AddFloat16Vector(const Float16VecFieldData::ElementT& vector)`

    float16 ベクトルを検索リクエストに追加します。

- `AddFloat16Vector(const std::vector<float>& vector)`

    float16 ベクトルを検索リクエストに追加します。float 値は float16 に変換されます。

- `AddBFloat16Vector(const BFloat16VecFieldData::ElementT& vector)`

    bfloat16 ベクトルを検索リクエストに追加します。

- `AddBFloat16Vector(const std::vector<float>& vector)`

    bfloat16 ベクトルを検索リクエストに追加します。float 値は bfloat16 に変換されます。

- `AddEmbeddedText(const std::string& text)`

    テキストを検索リクエストに追加します。BM25 関数でのみ機能します。

- `AddInt8Vector(const Int8VecFieldData::ElementT& vector)`

    int8 ベクトルを検索リクエストに追加します。

- `AddEmbeddingList(EmbeddingList&& emb_list)`

    構造体フィールドの埋め込みリストを検索リクエストに追加します。

- `WithBinaryVectors(const std::vector<std::string>& vectors)`

    バイナリベクトルを検索リクエストに割り当てます。このメソッドは、文字列配列を自動的に uint8 配列に変換します。注記：このメソッドはリクエストのベクトルリストをリセットします。

- `WithBinaryVectors(std::vector<BinaryVecFieldData::ElementT>&& vectors)`

    バイナリベクトルを検索リクエストに割り当てます。注記：このメソッドはリクエストのベクトルリストをリセットします。

- `WithFloatVectors(std::vector<FloatVecFieldData::ElementT>&& vectors)`

    float ベクトルを検索リクエストに割り当てます。注記：このメソッドはリクエストのベクトルリストをリセットします。

- `WithSparseVectors(std::vector<SparseFloatVecFieldData::ElementT>&& vectors)`

    スパースベクトルを検索リクエストに割り当てます。注記：このメソッドはリクエストのベクトルリストをリセットします。

- `WithSparseVectors(const std::vector<nlohmann::json>& vectors)`

    サポートされている JSON 表現からスパースベクトルを検索リクエストに割り当てます。注記：このメソッドはリクエストのベクトルリストをリセットします。

- `WithFloat16Vectors(std::vector<Float16VecFieldData::ElementT>&& vectors)`

    float16 ベクトルを検索リクエストに割り当てます。注記：このメソッドはリクエストのベクトルリストをリセットします。

- `WithFloat16Vectors(const std::vector<std::vector<float>>& vectors)`

    float16 ベクトルを検索リクエストに割り当てます。float 入力は float16 に変換されます。注記：このメソッドはリクエストのベクトルリストをリセットします。

- `WithBFloat16Vectors(std::vector<BFloat16VecFieldData::ElementT>&& vectors)`

    bfloat16 ベクトルを検索リクエストに割り当てます。注記：このメソッドはリクエストのベクトルリストをリセットします。

- `WithBFloat16Vectors(const std::vector<std::vector<float>>& vectors)`

    bfloat16 ベクトルを検索リクエストに割り当てます。float 入力は bfloat16 に変換されます。注記：このメソッドはリクエストのベクトルリストをリセットします。

- `WithEmbeddedTexts(std::vector<std::string>&& texts)`

    テキストを検索リクエストに割り当てます。BM25 関数でのみ機能します。注記：このメソッドはリクエストのベクトルリストをリセットします。

- `WithInt8Vectors(std::vector<Int8VecFieldData::ElementT>&& vectors)`

    int8 ベクトルを検索リクエストに割り当てます。注記：このメソッドはリクエストのベクトルリストをリセットします。

- `WithEmbeddingLists(std::vector<EmbeddingList>&& emb_lists)`

    構造体フィールドの埋め込みリストを検索リクエストに割り当てます。注記：このメソッドはリクエストのベクトルリストをリセットします。

- `WithMetricType(::milvus::MetricType metric_type)`

    メトリックタイプを指定します。

- `SetMetricType(::milvus::MetricType metric_type)`

    メトリックタイプを指定します。

- `AddExtraParam(const std::string& key, const std::string& value)`

    "nlist"、"ef" などの追加パラメーターを追加します。

- `WithExtraParams(const std::unordered_map<std::string, std::string>& params)`

    "nlist"、"ef" などの追加パラメーターを追加します。

- `WithLimit(int64_t limit)`

    検索の上限（topk）を設定します。注記：この値は ExtraParams に格納されます。

- `SetLimit(int64_t limit)`

    検索の上限（topk）を設定します。

- `WithFilter(std::string filter)`

    フィルター式を設定します。

- `SetFilter(std::string filter)`

    フィルター式を設定します。

- `WithAnnsField(const std::string& ann_field)`

    ANN 検索の対象フィールドを設定します。

- `SetAnnsField(const std::string& ann_field)`

    ANN 検索の対象フィールドを設定します。

- `AddFilterTemplate(std::string key, const nlohmann::json& filter_template)`

    フィルター式内のプレースホルダーに 1 つの値を追加します。これは、リクエストに空でないフィルターがある場合にのみ使用され、大きなリテラル値の繰り返し解析を回避します。

- `WithFilterTemplates(std::unordered_map<std::string, nlohmann::json>&& filter_templates)`

    フィルター式で使用されるすべてのプレースホルダー値を置き換えます。キーは \{age\} や \{city\} などのプレースホルダーに対応し、値には boolean、数値、文字列、または配列データを指定できます。

- `SetFilterTemplates(std::unordered_map<std::string, nlohmann::json>&& filter_templates)`

    フィルターテンプレートを設定します。

- `WithOffset(int64_t offset)`

    オフセット値を設定します。注記：この値は ExtraParams に格納されます。

- `SetOffset(int64_t offset)`

    オフセット値を設定します。注記：この値は ExtraParams に格納されます。

- `WithRoundDecimal(int64_t round_decimal)`

    小数点以下の丸め値を設定します。

- `SetRoundDecimal(int64_t round_decimal)`

    小数点以下の丸め値を設定します。

- `WithIgnoreGrowing(bool ignore_growing)`

    growing を無視するフラグを設定します。

- `SetIgnoreGrowing(bool ignore_growing)`

    growing を無視するフラグを設定します。

- `WithGroupByField(const std::string& field_name)`

    group by のフィールド値を設定します。

- `SetGroupByField(const std::string& field_name)`

    group by のフィールド値を設定します。

- `WithGroupSize(int64_t group_size)`

    グループサイズ値を設定します。

- `SetGroupSize(int64_t group_size)`

    グループサイズ値を設定します。

- `WithStrictGroupSize(bool strict_group_size)`

    厳密なグループサイズのフラグを設定します。

- `SetStrictGroupSize(bool strict_group_size)`

    厳密なグループサイズのフラグを設定します。

- `WithRadius(double radius)`

    範囲の半径を設定します。注記：この値は ExtraParams に格納されます。

- `SetRadius(double value)`

    範囲の半径を設定します。注記：この値は ExtraParams に格納されます。

- `WithRangeFilter(double filter)`

    範囲フィルターを設定します。注記：この値は ExtraParams に格納されます。

- `SetRangeFilter(double value)`

    範囲フィルターを設定します。注記：この値は ExtraParams に格納されます。

- `SetRange(double range_filter, double radius)`

    範囲フィルターと半径をまとめて設定します。`radius` が検索の外側の上限を設定するのに対し、`range_filter` は任意で、内側の境界を定義するために使用できます。これにより、一致と見なされるためにベクトルが収まる距離範囲が作成されます。注記：この値は ExtraParams に格納されます。

- `WithRerank(const FunctionScorePtr& ranker)`

    リランカーを設定します。Boost/Decay/Model, など、複数のリランク関数を使用できます。詳細については、[Boost Ranker](https://milvus.io/docs/boost-ranker.md) と関連ページを参照してください。

- `SetRerank(const FunctionScorePtr& ranker)`

    リランカーを設定します。Boost/Decay/Model, など、複数のリランク関数を使用できます。詳細については、https://milvus.io/docs/boost-ranker.md を参照してください。

- `WithFunctionChains(std::vector<FunctionChain>&& function_chains)`

    検索結果の後処理に使用する関数チェーンを設定します。[Function](./Function-Function) チェーンとリランクは同時に使用できません。詳細は [FunctionChain](./FunctionChain-FunctionChain) を参照してください。

- `SetFunctionChains(std::vector<FunctionChain>&& function_chains)`

    関数チェーンを設定します。[Function](./Function-Function) チェーンとリランクは同時に使用できません。

- `AddFunctionChain(const FunctionChain& function_chain)`

    検索結果の後処理に使用する関数チェーンを追加します。[Function](./Function-Function) チェーンとリランクは同時に使用できません。

- `WithTimezone(const std::string& timezone)`

    タイムゾーンを設定します。Timestamptz フィールドに対して有効になります。詳細については、検索時にタイムゾーンを一時的に設定する方法についての [Temporarily set a timezone](https://milvus.io/docs/single-vector-search.md#Temporarily-set-a-timezone-for-a-search) を参照してください。

- `SetTimezone(const std::string& timezone)`

    タイムゾーンを設定します。Timestamptz フィールドに対して有効になります。注記：この値は ExtraParams に格納されます。

- `WithHighlighter(const HighlighterPtr& highlighter)`

    検索ハイライターを設定します。詳細は [Highlighter](./Highlighter-Highlighter) を参照してください。

- `SetHighlighter(const HighlighterPtr& highlighter)`

    検索ハイライターを設定します。詳細は [Highlighter](./Highlighter-Highlighter) を参照してください。

- `WithSearchAggregation(const SearchAggregationPtr& aggregation)`

    検索集約の設定を行います。詳細は [SearchAggregation](./Vector-SearchAggregation) を参照してください。

- `SetSearchAggregation(const SearchAggregationPtr& aggregation)`

    検索集約の設定を行います。詳細は [SearchAggregation](./Vector-SearchAggregation) を参照してください。

- `WithOrderByFields(std::vector<OrderByField>&& order_by_fields)`

    検索結果の並べ替えに使用するフィールドを設定します。

- `SetOrderByFields(std::vector<OrderByField>&& order_by_fields)`

    検索結果の並べ替えに使用するフィールドを設定します。

- `AddOrderByField(OrderByField order_by_field)`

    検索結果の並べ替えに使用するフィールドを追加します。

### Query ベクトル types\{#query-vector-types}

リクエストは、対象フィールドの [DataType](./Collections-DataType) に一致する 1 つのクエリベクトル表現を受け入れます。対応する追加メソッドまたは一括ビルダーメソッドを使用してください。これらはクエリ入力であり、コレクションの列ペイロードではありません。

<table>
   <tr>
     <th><p>スキーマ [DataType](./Collections-DataType)</p></th>
     <th><p>リクエストメソッド</p></th>
     <th><p>C++ 表現</p></th>
     <th><p>注記</p></th>
   </tr>
   <tr>
     <td><p>FLOAT_VECTOR</p></td>
     <td><p>AddFloatVector(), WithFloatVectors()</p></td>
     <td><p>std::ベクトル&lt;float&gt;</p></td>
     <td><p>密な float ベクトル。</p></td>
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
     <td><p>スパースなインデックスと値のペア。</p></td>
   </tr>
   <tr>
     <td><p>FLOAT16_VECTOR</p></td>
     <td><p>AddFloat16Vector(), WithFloat16Vectors()</p></td>
     <td><p>std::ベクトル&lt;uint16_t&gt; または変換可能な float ベクトル</p></td>
     <td><p>float オーバーロードでは変換が実行されます。</p></td>
   </tr>
   <tr>
     <td><p>BFLOAT16_VECTOR</p></td>
     <td><p>AddBFloat16Vector(), WithBFloat16Vectors()</p></td>
     <td><p>std::ベクトル&lt;uint16_t&gt; または変換可能な float ベクトル</p></td>
     <td><p>float オーバーロードでは変換が実行されます。</p></td>
   </tr>
   <tr>
     <td><p>INT8_VECTOR</p></td>
     <td><p>AddInt8Vector(), WithInt8Vectors()</p></td>
     <td><p>std::ベクトル&lt;int8_t&gt;</p></td>
     <td><p>密な符号付きバイトベクトル。</p></td>
   </tr>
   <tr>
     <td><p>[Function](./Function-Function) または構造体フィールド入力</p></td>
     <td><p>AddEmbeddedText() / WithEmbeddedTexts(); AddEmbeddingList() / WithEmbeddingLists()</p></td>
     <td><p>std::string または EmbeddingList</p></td>
     <td><p>サポートされている関数では埋め込みテキストを、構造体フィールドの ANN 検索では埋め込みリストを使用します。</p></td>
   </tr>
</table>

- `SetSkipRLS(bool skip_rls)`

    このリクエストで行レベルセキュリティの適用をバイパスするかどうかを設定します。

- `WithSkipRLS(bool skip_rls)`

    このリクエストで行レベルセキュリティの適用をバイパスするかどうかを設定します。

- `SetRLSPrincipal(const std::string& principal)`

    このリクエストのアプリケーションレベルの行レベルセキュリティプリンシパルを設定します。

- `WithRLSPrincipal(const std::string& principal)`

    このリクエストのアプリケーションレベルの行レベルセキュリティプリンシパルを設定します。

- `SetExternalFilterFunc(const std::function<Status(SingleResult&)>& func)`

    イテレーターが返す前に、返却されるヒットページごとに適用されるクライアント側のページフィルターを設定します。

- `SetPkSchema(const FieldSchema& schema)`

    イテレーターのページング値を正しくエスケープするために使用する主キースキーマを設定します。

- `SetCollectionID(int64_t id)`

    サーバー側のキャッシュ動作で必要な場合に、イテレーターのページング用のコレクション ID を明示的に設定します。

- `SetBatchSize(int64_t batch_size)`

    各イテレーターページで要求するレコード数を設定します。

**戻り値：**

*[Status](./Client-Status)*

操作が成功したかどうかを示すステータスを返します。

### [FieldData](./Vector-FieldData)\{#fielddata}

フィールドペイロードには、[FieldData](./Vector-FieldData)、その具象エイリアス、および `FieldDataPtr` を使用します。テンプレートメソッド、配列およびバイナリの特殊化、サポートされているペイロード形式については、そのページを参照してください。

### EmbeddingList\{#embeddinglist}

詳細は [EmbeddingList](./Vector-EmbeddingList) を参照してください。

### FunctionScore\{#functionscore}

詳細は [FunctionScore](./Vector-FunctionScore) を参照してください。

### 出力フィールド型\{#output-field-types}

要求したエンティティフィールドは、`FieldDataPtr` を介して返されます。具象 `XxxFieldData` 型は、フィールドのスキーマ [DataType](./Collections-DataType) に従います。ベースポインターには `OutputField(name)` を、チェック済みの共有ポインターキャストには `OutputField<T>(name)` を使用します。

ポインターの規則は XxxFieldDataPtr = std::shared_ptr&lt;XxxFieldData&gt; です。この結果表現は検索インターフェイスで使用され、ポインターエイリアスが別々の API ページになるわけではありません。

### Iterator\{#iterator}

抽象基底クラスです。直接インスタンス化しないでください。以下の SearchIterator エイリアスを使用してください。

```cpp
template <typename T>
class Iterator {
 public:
    virtual Status Next(T& results) = 0;
    virtual Status Cursor(QueryIteratorCursor& cursor) const;
};
```

- `virtual Status Next(T& results) = 0`

- `virtual Status Cursor(QueryIteratorCursor& cursor) const`

    現在の位置を再開可能なカーソルとしてキャプチャします。これをサポートするのは QueryIterator のみです。SearchIterator は `StatusCode::NOT_SUPPORTED` を返します。詳細については、[QueryIterator](./Vector-QueryIterator) ページの [QueryIteratorCursor](./Vector-QueryIterator#queryiteratorcursor) ドキュメントを参照してください。

### SearchIterator\{#searchiterator}

`SearchIterator()` 呼び出しからの `SingleResult` バッチを反復処理します。`Next()` を呼び出すたびに、`SingleResult` に次のヒットバッチが格納されます。

```cpp
using SearchIterator    = Iterator<SingleResult>;
using SearchIteratorPtr = std::shared_ptr<SearchIterator>;
```

`MilvusClientV2::SearchIterator(SearchIteratorRequest&, SearchIteratorPtr&)` を介して取得します。

**エラーハンドリング：**

- **[Status](./Client-Status)**

    失敗は返された [Status](./Client-Status) を介して報告されます。SDK は内部例外を OK 以外の [Status](./Client-Status) に変換します。パブリック API 呼び出しでは例外はスローされません。失敗の詳細については、`status.IsOk()` と `status.Message()` を確認してください。

## 例\{#example}

C++ SDK で SearchIterator() を使用する方法を示します。

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
util::CheckStatus(client->Connect(connect_param));

auto request = milvus::SearchIteratorRequest();
milvus::SearchIteratorPtr response;
util::CheckStatus(client->SearchIterator(request, response));
```
