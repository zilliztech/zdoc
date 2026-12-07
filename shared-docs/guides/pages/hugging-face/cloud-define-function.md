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
text_embedding_function = Function(
    name="hugging_face_embedding",
    input_field_names=["document"],
    output_field_names=["dense"],
    function_type=FunctionType.TEXTEMBEDDING,
    # highlight-start
    params={
        "provider": "huggingface",
        "model_name": "BAAI/bge-small-en-v1.5",
        "integration_id": "YOUR_INTEGRATION_ID",
        "normalize": "true",
        "truncate": "true",
    },
    # highlight-end
)

schema.add_function(text_embedding_function)
```

```java
Function function = Function.builder()
        .functionType(FunctionType.TEXTEMBEDDING)
        .name("hugging_face_embedding")
        .inputFieldNames(Collections.singletonList("document"))
        .outputFieldNames(Collections.singletonList("dense"))
        .param("provider", "huggingface")
        .param("model_name", "BAAI/bge-small-en-v1.5")
        .param("integration_id", "YOUR_INTEGRATION_ID")
        .param("normalize", "true")
        .param("truncate", "true")
        .build();
schema.addFunction(function);
```

```go
function := entity.NewFunction().
    WithName("hugging_face_embedding").
    WithType(entity.FunctionTypeTextEmbedding).
    WithInputFields("document").
    WithOutputFields("dense").
    WithParam("provider", "huggingface").
    WithParam("model_name", "BAAI/bge-small-en-v1.5").
    WithParam("integration_id", "YOUR_INTEGRATION_ID").
    WithParam("normalize", "true").
    WithParam("truncate", "true")

schema.WithFunction(function)
```

```rust
let function = Function::new()
    .name("hugging_face_embedding")
    .function_type(FunctionType::TextEmbedding)
    .input_fields(["document"])
    .output_fields(["dense"])
    .params(HashMap::from([
        ("provider".into(), "huggingface".into()),
        ("model_name".into(), "BAAI/bge-small-en-v1.5".into()),
        ("integration_id".into(), "YOUR_INTEGRATION_ID".into()),
        ("normalize".into(), "true".into()),
        ("truncate".into(), "true".into()),
    ]));

schema.add_function(function);
```

```cpp
milvus::FunctionPtr function = std::make_shared<milvus::Function>("hugging_face_embedding", milvus::FunctionType::TEXTEMBEDDING);
function->AddInputFieldName("document");
function->AddOutputFieldName("dense");
function->AddParam("provider", "huggingface");
function->AddParam("model_name", "BAAI/bge-small-en-v1.5");
function->AddParam("integration_id", "YOUR_INTEGRATION_ID");
function->AddParam("normalize", "true");
function->AddParam("truncate", "true");
schema->AddFunction(function);
```

```javascript
const hfFunc = {
  name: 'hugging_face_embedding',
  type: 'TextEmbedding',
  input_field_names: ['document'],
  output_field_names: ['dense'],
  params: {
    provider: 'huggingface',
    model_name: 'BAAI/bge-small-en-v1.5',
    integration_id: 'YOUR_INTEGRATION_ID',
    normalize: 'true',
    truncate: 'true',
  },
};
```

```csharp
// Note: TEXTEMBEDDING function params (provider/model_name/integration_id/normalize/truncate)
// are not yet publicly settable in milvus-sdk-csharp as of v3.0.0.
```

```bash
# Define the text embedding function
FUNCTION='{
  "name": "hugging_face_embedding",
  "type": "TextEmbedding",
  "inputFieldNames": ["document"],
  "outputFieldNames": ["dense"],
  "params": {
    "provider": "huggingface",
    "model_name": "BAAI/bge-small-en-v1.5",
    "integration_id": "YOUR_INTEGRATION_ID",
    "normalize": "true",
    "truncate": "true"
  }
}'
```

The following table describes all supported entries in `params`. The Hugging Face request options follow the [Feature Extraction API specification](https://huggingface.co/docs/inference-providers/en/tasks/feature-extraction#api-specification); `provider`, `model_name`, `integration_id`, and `max_client_batch_size` configure the {{var.product_name}} integration.

| Parameter | Required | Description |
| --- | --- | --- |
| `provider` | Yes | The {{var.product_name}} model provider. Set this value to `huggingface`. |
| `model_name` | Yes | The Hugging Face Model ID for a model served through `hf-inference` for the `feature-extraction` task. |
| `integration_id` | Yes | The ID of the Hugging Face model provider integration. For instructions, see [Integrate with Model Providers](integrate-with-model-providers.md). |
| `normalize` | No | Whether to request normalized embeddings. If omitted, {{var.product_name}} does not set this option in the Hugging Face request; behavior follows the selected model. |
| `prompt_name` | No | The name of a prompt defined in the selected model's Sentence Transformers configuration. Hugging Face prepends the corresponding prompt text before encoding. If omitted, no prompt is requested. |
| `truncate` | No | Whether to request truncation when an input exceeds the model's supported length. If omitted, {{var.product_name}} does not set this option in the Hugging Face request; behavior follows the selected model. |
| `truncation_direction` | No | The direction from which Hugging Face truncates an input. Supported values are `left` and `right`. |
| `max_client_batch_size` | No | The maximum number of input texts sent to Hugging Face in one request. The default value is `128`. The value must be greater than `0`. |
