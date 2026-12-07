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
# Define embedding function specifically for embedding model provider
text_embedding_function = Function(
    name="cohere_func",                                 # Unique identifier for this embedding function
    function_type=FunctionType.TEXTEMBEDDING,           # Indicates a text embedding function
    input_field_names=["document"],                     # Scalar field(s) containing text data to embed
    output_field_names=["dense"],                       # Vector field(s) for storing embeddings
    params={                                            # Provider-specific embedding parameters (function-level)
        "provider": "cohere",                           # Must be set to "cohere"
        "model_name": "embed-english-v3.0",             # Specifies the embedding model to use
        "integration_id": "YOUR_INTEGRATION_ID",    # Integration ID generated in the Zilliz Cloud console for the selected model provider
        # "url": "https://api.cohere.com/v2/embed",     # Defaults to the official endpoint if omitted
        # "truncate": "NONE",                           # Specifies how the API will handle inputs longer than the maximum token length.
    }
)

# Add the configured embedding function to your existing collection schema
schema.add_function(text_embedding_function)
```

```java
Function function = Function.builder()
        .functionType(FunctionType.TEXTEMBEDDING)
        .name("cohere_func")
        .inputFieldNames(Collections.singletonList("document"))
        .outputFieldNames(Collections.singletonList("dense"))
        .param("provider", "cohere")
        .param("model_name", "embed-english-v3.0")
        .param("integration_id", "YOUR_INTEGRATION_ID")
        .build();
schema.addFunction(function);
```

```go
function := entity.NewFunction().
    WithName("cohere_func").
    WithType(entity.FunctionTypeTextEmbedding).
    WithInputFields("document").
    WithOutputFields("dense").
    WithParam("provider", "cohere").
    WithParam("model_name", "embed-english-v3.0")
// Zilliz Cloud only: function = function.WithParam("integration_id", "YOUR_INTEGRATION_ID")

schema.WithFunction(function)
```

```rust
let function = Function::new()
    .name("cohere_func")
    .function_type(FunctionType::TextEmbedding)
    .input_fields(["document"])
    .output_fields(["dense"])
    .params(HashMap::from([
        ("provider".into(), "cohere".into()),
        ("model_name".into(), "embed-english-v3.0".into()),
        ("integration_id".into(), "YOUR_INTEGRATION_ID".into()),
    ]));

schema.add_function(function);
```

```cpp
milvus::FunctionPtr function = std::make_shared<milvus::Function>("cohere_func", milvus::FunctionType::TEXTEMBEDDING);
function->AddInputFieldName("document");
function->AddOutputFieldName("dense");
function->AddParam("provider", "cohere");
function->AddParam("model_name", "embed-english-v3.0");
function->AddParam("integration_id", "YOUR_INTEGRATION_ID");
schema->AddFunction(function);
```

```javascript
const functions = [{
  name: 'cohere_func',
  type: FunctionType.TEXTEMBEDDING,
  input_field_names: ['document'],
  output_field_names: ['dense'],
  params: {
    provider: 'cohere',
    model_name: 'embed-english-v3.0',
    integration_id: 'YOUR_INTEGRATION_ID',
  },
}];
```

```csharp
// Define embedding function specifically for embedding model provider
var textEmbeddingFunction = new Function(
    "cohere_func",
    FunctionType.TextEmbedding,
    inputFieldNames: new[] { "document" },
    outputFieldNames: new[] { "dense" })
{
    Params = new Dictionary<string, string>
    {
        ["provider"] = "cohere",
        ["model_name"] = "embed-english-v3.0"
    }
};

// Add the configured embedding function to your existing collection schema
schema.Functions.Add(textEmbeddingFunction);
```

```bash
# Define the text embedding function
FUNCTION='{
  "name": "cohere_func",
  "type": "TextEmbedding",
  "inputFieldNames": ["document"],
  "outputFieldNames": ["dense"],
  "params": {
    "provider": "cohere",
    "model_name": "embed-english-v3.0"
    ,"integration_id": "YOUR_INTEGRATION_ID"
  }
}'
```
