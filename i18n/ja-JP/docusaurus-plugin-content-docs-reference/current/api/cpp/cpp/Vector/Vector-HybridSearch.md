---
title: "HybridSearch() | C++"
slug: /cpp/cpp/Vector-HybridSearch
sidebar_label: "HybridSearch()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "指定されたパラメーターに基づいてコレクションをハイブリッド検索し、結果を返します。 | C++"
type: docx
token: EHmkdGRrlooizbxSZ8wc9CYgnAb
sidebar_position: 3
keywords: 
  - AI チャットボット
  - コサイン距離
  - ベクトルデータベースとは
  - vectordb
  - zilliz
  - zilliz cloud
  - クラウド
  - HybridSearch()
  - cppv30
displayed_sidebar: cppSidebar

---

# HybridSearch()

指定されたパラメーターに基づいてコレクションをハイブリッド検索し、結果を返します。

```cpp
Status HybridSearch(const HybridSearchRequest& request, HybridSearchResponse& response)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = HybridSearchRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithPartitionNames(partition_names)
    .AddPartitionName(partition_name)
    .WithOutputFields(output_field_names)
    .AddOutputField(output_field)
    .WithConsistencyLevel(consistency_level)
    .WithSubRequests(requests)
    .AddSubRequest(request)
    .WithRerank(rerank)
    .WithFunctionChains(function_chains)
    .AddFunctionChain(function_chain)
    .WithLimit(limit)
    .WithOffset(offset)
    .WithRoundDecimal(round_decimal)
    .WithIgnoreGrowing(ignore_growing)
    .AddExtraParam(key, value)
    .WithTimeFields(time_fields)
    .WithGroupByField(field_name)
    .WithGroupSize(group_size)
    .WithStrictGroupSize(strict_group_size);
```

### HybridSearchRequest\{#hybridsearchrequest}

**リクエストメソッド:**

- `WithDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合はデフォルトのデータベースが使用されます。

- `SetDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合はデフォルトのデータベースが使用されます。

- `WithCollectionName(const std::string& collection_name)`

    コレクション名を設定します。

- `SetCollectionName(const std::string& collection_name)`

    コレクション名を設定します。

- `WithPartitionNames(std::set<std::string>&& partition_names)`

    パーティション名を設定します。パーティション名が空の場合は、コレクション全体に対してクエリが実行されます。

- `SetPartitionNames(std::set<std::string>&& partition_names)`

    パーティション名を設定します。パーティション名が空の場合は、コレクション全体に対してクエリが実行されます。

- `AddPartitionName(const std::string& partition_name)`

    パーティション名を追加します。

- `WithOutputFields(std::set<std::string>&& output_field_names)`

    出力フィールド名を設定します。

- `SetOutputFields(std::set<std::string>&& output_field_names)`

    出力フィールド名を設定します。

- `AddOutputField(const std::string& output_field)`

    出力フィールドを追加します。

