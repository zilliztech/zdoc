### Define the rerank function

Voyage AI Ranker is defined **at search time**, not as part of the collection schema.

The rerank function specifies:

- which text field (`VARCHAR`) to rerank

- which Voyage AI model to use

- how queries and documents are truncated or validated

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
voyage_ranker = Function(
    name="voyage_semantic_ranker",
    input_field_names=["document"],
    function_type=FunctionType.RERANK,
    params={
        "reranker": "model",
        "provider": "voyageai",
        "model_name": "rerank-2.5",
        "queries": ["renewable energy developments"],
        "truncation": True,
        "integration_id": "YOUR_INTEGRATION_ID",
    }
)
```

```java
Map<String, String> params = new HashMap<>();
params.put("reranker", "model");
params.put("provider", "voyageai");
params.put("model_name", "rerank-2.5");
params.put("queries", "[\"renewable energy developments\"]");
params.put("truncation", "true");
params.put("integration_id", "YOUR_INTEGRATION_ID");

CreateCollectionReq.Function voyage_ranker = CreateCollectionReq.Function.builder()
        .name("voyage_semantic_ranker")
        .functionType(FunctionType.RERANK)
        .inputFieldNames(Arrays.asList("document"))
        .params(params)
        .build();
```

```go
voyage_ranker := entity.NewFunction().
    WithName("voyage_semantic_ranker").
    WithType(entity.FunctionTypeRerank).
    WithInputFields("document").
    WithParam("reranker", "model").
    WithParam("provider", "voyageai").
    WithParam("model_name", "rerank-2.5").
    WithParam("queries", []string{"renewable energy developments"}).
    WithParam("truncation", true)
voyage_ranker.WithParam("integration_id", "YOUR_INTEGRATION_ID")
```

```rust
let voyage_ranker = Function::new()
    .name("voyage_semantic_ranker")
    .function_type(FunctionType::Rerank)
    .input_fields(["document"])
    .param("reranker", "model")
    .param("provider", "voyageai")
    .param("model_name", "rerank-2.5")
    .param("queries", "[\"renewable energy developments\"]")
    .param("truncation", "true")
    .param("integration_id", "YOUR_INTEGRATION_ID");
```

```cpp
milvus::FunctionPtr voyage_ranker = std::make_shared<milvus::Function>(
    "voyage_semantic_ranker", milvus::FunctionType::RERANK);
voyage_ranker->AddInputFieldName("document");
voyage_ranker->AddParam("reranker", "model");
voyage_ranker->AddParam("provider", "voyageai");
voyage_ranker->AddParam("model_name", "rerank-2.5");
voyage_ranker->AddParam("queries", "[\"renewable energy developments\"]");
voyage_ranker->AddParam("truncation", "true");
voyage_ranker->AddParam("integration_id", "YOUR_INTEGRATION_ID");
```

```javascript
const voyage_ranker = {
  name: "voyage_semantic_ranker",
  type: FunctionType.RERANK,
  input_field_names: ["document"],
  params: {
    reranker: "model",
    provider: "voyageai",
    model_name: "rerank-2.5",
    queries: ["renewable energy developments"],
    truncation: true,
    integration_id: "YOUR_INTEGRATION_ID",
  },
};
```

```csharp
var voyageRanker = new ModelRerank("voyage_semantic_ranker")
    .WithProvider("voyageai")
    .WithQueries(new[] { "renewable energy developments" });
voyageRanker.InputFieldNames.Add("document");
voyageRanker.Params["model_name"] = "rerank-2.5";
voyageRanker.Params["integration_id"] = "YOUR_INTEGRATION_ID";
```

```bash
# Note: The RESTful API defines the rerank function inline in the search
# request via the "functionScore" field; there is no separate "define
# function" step for the RESTful API.
```

<div class="alert note">

The number of strings in `queries` must match the number of queries issued in the search request.

</div>
