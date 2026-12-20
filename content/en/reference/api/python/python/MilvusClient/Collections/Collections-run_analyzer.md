---
title: "run_analyzer() | Python"
slug: /python/python/Collections-run_analyzer
sidebar_label: "run_analyzer()"
beta: false
added_since: v2.5.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"This operation processes the input data and generates tokenized output. | Python"
type: docx
token: X7tsd4oAxoqVEvxXRkNc1Exqnif
sidebar_position: 6
keywords: 
  - hybrid vector search
  - Video deduplication
  - Video similarity search
  - Vector retrieval
  - zilliz
  - zilliz cloud
  - cloud
  - run_analyzer()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# run_analyzer()

This operation processes the input data and generates tokenized output.

## Request Syntax\{#request-syntax}

```python
run_analyzer(
    texts: Union[str, List[str]],
    analyzer_params: Union[str, Dict, None] = None,
    with_hash: bool = False,
    with_detail: bool = False,
    collection_name: Optional[str] = None,
    field_name: Optional[str] = None,
    analyzer_names: Optional[Union[str, List[str]]] = None,
    timeout: Optional[float] = None,
)
```

**PARAMETERS:**

- **texts** (*Union[str, List[str]]*)

    The input text or a list of texts to be analyzed.

- **analyzer_params** (*Union[str, Dict, None]*)

    The parameters for the analyzer. If set to `None`, defaults to an empty dictionary.

- **with_hash** (*bool*)

    Optional flag indicating whether to include hash-based processing.

- **with_detail** (*bool*)

    Optional flag indicating whether to return detailed analysis output.

- **collection_name** (*str* | *None*)

    The name of the collection on which to run the analyzer.

- **field_name** (*str* | *None*)

    The name of the field whose analyzer settings are used to analyze the input text.

- **analyzer_names** (*str* | *list[str]* | *None*)

    The name or a list of names of the built-in analyzers to run.

- **timeout** (*float* | *None*)

    The timeout duration for this operation. Setting this to *None* indicates that this operation timeouts when any response or error occurs.

**RETURN TYPE:**

*List[str], List[List[str]]*

**RETURNS:**

A tuple containing:

- A list of strings representing the primary tokenized output.

- A list of lists of strings representing detailed token information (if detailed output is enabled).

**EXCEPTIONS:**

- **[MilvusException](./Exceptions-MilvusException)**

    This exception will be raised when any error occurs during this operation.

## Example\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

analyzer_params = {
    "type": "standard", # Uses the standard built-in analyzer
    "stop_words": ["a", "an", "for"] # Defines a list of common words (stop words) to exclude from tokenization
}

# Sample text to analyze
text = "An efficient system relies on a robust analyzer to correctly process text for various applications."

# Run analyzer
result = client.run_analyzer(
    text,
    analyzer_params
)

print(result)

# Expected output:
# ['efficient', 'system', 'relies', 'on', 'robust', 'analyzer', 'to', 'correctly', 'process', 'text', 'various', 'applications']
```
