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
    name="voya",                                  # Unique identifier for this embedding function
    function_type=FunctionType.TEXTEMBEDDING,     # Indicates a text embedding function
    input_field_names=["document"],               # Scalar field(s) containing text data to embed
    output_field_names=["dense"],                 # Vector field(s) for storing embeddings
    params={                                      # Provider-specific embedding parameters (function-level)
        "provider": "voyageai",                   # Must be set to "voyageai"
        "model_name": "voyage-3-large",                 # Specifies the embedding model to use
        # Zilliz Cloud only: "integration_id": "YOUR_INTEGRATION_ID"
        # "url": "https://api.voyageai.com/v1/embeddings",     # Defaults to the official endpoint if omitted
        # "dim": "1024",                           # Output dimension of the vector embeddings after truncation
        # "truncation": "true",                    # Whether to truncate the input texts to fit within the context length. Defaults to true.
    }
)

# Add the configured embedding function to your existing collection schema
schema.add_function(text_embedding_function)
```

```java
Function function = Function.builder()
        .functionType(FunctionType.TEXTEMBEDDING)
        .name("voya")
        .inputFieldNames(Collections.singletonList("document"))
        .outputFieldNames(Collections.singletonList("dense"))
        .param("provider", "voyageai")
        .param("model_name", "voyage-3-large")
        // Zilliz Cloud only: .param("integration_id", "YOUR_INTEGRATION_ID")
        .build();
schema.addFunction(function);
```

```go
// go

function := entity.NewFunction().
    WithName("voya").
    WithType(entity.FunctionTypeTextEmbedding).
    WithInputFields("document").
    WithOutputFields("dense").
    WithParam("provider", "voyageai").
    WithParam("model_name", "voyage-3-large")
// Zilliz Cloud only: function.WithParam("integration_id", "YOUR_INTEGRATION_ID")

schema.WithFunction(function)
```

```rust
let function = Function::new()
    .name("voya")
    .function_type(FunctionType::TextEmbedding)
    .input_fields(["document"])
    .output_fields(["dense"])
    .param("provider", "voyageai")
    .param("model_name", "voyage-3-large");
// Zilliz Cloud only: function.param("integration_id", "YOUR_INTEGRATION_ID")

let schema = schema.add_function(function);
```

```cpp
milvus::FunctionPtr function = std::make_shared<milvus::Function>("voya", milvus::FunctionType::TEXTEMBEDDING);
function->AddInputFieldName("document");
function->AddOutputFieldName("dense");
function->AddParam("provider", "voyageai");
function->AddParam("model_name", "voyage-3-large");
// Zilliz Cloud only: function->AddParam("integration_id", "YOUR_INTEGRATION_ID")

schema->AddFunction(function);
```

```javascript
// nodejs

const functions = [{
  name: 'voya',
  type: FunctionType.TEXTEMBEDDING,
  input_field_names: ['document'],
  output_field_names: ['dense'],
  params: {
    'provider': 'voyageai',
    'model_name': 'voyage-3-large'
    // Zilliz Cloud only: 'integration_id': 'YOUR_INTEGRATION_ID'
  }
}];
```

```csharp
// Define embedding function specifically for embedding model provider
var textEmbeddingFunction = new Function(
    "voya",
    FunctionType.TextEmbedding,
    inputFieldNames: new[] { "document" },
    outputFieldNames: new[] { "dense" })
{
    Params = new Dictionary<string, string>
    {
        ["provider"] = "voyageai",
        ["model_name"] = "voyage-3-large"
    }
};

// Add the configured embedding function to your existing collection schema
schema.Functions.Add(textEmbeddingFunction);
```

```bash
# restful
export functionSchema='{
  "name": "voya",
  "type": "TEXTEMBEDDING",
  "inputFieldNames": [
    "document"
  ],
  "outputFieldNames": [
    "dense"
  ],
  "params": {
    "provider": "voyageai",
    "model_name": "voyage-3-large"
  }
}'
```
