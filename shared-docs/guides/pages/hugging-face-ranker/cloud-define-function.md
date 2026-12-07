### Define the rerank function

Define a `RERANK` function that uses the text stored in `document` to rerank the candidates returned by vector search. The function also specifies the query text, Hugging Face model, and model provider integration.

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
hugging_face_ranker = Function(
    name="hugging_face_semantic_ranker",
    # Use the text stored in the "document" VARCHAR field for reranking.
    input_field_names=["document"],
    function_type=FunctionType.RERANK,
    # highlight-start
    params={
        "reranker": "model",
        "provider": "huggingface",
        "model_name": "sentence-transformers/all-MiniLM-L6-v2",
        "queries": ["renewable energy developments"],
        "integration_id": "YOUR_INTEGRATION_ID",
        "max_client_batch_size": 32,
    },
    # highlight-end
)
```

```java
CreateCollectionReq.Function huggingFaceRanker = CreateCollectionReq.Function.builder()
        .functionType(FunctionType.RERANK)
        .name("hugging_face_semantic_ranker")
        // Use the text stored in the "document" VARCHAR field for reranking.
        .inputFieldNames(Collections.singletonList("document"))
        .param("reranker", "model")
        .param("provider", "huggingface")
        .param("model_name", "sentence-transformers/all-MiniLM-L6-v2")
        .param("queries", "[\"renewable energy developments\"]")
        .param("integration_id", "YOUR_INTEGRATION_ID")
        .param("max_client_batch_size", "32")
        .build();
```

```go
huggingFaceRanker := entity.NewFunction().
    WithName("hugging_face_semantic_ranker").
    // Use the text stored in the "document" VARCHAR field for reranking.
    WithInputFields("document").
    WithType(entity.FunctionTypeRerank).
    WithParam("reranker", "model").
    WithParam("provider", "huggingface").
    WithParam("model_name", "sentence-transformers/all-MiniLM-L6-v2").
    WithParam("queries", []string{"renewable energy developments"}).
    WithParam("integration_id", "YOUR_INTEGRATION_ID").
    WithParam("max_client_batch_size", 32)
```

```rust
let hugging_face_ranker = Function::new()
    .name("hugging_face_semantic_ranker")
    // Use the text stored in the "document" VARCHAR field for reranking.
    .input_fields(["document"])
    .function_type(FunctionType::Rerank)
    .param("reranker", "model")
    .param("provider", "huggingface")
    .param("model_name", "sentence-transformers/all-MiniLM-L6-v2")
    .param("queries", "[\"renewable energy developments\"]")
    .param("integration_id", "YOUR_INTEGRATION_ID")
    .param("max_client_batch_size", "32");
```

```cpp
auto hugging_face_ranker = std::make_shared<milvus::ModelRerank>("hugging_face_semantic_ranker");
hugging_face_ranker->AddInputFieldName("document");
// Use the text stored in the "document" VARCHAR field for reranking.
hugging_face_ranker->SetProvider("huggingface");
hugging_face_ranker->AddParam("model_name", "sentence-transformers/all-MiniLM-L6-v2");
hugging_face_ranker->SetQueries({"renewable energy developments"});
hugging_face_ranker->AddParam("integration_id", "YOUR_INTEGRATION_ID");
hugging_face_ranker->AddParam("max_client_batch_size", "32");
```

```javascript
const huggingFaceRanker = {
  name: 'hugging_face_semantic_ranker',
  // Use the text stored in the "document" VARCHAR field for reranking.
  input_field_names: ['document'],
  type: FunctionType.RERANK,
  params: {
    reranker: 'model',
    provider: 'huggingface',
    model_name: 'sentence-transformers/all-MiniLM-L6-v2',
    queries: ['renewable energy developments'],
    integration_id: 'YOUR_INTEGRATION_ID',
    max_client_batch_size: 32,
  },
};
```

```csharp
ModelRerank huggingFaceRanker = new ModelRerank("hugging_face_semantic_ranker")
    // Use the text stored in the "document" VARCHAR field for reranking.
    .WithProvider("huggingface")
    .WithQueries(["renewable energy developments"]);
huggingFaceRanker.InputFieldNames.Add("document");
huggingFaceRanker.Params["model_name"] = "sentence-transformers/all-MiniLM-L6-v2";
huggingFaceRanker.Params["integration_id"] = "YOUR_INTEGRATION_ID";
huggingFaceRanker.Params["max_client_batch_size"] = "32";
```

```bash
# restful
export RANKER='{
    "name": "hugging_face_semantic_ranker",
    "type": "Rerank",
    "inputFieldNames": ["document"],
    "outputFieldNames": [],
    "params": {
        "reranker": "model",
        "provider": "huggingface",
        "model_name": "sentence-transformers/all-MiniLM-L6-v2",
        "queries": ["renewable energy developments"],
        "integration_id": "YOUR_INTEGRATION_ID",
        "max_client_batch_size": 32
    }
}'
```

The example uses `sentence-transformers/all-MiniLM-L6-v2` only to demonstrate the configuration. The model is not a Zilliz Cloud recommendation or certification.

The following table describes all user-configurable entries in `params` for Hugging Face Ranker:

| Parameter | Required | Description |
| --- | --- | --- |
| `reranker` | Yes | The reranking implementation. Set this value to `model`. |
| `provider` | Yes | The Zilliz Cloud model provider. Set this value to `huggingface`. |
| `model_name` | Yes | The Hugging Face Model ID for a model currently served through `hf-inference` for the `sentence-similarity` task. |
| `queries` | Yes | A list of query texts used for reranking. Provide one string for each search query (`nq`), even when the initial search uses query vectors. |
| `integration_id` | Yes | The ID of the Hugging Face model provider integration. For instructions, see [Integrate with Model Providers](integrate-with-model-providers.md). |
| `max_client_batch_size` | No | The maximum number of candidate texts sent to Hugging Face in one request. The default value is `32`. The value must be greater than `0`. |

Do not include the Hugging Face credential in the function definition.
