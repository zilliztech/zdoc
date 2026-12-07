### Search with the rerank function

<div class="multipleCode">
    <a href="#python">Python</a>
    <a href="#java">Java</a>
    <a href="#go">Go</a>
    <a href="#rust">Rust</a>
    <a href="#cpp">C++</a>
    <a href="#javascript">NodeJS</a>
    <a href="#csharp">C#</a>
    <a href="#bash">cURL</a>
</div>

```python
query_vector = [0.12, 0.21, 0.29, 0.41]

results = client.search(
    collection_name=collection_name,
    data=[query_vector],
    anns_field="dense",
    limit=3,
    output_fields=["document"],
    # highlight-next-line
    ranker=cohere_ranker,
)

print(results)
```

```java
String collectionName = "cohere_rerank_demo";

CreateCollectionReq.Function cohere_ranker = CreateCollectionReq.Function.builder()
        .name("cohere_semantic_ranker")
        .functionType(FunctionType.RERANK)
        .inputFieldNames(Collections.singletonList("document"))
        .param("reranker", "model")
        .param("provider", "cohere")
        .param("model_name", "rerank-english-v3.0")
        .param("queries", "[\"renewable energy developments\"]")
        .param("integration_id", "YOUR_INTEGRATION_ID")
        .build();

List<Float> queryVector = Arrays.asList(0.12f, 0.21f, 0.29f, 0.41f);

SearchResp searchResp = client.search(SearchReq.builder()
        .collectionName(collectionName)
        .data(Collections.singletonList(new FloatVec(queryVector)))
        .annsField("dense")
        .topK(3)
        .outputFields(Collections.singletonList("document"))
        // highlight-next-line
        .ranker(cohere_ranker)
        .build());

System.out.println(searchResp.getSearchResults());
```

```go
collectionName := "cohere_rerank_demo"

cohere_ranker := entity.NewFunction().
    WithName("cohere_semantic_ranker").
    WithType(entity.FunctionTypeRerank).
    WithInputFields("document").
    WithParam("reranker", "model").
    WithParam("provider", "cohere").
    WithParam("model_name", "rerank-english-v3.0").
    WithParam("queries", []string{"renewable energy developments"})
cohere_ranker.WithParam("integration_id", "YOUR_INTEGRATION_ID")

query_vector := entity.FloatVector{0.12, 0.21, 0.29, 0.41}

results, err := client.Search(ctx, milvusclient.NewSearchOption(collectionName, 3, []entity.Vector{query_vector}).
    WithANNSField("dense").
    WithOutputFields("document").
    // highlight-next-line
    WithFunctionReranker(cohere_ranker))
if err != nil {
    panic(err)
}

for _, result := range results {
    fmt.Println(result)
}
```

```rust
let collection_name = "cohere_rerank_demo";

let cohere_ranker = FunctionScore::new().add_function(
    Function::new()
        .name("cohere_semantic_ranker")
        .function_type(FunctionType::Rerank)
        .input_fields(["document"])
        .param("reranker", "model")
        .param("provider", "cohere")
        .param("model_name", "rerank-english-v3.0")
        .param("queries", "[\"renewable energy developments\"]")
        .param("integration_id", "YOUR_INTEGRATION_ID")
);

let query_vector = vec![0.12f32, 0.21, 0.29, 0.41];

let response = client.search(
    SearchRequest::builder()
        .collection_name(collection_name)
        .vector_field("dense")
        .vectors(SearchVectors::Float(vec![query_vector]))
        .limit(3)
        .output_fields(["document"])
        // highlight-next-line
        .rerank(cohere_ranker)
        .build()?,
).await?;

println!("{:?}", response);
```

```cpp
std::string collection_name = "cohere_rerank_demo";

auto cohere_ranker = std::make_shared<milvus::FunctionScore>();
auto cohere_function = std::make_shared<milvus::Function>("cohere_semantic_ranker", milvus::FunctionType::RERANK);
cohere_function->AddInputFieldName("document");
cohere_function->AddParam("reranker", "model");
cohere_function->AddParam("provider", "cohere");
cohere_function->AddParam("model_name", "rerank-english-v3.0");
cohere_function->AddParam("queries", "[\"renewable energy developments\"]");
cohere_function->AddParam("integration_id", "YOUR_INTEGRATION_ID");
cohere_ranker->AddFunction(cohere_function);

std::vector<float> query_vector = {0.12f, 0.21f, 0.29f, 0.41f};

milvus::SearchRequest request = milvus::SearchRequest()
    .WithCollectionName(collection_name)
    .WithRerank(cohere_ranker)
    .WithLimit(3)
    .WithAnnsField("dense")
    .AddOutputField("document")
    .AddFloatVector(query_vector);

milvus::SearchResponse response;
auto status = client->Search(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

milvus::EntityRows output_rows;
status = response.Results().Results().at(0).OutputRows(output_rows);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
for (const auto& row : output_rows) {
    std::cout << row << std::endl;
}
```

```javascript
const collection_name = "cohere_rerank_demo";

const cohere_ranker = {
    name: "cohere_semantic_ranker",
    type: FunctionType.RERANK,
    input_field_names: ["document"],
    params: {
        reranker: "model",
        provider: "cohere",
        model_name: "rerank-english-v3.0",
        queries: ["renewable energy developments"],
        integration_id: "YOUR_INTEGRATION_ID",
    },
};

const query_vector = [0.12, 0.21, 0.29, 0.41];

const results = await client.search({
    collection_name: collection_name,
    data: [query_vector],
    anns_field: "dense",
    limit: 3,
    output_fields: ["document"],
    // highlight-next-line
    rerank: cohere_ranker,
});

console.log(results);
```

```csharp
// Execute search with the Cohere rerank function
var queryVector = new ReadOnlyMemory<float>(new float[] { 0.12f, 0.21f, 0.29f, 0.41f }); // Replace with your query vector

SearchResp results = await client.SearchAsync(new SearchReq
{
    CollectionName = collectionName,
    Vectors = [queryVector],
    VectorFieldName = "dense",
    Limit = 3,
    Parameters = new SearchParameters
    {
        OutputFields = { "document" },
        FunctionScoreReranker = cohereRanker
    }
});
```

```bash
curl --request POST \
--url "https://YOUR_ZILLIZ_CLOUD_URI/v2/vectordb/entities/search" \
--header "Authorization: Bearer YOUR_ZILLIZ_CLOUD_TOKEN" \
--header "Content-Type: application/json" \
-d '{
    "collectionName": "cohere_rerank_demo",
    "data": [[0.12, 0.21, 0.29, 0.41]],
    "annsField": "dense",
    "limit": 3,
    "outputFields": ["document"],
    "functionScore": {
        "functions": [
            {
                "name": "cohere_semantic_ranker",
                "type": "Rerank",
                "inputFieldNames": ["document"],
                "params": {
                    "reranker": "model",
                    "provider": "cohere",
                    "model_name": "rerank-english-v3.0",
                    "queries": ["renewable energy developments"],
                    "integration_id": "YOUR_INTEGRATION_ID"
                }
            }
        ]
    }
}'
```

During this search:

1. Zilliz Cloud retrieves candidates using vector search.

1. Cohere Ranker evaluates semantic relevance for each candidate.

1. The result set is reordered before being returned.