- `WithConsistencyLevel(ConsistencyLevel consistency_level)`

    一貫性レベルを設定します。詳細は、[Consistency Level](https://milvus.io/docs/consistency.md#Consistency-Level) を参照してください。

- `SetConsistencyLevel(::milvus::ConsistencyLevel consistency_level)`

    一貫性レベルを設定します。

- `WithSubRequests(std::vector<SubSearchRequestPtr>&& requests)`

    サブ検索リクエストを設定します。

- `SetSubRequests(std::vector<SubSearchRequestPtr>&& requests)`

    サブ検索リクエストを設定します。

- `AddSubRequest(const SubSearchRequestPtr& request)`

    サブ検索リクエストを追加します。

- `WithRerank(const FunctionPtr& rerank)`

    RRF/Weighted 関数などのリランクを設定します。[Weighted Ranker](https://milvus.io/docs/weighted-ranker.md) およびその関連ページを参照してください。

- `SetRerank(const FunctionPtr& rerank)`

    RRF/Weighted 関数などのリランクを設定します。詳細は次のドキュメントを参照してください：https://milvus.io/docs/reranking.md

- `WithLimit(int64_t limit)`

    検索上限（topk）を設定します。

- `SetLimit(int64_t limit)`

    検索上限（topk）を設定します。

- `WithOffset(int64_t offset)`

    オフセット値を設定します。注：この値は ExtraParams に格納されます。

- `SetOffset(int64_t offset)`

    オフセット値を設定します。注：この値は ExtraParams に格納されます。

- `WithRoundDecimal(int64_t round_decimal)`

    小数点以下の丸め桁数を設定します。

- `SetRoundDecimal(int64_t round_decimal)`

    小数点以下の丸め桁数を設定します。

- `WithIgnoreGrowing(bool ignore_growing)`

    成長中を無視するフラグを設定します。

- `SetIgnoreGrowing(bool ignore_growing)`

    成長中を無視するフラグを設定します。

- `AddExtraParam(const std::string& key, const std::string& value)`

    「nlist」、「ef」などの追加パラメーターを追加します。

- `WithGroupByField(const std::string& field_name)`

    グループ化フィールドの値を設定します。

- `SetGroupByField(const std::string& field_name)`

    グループ化フィールドの値を設定します。

- `WithGroupSize(int64_t group_size)`

    グループサイズの値を設定します。

- `SetGroupSize(int64_t group_size)`

    グループサイズの値を設定します。

- `WithStrictGroupSize(bool strict_group_size)`

    厳密なグループサイズフラグを設定します。

- `SetStrictGroupSize(bool strict_group_size)`

    厳密なグループサイズフラグを設定します。

- `TimeFields() const`

    Timestamptz フィールドから抽出するタイムスタンプ要素を取得します。`"year, month, day"` などのカンマ区切りのリストを返します。注：この値は ExtraParams に格納されます。

- `SetTimeFields(const std::string& time_fields)`

    Timestamptz フィールドから抽出するタイムスタンプ要素を、たとえば `"year, month, day"` のように設定します。注：この値は ExtraParams に格納されます。

- `WithTimeFields(const std::string& time_fields)`

    Timestamptz フィールドから抽出するタイムスタンプ要素を、たとえば `"year, month, day"` のように設定します。注：この値は ExtraParams に格納されます。

### SubSearchRequest\{#subsearchrequest}

```cpp
SubSearchRequest()
    .WithAnnsField(field_name)
    .WithLimit(limit)
    .WithFilter(filter)
    .WithMetricType(metric_type)
    .WithTimezone(tz)
    .AddFloatVector(vector)       // or any Add*/With* vector method
    .WithFloatVectors(vectors);   // batch assignment
```

**リクエストメソッド:**

- `WithAnnsField(const std::string& ann_field)`

    ANN 検索の対象フィールドを設定します。

- `WithLimit(int64_t limit)`

    このサブ検索の検索上限（topk）を設定します。

- `SetLimit(int64_t limit)`

    検索上限（topk）を設定します。

- `WithFilter(std::string filter)`

    このサブ検索のフィルター式を設定します。

- `WithMetricType(milvus::MetricType metric_type)`

    このサブ検索のメトリックタイプを指定します。

- `WithTimezone(const std::string& timezone)`

    タイムゾーンを設定します。Timestamptz フィールドに対して有効です。

**継承されるベクトルメソッド**（いずれもチェーン用に `SubSearchRequest&` を返します）:

- `AddFloatVector(const FloatVecFieldData::ElementT& vector)`

    密な浮動小数点ベクトルを 1 つ追加します。

- `AddBinaryVector(const std::string& vector)`

    バイナリベクトルを 1 つ追加します。文字列オーバーロードは文字列をバイナリバイトに変換します。

- `AddSparseVector(const SparseFloatVecFieldData::ElementT& vector)`

    インデックスと値のデータからスパースベクトルを 1 つ追加します。

- `AddFloat16Vector(const Float16VecFieldData::ElementT& vector)`

    float16 ベクトルを 1 つ追加します。

- `AddBFloat16Vector(const BFloat16VecFieldData::ElementT& vector)`

    bfloat16 ベクトルを 1 つ追加します。

- `AddInt8Vector(const Int8VecFieldData::ElementT& vector)`

    密な int8 ベクトルを 1 つ追加します。

- `AddEmbeddedText(const std::string& text)`

    BM25 など、サポートされているテキスト埋め込み関数に埋め込みテキストを追加します。

- `AddEmbeddingList(EmbeddingList&& emb_list)`

    構造体フィールド ANN 検索用の埋め込みリストを追加します。

- `WithFloatVectors(std::vector<FloatVecFieldData::ElementT>&& vectors)`

    密な float ベクトルを一括設定します。

- `WithSparseVectors(...)`, `WithFloat16Vectors(...)`, etc.

    対応する追加メソッドの一括処理用バリエーションです。

### クエリベクトルの型\{#query-vector-types}

各 `SubSearchRequest` は、対象フィールドの [DataType](./Collections-DataType) に一致するクエリベクトル表現を 1 つ受け取ります。対応する追加メソッドまたは一括ビルダーメソッドを使用してください。これらはクエリ入力であり、コレクションのカラムペイロードではありません。

<table>
   <tr>
     <th><p>スキーマ [DataType](./Collections-DataType)</p></th>
     <th><p>リクエストメソッド</p></th>
     <th><p>C++ での表現</p></th>
     <th><p>注記</p></th>
   </tr>
   <tr>
     <td><p>FLOAT_VECTOR</p></td>
     <td><p>AddFloatVector(), WithFloatVectors()</p></td>
     <td><p>std::ベクトル&lt;float&gt;</p></td>
     <td><p>密な float ベクトルです。</p></td>
   </tr>
   <tr>
     <td><p>BINARY_VECTOR</p></td>
     <td><p>AddBinaryVector(), WithBinaryVectors()</p></td>
     <td><p>バイナリバイト、または文字列による簡易入力です。</p></td>
     <td><p>専用のバイナリベクトル表現を使用します。</p></td>
   </tr>
   <tr>
     <td><p>SPARSE_FLOAT_VECTOR</p></td>
     <td><p>AddSparseVector(), WithSparseVectors()</p></td>
     <td><p>std::map\<uint32_t, float> またはサポートされている JSON 形式です。</p></td>
     <td><p>スパースなインデックスと値のペアです。</p></td>
   </tr>
   <tr>
     <td><p>FLOAT16_VECTOR</p></td>
     <td><p>AddFloat16Vector(), WithFloat16Vectors()</p></td>
     <td><p>std::ベクトル&lt;uint16_t&gt; または変換可能な float ベクトルです。</p></td>
     <td><p>float オーバーロードは変換を実行します。</p></td>
   </tr>
   <tr>
     <td><p>BFLOAT16_VECTOR</p></td>
     <td><p>AddBFloat16Vector(), WithBFloat16Vectors()</p></td>
     <td><p>std::ベクトル&lt;uint16_t&gt; または変換可能な float ベクトルです。</p></td>
     <td><p>float オーバーロードは変換を実行します。</p></td>
   </tr>
   <tr>
     <td><p>INT8_VECTOR</p></td>
     <td><p>AddInt8Vector(), WithInt8Vectors()</p></td>
     <td><p>std::ベクトル&lt;int8_t&gt;</p></td>
     <td><p>密な符号付きバイトベクトルです。</p></td>
   </tr>
   <tr>
     <td><p>[Function](./Function-Function) または構造体フィールド入力です。</p></td>
     <td><p>AddEmbeddedText() / WithEmbeddedTexts(); AddEmbeddingList() / WithEmbeddingLists()</p></td>
     <td><p>std::string or EmbeddingList</p></td>
     <td><p>サポートされている関数には埋め込みテキストを、構造体フィールドの ANN 検索には埋め込みリストを使用します。</p></td>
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

- `AddFunctionChain(const FunctionChain& function_chain)`

    リランキング関数チェーンを 1 つ追加します。関数チェーンとリランクは併用できません。詳細は、[FunctionChain](./FunctionChain-FunctionChain) を参照してください。

- `SetFunctionChains(std::vector<FunctionChain>&& function_chains)`

    ハイブリッド検索の結果に適用するリランキング関数チェーンを設定します。関数チェーンとリランクは併用できません。

- `WithFunctionChains(std::vector<FunctionChain>&& function_chains)`

    ハイブリッド検索の結果に適用するリランキング関数チェーンを設定します。関数チェーンとリランクは併用できません。

**戻り値:**

*[Status](./Client-Status)*

操作が成功したかどうかを示すステータスを返します。

### [FieldData](./Vector-FieldData)\{#fielddata}

フィールドペイロードは [FieldData](./Vector-FieldData)、その具象エイリアス、および `FieldDataPtr` を使用します。テンプレートメソッド、配列とバイナリの特殊化、およびサポートされているペイロード形式については、そのページを参照してください。

### EmbeddingList\{#embeddinglist}

[EmbeddingList](./Vector-EmbeddingList) を参照してください。

### SearchResults\{#searchresults}

`SearchResponse::Results()` は、検索呼び出し全体に対して 1 つの `SearchResults` オブジェクトを返します。`SearchResults` にはクエリベクトルごとに 1 つの `SingleResult` が含まれ、クエリベクトルの順序が維持されます。

このクラスは、`SearchResponse` または `HybridSearchResponse` に対して `Results()` を呼び出すことで返されます。

```cpp
SearchResults();
explicit SearchResults(std::vector<SingleResult>&& results);
```

**メソッド:**

- `const std::vector<SingleResult>& Results() const`

    クエリベクトルごとに 1 つの `SingleResult` を、ベクトルがリクエストに追加された順序と同じ順序で返します。

- `const std::vector<float>& Recalls() const`

    クエリベクトルごとの再現率値です。Zilliz Cloud インスタンスで `enable_recall_calculation` が `true` に設定されて検索が実行された場合にのみ設定されます。それ以外の場合、ベクトルは空です。

#### SearchResponse の統計\{#searchresponse-statistics}

`HybridSearchResponse` オブジェクトは、検索のコストを表す実行統計を公開します。

**メソッド:**

- `int64_t Cost() const`

    検索の実行コストをコスト単位で返します。報告されない場合は -1 を返します。

- `int64_t ScannedRemoteBytes() const`

    リモートストレージからスキャンされたバイト数を返します。

- `int64_t ScannedTotalBytes() const`

    スキャンされた合計バイト数を返します。

- `float CacheHitRatio() const`

    キャッシュヒット率を 0.0 から 1.0 の範囲の値として返します。

- `uint64_t SessionTs() const`

    セッション内の一貫性を保証するために使用される、検索のセッションタイムスタンプを返します。

- `const AggregationBuckets& AggregationBuckets() const`

    検索クエリごとにグループ化された集計バケットを返します。外側のベクトルはクエリの順序に従います。バケットがないクエリは空の内側ベクトルを保持するため、インデックスは検索リクエストと整合したままになります。詳細は、[SearchAggregation](./Vector-SearchAggregation) を参照してください。

#### SingleResult\{#singleresult}

`SingleResult` には、1 つのクエリベクトルに対する top-k ヒットが含まれ、スコア、プライマリキー、および要求された出力フィールドが格納されています。`SearchResults` は、これらのクエリごとの結果を含む外側のコレクションです。

```cpp
struct SingleResult {
    SingleResult(const std::string& pk_name, const std::string& score_name,
                 std::vector<FieldDataPtr>&& output_fields,
                 const std::set<std::string>& output_names);
};

using SingleResultPtr = std::shared_ptr<SingleResult>;
```

**メソッド:**

- `const std::vector<float>& Scores() const`

    このクエリベクトルの類似度スコアまたは距離を返します。

- `IDArray Ids() const`

    ヒットのプライマリキー値を返します。プライマリキーフィールドの型を保持する必要がある場合は、OutputField() を使用してください。

- `const std::string& PrimaryKeyName() const`

    サーバーから報告されたプライマリキーフィールド名を返します。

- `const std::string& ScoreName() const`

    衝突回避プレフィックスを含む、結果のスコアフィールド名を返します。

- `FieldDataPtr OutputField(const std::string& name) const`

    名前を指定して、要求された出力フィールドを 1 つ返します。テンプレートオーバーロードは、それを要求された具象 [FieldData](./Vector-FieldData) 型にキャストします。

- `const std::vector<FieldDataPtr>& OutputFields() const`

    要求されたすべての出力フィールドを FieldDataPtr 値として返します。

- `const std::set<std::string>& OutputFieldNames() const`

    要求された出力フィールドの名前を返します。

- `Status OutputRows(EntityRows& rows) const`

    すべてのヒットを行指向のエンティティデータとして実体化します。

- `Status OutputRow(int i, EntityRow& row) const`

    0 から始まるインデックスで 1 つのヒットを実体化します。

- `uint64_t GetRowCount() const`

    この結果のヒット数を返します。

- `Status OutputHighlightResult(int i, HighlightResults& result) const`

    1 行のハイライト結果を返します。インデックスが範囲外の場合は `INVALID_ARGUMENT` を返します。

- `SingleResult& WithHighlightResults(std::vector<HighlightResults>&& highlight_results)`

    この検索結果のフィールドごとのハイライト結果を設定します。

- `void Clear()`

    結果データをクリアします。

- `Status FilterRows(const std::vector<uint64_t>& keep_indices)`

    `keep_indices` 内のインデックスを持つ行のみを保持し、それ以外の行は削除します。検索イテレーターのクライアント側ページフィルターで使用されます。

**エラー処理:**

- **[Status](./Client-Status)**

    失敗は返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を非 OK の [Status](./Client-Status) に変換します。パブリック API 呼び出しは例外をスローしません。失敗の詳細については、`status.IsOk()` および `status.Message()` を確認してください。

#### 出力フィールドの型\{#output-field-types}

要求されたエンティティフィールドは `FieldDataPtr` を通じて返されます。具体的な `XxxFieldData` 型は、フィールドのスキーマ [DataType](./Collections-DataType) に従います。ベースポインターには `OutputField(name)` を、型チェック付きの共有ポインターキャストには `OutputField<T>(name)` を使用します。

ポインターの規則は `XxxFieldDataPtr = std::shared_ptr<XxxFieldData>` です。この結果表現は検索インターフェースとクエリインターフェースで共有されており、ポインターエイリアスが個別の API ページになるわけではありません。

## 例\{#example}

C++ SDK を使用した HybridSearch() の使用例を示します。

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
util::CheckStatus(client->Connect(connect_param));

auto request = milvus::HybridSearchRequest();
milvus::HybridSearchResponse response;
util::CheckStatus(client->HybridSearch(request, response));
```
