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
# Define embedding function (example: OpenAI provider)
text_embedding_function = Function(
    name="openai_embedding",                  # Unique identifier for this embedding function
    function_type=FunctionType.TEXTEMBEDDING, # Type of embedding function
    input_field_names=["document"],           # Scalar field to embed
    output_field_names=["dense"],             # Vector field to store embeddings
    params={                                  # Provider-specific configuration (highest priority)
        "provider": "openai",                 # Embedding model provider
        "model_name": "text-embedding-3-small",     # Embedding model
        "integration_id": "YOUR_INTEGRATION_ID",    # Integration ID generated in the Zilliz Cloud console for the selected model provider
        # "dim": "1536",       # Optional: shorten the vector dimension
        # "user": "user123"    # Optional: identifier for API tracking
    }
)

# Add the embedding function to your schema
schema.add_function(text_embedding_function)
```

```java
Function function = Function.builder()
        .functionType(FunctionType.TEXTEMBEDDING)
        .name("openai_embedding")
        .inputFieldNames(Collections.singletonList("document"))
        .outputFieldNames(Collections.singletonList("dense"))
        .param("provider", "openai")
        .param("model_name", "text-embedding-3-small")
        .param("integration_id", "YOUR_INTEGRATION_ID")
        .build();
schema.addFunction(function);
```

```go
function := entity.NewFunction().
    WithName("openai_embedding").
    WithType(entity.FunctionTypeTextEmbedding).
    WithInputFields("document").
    WithOutputFields("dense").
    WithParam("provider", "openai").
    WithParam("model_name", "text-embedding-3-small")
function = function.WithParam("integration_id", "YOUR_INTEGRATION_ID")

schema.WithFunction(function)
```

```rust
let function = Function::new()
    .name("openai_embedding")
    .function_type(FunctionType::TextEmbedding)
    .input_fields(["document"])
    .output_fields(["dense"])
    .params(HashMap::from([
        ("provider".into(), "openai".into()),
        ("model_name".into(), "text-embedding-3-small".into()),
        ("integration_id".into(), "YOUR_INTEGRATION_ID".into()),
    ]));

let schema = schema.add_function(function);
```

```cpp
milvus::FunctionPtr function = std::make_shared<milvus::Function>("openai_embedding", milvus::FunctionType::TEXTEMBEDDING);
function->AddInputFieldName("document");
function->AddOutputFieldName("dense");
function->AddParam("provider", "openai");
function->AddParam("model_name", "text-embedding-3-small");
function->AddParam("integration_id", "YOUR_INTEGRATION_ID");
schema->AddFunction(function);
```

```javascript
const openaiFunc = {
  name: 'openai_embedding',
  type: 'TextEmbedding',
  input_field_names: ['document'],
  output_field_names: ['dense'],
  params: {
    provider: 'openai',
    model_name: 'text-embedding-3-small',
    integration_id: 'YOUR_INTEGRATION_ID',
  },
};
```

```csharp
// Define embedding function (example: OpenAI provider)
var textEmbeddingFunction = new Function(
    "openai_embedding",
    FunctionType.TextEmbedding,
    inputFieldNames: new[] { "document" },
    outputFieldNames: new[] { "dense" })
{
    Params = new Dictionary<string, string>
    {
        ["provider"] = "openai",
        ["model_name"] = "text-embedding-3-small"
    }
};

// Add the configured embedding function to your existing collection schema
schema.Functions.Add(textEmbeddingFunction);
```

```bash
# Define the text embedding function
FUNCTION='{
  "name": "openai_embedding",
  "type": "TextEmbedding",
  "inputFieldNames": ["document"],
  "outputFieldNames": ["dense"],
  "params": {
    "provider": "openai",
    "model_name": "text-embedding-3-small"
    ,"integration_id": "YOUR_INTEGRATION_ID"
  }
}'
```
