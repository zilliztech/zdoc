### Define the rerank function

Cohere Ranker is defined **at search time**, not as part of the collection schema.

The rerank function specifies:

- which text field (`VARCHAR`) to rerank

- which Cohere rerank model to use

- which query text is evaluated for relevance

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
cohere_ranker = Function(
    name="cohere_semantic_ranker",
    input_field_names=["document"],
    # highlight-next-line
    function_type=FunctionType.RERANK,
    params={
        "reranker": "model",
        "provider": "cohere",
        "model_name": "rerank-english-v3.0",
        "queries": ["renewable energy developments"],
        "integration_id": "YOUR_INTEGRATION_ID",
    }
)
```

```java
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
```

```go
cohere_ranker := entity.NewFunction().
    WithName("cohere_semantic_ranker").
    WithType(entity.FunctionTypeRerank).
    WithInputFields("document").
    WithParam("reranker", "model").
    WithParam("provider", "cohere").
    WithParam("model_name", "rerank-english-v3.0").
    WithParam("queries", []string{"renewable energy developments"})
cohere_ranker.WithParam("integration_id", "YOUR_INTEGRATION_ID")
```

```rust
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
```

```cpp
auto cohere_ranker = std::make_shared<milvus::FunctionScore>();
auto cohere_function = std::make_shared<milvus::Function>("cohere_semantic_ranker", milvus::FunctionType::RERANK);
cohere_function->AddInputFieldName("document");
cohere_function->AddParam("reranker", "model");
cohere_function->AddParam("provider", "cohere");
cohere_function->AddParam("model_name", "rerank-english-v3.0");
cohere_function->AddParam("queries", "[\"renewable energy developments\"]");
cohere_function->AddParam("integration_id", "YOUR_INTEGRATION_ID");
cohere_ranker->AddFunction(cohere_function);
```

```javascript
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
```

```csharp
var cohereRanker = new ModelRerank("cohere_semantic_ranker")
    .WithProvider("cohere")
    .WithQueries(new[] { "renewable energy developments" });
cohereRanker.InputFieldNames.Add("document");
cohereRanker.Params["model_name"] = "rerank-english-v3.0";
cohereRanker.Params["integration_id"] = "YOUR_INTEGRATION_ID";
```

```bash
# The rerank function is defined at search time in the RESTful API.
# Pass it inline as the "functionScore" parameter of the /v2/vectordb/entities/search request (see the next section).
```

<div class="alert note">

The number of strings in `queries` must match the number of queries issued in the search request.

</div>
