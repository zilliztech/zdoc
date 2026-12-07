---
title: "Pattern Matching | Cloud"
slug: /pattern-match
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Match string values with LIKE wildcard patterns or RE2 regular expressions in scalar filters. | Cloud"
type: origin
displayed_sidebar: default
token: shared-pattern-match
sidebar_label: "Pattern Matching"
sidebar_position: 3
custom_edit_url: "https://github.com/milvus-io/milvus-docs/edit/v3.0.x/site/en/userGuide/search-query-get/boolean/pattern-matching.md"

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Pattern Matching

Use `LIKE` for wildcard matching and `=~` or `!~` for [RE2](https://github.com/google/re2/wiki/syntax) regular expressions. These scalar filters match string structures such as error codes, prefixes, email domains, or URL paths in `query`, `search`, and hybrid search.

<Admonition type="info" icon="📘" title="Notes">

These filters match string values. They do not change analyzer tokens or enable token-based `TEXT_MATCH` and `PHRASE_MATCH`. See [Regex Analyzer Filter](./regex-filter) and [Text Match](https://milvus.io/docs/keyword-match.md) for those mechanisms.

</Admonition>

Pattern matching expressions are written in the `filter` parameter. For example, the following query matches log messages that contain an error code such as `E1001`:

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"},{"label":"Zilliz CLI","value":"shell"}]}>
<TabItem value='python'>

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT")

res = client.query(
    collection_name="log_events",
    # highlight-next-line
    filter='message =~ "E[0-9]{4}"',
    output_fields=["message", "severity"],
)
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.vector.request.QueryReq;
import io.milvus.v2.service.vector.response.QueryResp;
import java.util.Arrays;

MilvusClientV2 client = new MilvusClientV2(ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .build());

QueryResp res = client.query(QueryReq.builder()
        .collectionName("log_events")
        // highlight-next-line
        .filter("message =~ \"E[0-9]{4}\"")
        .outputFields(Arrays.asList("message", "severity"))
        .build());
```

</TabItem>

<TabItem value='go'>

```go
import (
    "context"
    "fmt"

    "github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx := context.Background()
client, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
    Address: "YOUR_CLUSTER_ENDPOINT",
})
if err != nil {
    // handle error
}
defer client.Close(ctx)

res, err := client.Query(ctx, milvusclient.NewQueryOption("log_events").
    // highlight-next-line
    WithFilter(`message =~ "E[0-9]{4}"`).
    WithOutputFields("message", "severity"))
if err != nil {
    // handle error
}
fmt.Println(res)
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;

let config = ConnectConfig::new().uri("YOUR_CLUSTER_ENDPOINT");
let client = ClientV2::new(&config).await?;

let res = client.query(
    QueryRequest::builder()
        .collection_name("log_events")
        // highlight-next-line
        .filter(r#"message =~ "E[0-9]{4}""#)
        .output_fields(["message", "severity"])
        .build()?,
).await?;

for row in res.results().rows()? {
    println!("{:?}", row.to_entity_row()?);
}
```

</TabItem>

<TabItem value='c++'>

```cpp
#include "milvus/MilvusClientV2.h"
#include <iostream>

auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto request = milvus::QueryRequest()
                   .WithCollectionName("log_events")
                   .WithFilter(R"(message =~ "E[0-9]{4}")")
                   .AddOutputField("message")
                   .AddOutputField("severity");

milvus::QueryResponse response;
status = client->Query(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
const { MilvusClient } = require('@zilliz/milvus2-sdk-node');

async function main() {
  const client = new MilvusClient({ address: 'YOUR_CLUSTER_ENDPOINT' });

  const res = await client.query({
    collection_name: 'log_events',
    // highlight-next-line
    filter: 'message =~ "E[0-9]{4}"',
    output_fields: ['message', 'severity'],
  });
  console.log(res);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2;
using Milvus.Client.V2.Requests.Dql;
using Milvus.Client.V2.Responses.Dql;
using Milvus.Client.V2.Types;

var config = new ConnectConfig
{
    Uri = "YOUR_CLUSTER_ENDPOINT"
};
using var client = new MilvusClientV2(config);
await client.ConnectAsync();

QueryResp res = await client.QueryAsync(new QueryReq
{
    CollectionName = "log_events",
    Expression = "message =~ \"E[0-9]{4}\"",
    Parameters = new QueryParameters
    {
        OutputFields = { "message", "severity" }
    }
});
```

</TabItem>

<TabItem value='bash'>

```bash
export CLUSTER_ENDPOINT="YOUR_CLUSTER_ENDPOINT"
export TOKEN="YOUR_CLUSTER_TOKEN"

curl --request POST \
  --url "${CLUSTER_ENDPOINT}/v2/vectordb/entities/query" \
  --header "Authorization: Bearer ${TOKEN}" \
  --header "Content-Type: application/json" \
  --data '{
    "collectionName": "log_events",
    "filter": "message =~ \"E[0-9]{4}\"",
    "outputFields": ["message", "severity"]
  }'
```

</TabItem>

<TabItem value='shell'>

```shell
zilliz vector query --collection log_events --filter 'message =~ "E[0-9]{4}"' --output-fields 'message,severity'
```

</TabItem>

</Tabs>

The remaining examples show the expression assigned to `filter`.

<Admonition type="info" icon="📘" title="Notes">

The left operand can be a collection field, such as `message`, or a StructArray subfield at a specific element index, such as `struct[0][subfield] =~ "E[0-9]{4}"`. See [StructArray Operators](./struct-array-filtering).

</Admonition>

## Supported field types\{#supported-field-types}

Pattern matching is available for string values.

| Target | `LIKE` | Regex `=~` / `!~` | Notes |
| --- | --- | --- | --- |
| `VARCHAR` field | Yes | Yes | Typical target for pattern matching on string fields. |
| `JSON` path with a string value | Yes | Yes | Positive matches require string values. For index path/cast settings, see [JSON Indexing](./json-indexing#understand-cast-types). |
| `ARRAY<VARCHAR>` element | Yes | Yes | Match a specific element by index, such as `tags[0]`. Pattern matching does **not** scan all elements; it only applies to the element at the specified index. |
| Numeric, Boolean, vector, `TEXT`, or other non-string targets | No | No | Patterns require string values. |

## Choose LIKE or regex\{#choose-like-or-regex}

Use `==` for exact string equality; otherwise, choose an operator from the following table:

| Requirement | Recommended operator | Example | Description |
| --- | --- | --- | --- |
| Exact string equality | `==` | `status == "active"` | Exact match of the string `active`. |
| Simple prefix match | `LIKE` | `name LIKE "Prod%"` | Matches strings that start with `Prod`. |
| Simple suffix match | `LIKE` | `filename LIKE "%.json"` | Matches strings that end with `.json`. |
| Simple contains match | `LIKE` | `description LIKE "%vector database%"` | Matches values that contain `vector database` anywhere in the string. |
| Match a structured code or fixed-length pattern | `=~` | `code =~ "E[0-9]{4}"` | Matches strings that case-sensitively contain `E` followed by four digits, such as `E1001`. |
| Case-insensitive pattern matching | `=~` with `(?i)` | `message =~ "(?i)error"` | Matches `error`, `ERROR`, or other case variants. |
| Exclude values that match a regex pattern | `!~` | `message !~ "^DEBUG"` | Excludes strings that start with `DEBUG`. |

## Use LIKE\{#use-like}

The `LIKE` operator is for simple wildcard matching on string values. It supports only the following wildcards:

| Wildcard | Description |
| --- | --- |
| `%` | Matches zero or more characters. |
| `_` | Matches exactly one character. |

### Common LIKE patterns\{#common-like-patterns}

Use the position of `%` and `_` to control where the fixed text appears in the matched string.

| Requirement | Pattern | Filter example |
| --- | --- | --- |
| Starts with a prefix | `Prod%` | `filter = 'name LIKE "Prod%"'` |
| Ends with a suffix | `%.json` | `filter = 'filename LIKE "%.json"'` |
| Contains a substring | `%vector%` | `filter = 'description LIKE "%vector%"'` |
| Matches one character at a fixed position | `AB_%` | `filter = 'code LIKE "AB_%"'` |

### LIKE matching behavior\{#like-matching-behavior}

Use `LIKE` for prefix, suffix, contains, and fixed-position single-character matches. `LIKE` does not support character classes such as `[0-9]`, alternation such as `error|failed`, repeat counts such as `{4}`, anchors such as `^` or `$`, or case-insensitive flags such as `(?i)`. Use regex for those patterns.

### Escaping wildcards in a LIKE pattern\{#escaping-wildcards-in-a-like-pattern}

To match `%`, `_`, or `\` literally, escape the character with a backslash (`\`):

- `name LIKE r"\%"` matches the literal value `%`.
- `name LIKE r"\_%"` matches values that start with a literal `_`.
- `name LIKE r"\\%"` matches values that start with a literal backslash.

Raw string literals, written as `r"..."` or `r'...'`, keep backslashes verbatim in Zilliz Cloud filter expressions. They are recommended for `LIKE` and regex patterns that contain backslashes. Without a raw string, ordinary string literals still process escape sequences before the pattern is evaluated, so more backslashes may be required.

## Use regex | PUBLIC\{#use-regex-or-public}

Regex supports character classes, repetition, alternation, anchors, and case-insensitive matching. The right operand of `=~` or `!~` must be a string literal:

| Operator | Meaning | Example |
| --- | --- | --- |
| `=~` | Matches values that satisfy the regex pattern. | `filter = 'message =~ "E[0-9]{4}"'` |
| `!~` | Excludes values that satisfy the regex pattern. | `filter = 'message !~ "^DEBUG"'` |

### Using raw string literals\{#using-raw-string-literals}

Use raw string literals (`r"..."` or `r'...'`) to pass backslashes verbatim to RE2, avoiding the extra escaping in ordinary filter strings:

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"},{"label":"Zilliz CLI","value":"shell"}]}>
<TabItem value='python'>

```python
filter = r'filename =~ r"\.json$"'
```

</TabItem>

<TabItem value='java'>

```java
String filter = "filename =~ r\"\\.json$\"";
```

</TabItem>

<TabItem value='go'>

```go
filter := `filename =~ r"\.json$"`
```

</TabItem>

<TabItem value='rust'>

```rust
let filter = r#"filename =~ r"\.json$""#;
```

</TabItem>

<TabItem value='c++'>

```cpp
std::string filter = R"(filename =~ r"\.json$")";
```

</TabItem>

<TabItem value='javascript'>

```javascript
const filter = 'filename =~ r"\\.json$"';
```

</TabItem>

<TabItem value='csharp'>

```csharp
string filter = "filename =~ r\"\\.json$\"";
```

</TabItem>

<TabItem value='bash'>

```bash
filter='filename =~ r"\.json$"'
```

</TabItem>

<TabItem value='shell'>

```shell
zilliz vector query --collection my_collection --filter 'filename =~ r"\.json$"' --output-fields 'filename'
```

</TabItem>

</Tabs>

This matches strings that end with `.json`, such as `report.json`.

Without a raw string in the Zilliz Cloud filter expression, ordinary string literals process escape sequences before the regex pattern is evaluated. Escaped literal characters may therefore require additional backslashes in the host-language string.

### Common regex patterns\{#common-regex-patterns}

The following examples use common RE2 syntax in Zilliz Cloud filter expressions. For complete regex syntax, refer to the [RE2 syntax](https://github.com/google/re2/wiki/syntax) reference.

| Requirement | Pattern | Filter example |
| --- | --- | --- |
| Contains literal text | `error` | `filter = 'message =~ "error"'` |
| Starts with a prefix | `^ERR` | `filter = 'code =~ "^ERR"'` |
| Ends with a suffix | `\.json$` | `filter = 'filename =~ "\\.json$"'` |
| Matches a digit sequence | `[0-9]+` | `filter = 'message =~ "[0-9]+"'` |
| Matches a fixed number of digits | `[0-9]{4}` | `filter = 'code =~ "[0-9]{4}"'` |
| Matches an email domain | `@example\.com$` | `filter = 'email =~ "@example\\.com$"'` |
| Matches case-insensitively | `(?i)error` | `filter = 'message =~ "(?i)error"'` |
| Matches the full string | `^prod-[0-9]+$` | `filter = 'name =~ "^prod-[0-9]+$"'` |

To match one of several words, use alternation with `|`:

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"},{"label":"Zilliz CLI","value":"shell"}]}>
<TabItem value='python'>

```python
filter = 'message =~ "error|failed|timeout"'
```

</TabItem>

<TabItem value='java'>

```java
String filter = "message =~ \"error|failed|timeout\"";
```

</TabItem>

<TabItem value='go'>

```go
filter := `message =~ "error|failed|timeout"`
```

</TabItem>

<TabItem value='rust'>

```rust
let filter = r#"message =~ "error|failed|timeout""#;
```

</TabItem>

<TabItem value='c++'>

```cpp
std::string filter = R"(message =~ "error|failed|timeout")";
```

</TabItem>

<TabItem value='javascript'>

```javascript
const filter = 'message =~ "error|failed|timeout"';
```

</TabItem>

<TabItem value='csharp'>

```csharp
string filter = "message =~ \"error|failed|timeout\"";
```

</TabItem>

<TabItem value='bash'>

```bash
filter='message =~ "error|failed|timeout"'
```

</TabItem>

<TabItem value='shell'>

```shell
zilliz vector query --collection my_collection --filter 'message =~ "error|failed|timeout"' --output-fields 'message'
```

</TabItem>

</Tabs>

When matching regex metacharacters literally, escape them in the regex pattern. For example, to match a literal dot (`\.` in regex), write `\\.` in a Python, Java, Go, or Node.js source string:

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"},{"label":"Zilliz CLI","value":"shell"}]}>
<TabItem value='python'>

```python
filter = 'email =~ "@gmail\\.com$"'
```

</TabItem>

<TabItem value='java'>

```java
String filter = "email =~ \"@gmail\\.com$\"";
```

</TabItem>

<TabItem value='go'>

```go
filter := `email =~ "@gmail\\.com$"`
```

</TabItem>

<TabItem value='rust'>

```rust
let filter = r#"email =~ "@gmail\.com$""#;
```

</TabItem>

<TabItem value='c++'>

```cpp
std::string filter = R"(email =~ "@gmail\\.com$")";
```

</TabItem>

<TabItem value='javascript'>

```javascript
const filter = 'email =~ "@gmail\\.com$"';
```

</TabItem>

<TabItem value='csharp'>

```csharp
string filter = "email =~ \"@gmail\\.com$\"";
```

</TabItem>

<TabItem value='bash'>

```bash
filter='email =~ "@gmail\\.com$"'
```

</TabItem>

<TabItem value='shell'>

```shell
zilliz vector query --collection my_collection --filter 'email =~ "@gmail\\.com$"' --output-fields 'email'
```

</TabItem>

</Tabs>

<Admonition type="info" icon="📘" title="Notes">

Zilliz Cloud rejects invalid regex patterns and syntax that [RE2](https://github.com/google/re2/wiki/syntax) does not support.

</Admonition>

### Matching behavior\{#matching-behavior}

**Substring matching**

Zilliz Cloud regex matching uses substring semantics. The pattern does not need to match the entire field value. For example, the following filter matches both `E1001` and `failed with E1001 after retry`:

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"},{"label":"Zilliz CLI","value":"shell"}]}>
<TabItem value='python'>

```python
filter = 'message =~ "E[0-9]{4}"'
```

</TabItem>

<TabItem value='java'>

```java
String filter = "message =~ \"E[0-9]{4}\"";
```

</TabItem>

<TabItem value='go'>

```go
filter := `message =~ "E[0-9]{4}"`
```

</TabItem>

<TabItem value='rust'>

```rust
let filter = r#"message =~ "E[0-9]{4}""#;
```

</TabItem>

<TabItem value='c++'>

```cpp
std::string filter = R"(message =~ "E[0-9]{4}")";
```

</TabItem>

<TabItem value='javascript'>

```javascript
const filter = 'message =~ "E[0-9]{4}"';
```

</TabItem>

<TabItem value='csharp'>

```csharp
string filter = "message =~ \"E[0-9]{4}\"";
```

</TabItem>

<TabItem value='bash'>

```bash
filter='message =~ "E[0-9]{4}"'
```

</TabItem>

<TabItem value='shell'>

```shell
zilliz vector query --collection log_events --filter 'message =~ "E[0-9]{4}"' --output-fields 'message,severity'
```

</TabItem>

</Tabs>

To match the entire field value, use the `^` and `$` anchors:

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"},{"label":"Zilliz CLI","value":"shell"}]}>
<TabItem value='python'>

```python
# Match only values that are exactly E followed by four digits
filter = 'code =~ "^E[0-9]{4}$"'
```

</TabItem>

<TabItem value='java'>

```java
// Match only values that are exactly E followed by four digits
String filter = "code =~ \"^E[0-9]{4}$\"";
```

</TabItem>

<TabItem value='go'>

```go
// Match only values that are exactly E followed by four digits
filter := `code =~ "^E[0-9]{4}$"`
```

</TabItem>

<TabItem value='rust'>

```rust
// Match only values that are exactly E followed by four digits
let filter = r#"code =~ "^E[0-9]{4}$""#;
```

</TabItem>

<TabItem value='c++'>

```cpp
std::string filter = R"(code =~ "^E[0-9]{4}$")";
```

</TabItem>

<TabItem value='javascript'>

```javascript
// Match only values that are exactly E followed by four digits
const filter = 'code =~ "^E[0-9]{4}$"';
```

</TabItem>

<TabItem value='csharp'>

```csharp
// Match only values that are exactly E followed by four digits
string filter = "code =~ \"^E[0-9]{4}$\"";
```

</TabItem>

<TabItem value='bash'>

```bash
# Match only values that are exactly E followed by four digits
filter='code =~ "^E[0-9]{4}$"'
```

</TabItem>

<TabItem value='shell'>

```shell
zilliz vector query --collection my_collection --filter 'code =~ "^E[0-9]{4}$"' --output-fields 'code'
```

</TabItem>

</Tabs>

**Nullable VARCHAR fields**

Regex filters do not match null values. This applies to both `=~` and `!~`. If you want to exclude a regex pattern but keep null values, explicitly add `OR field IS NULL`:

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"},{"label":"Zilliz CLI","value":"shell"}]}>
<TabItem value='python'>

```python
filter = 'message !~ "^DEBUG" OR message IS NULL'
```

</TabItem>

<TabItem value='java'>

```java
String filter = "message !~ \"^DEBUG\" OR message IS NULL";
```

</TabItem>

<TabItem value='go'>

```go
filter := `message !~ "^DEBUG" OR message IS NULL`
```

</TabItem>

<TabItem value='rust'>

```rust
let filter = r#"message !~ "^DEBUG" OR message IS NULL"#;
```

</TabItem>

<TabItem value='c++'>

```cpp
std::string filter = R"(message !~ "^DEBUG" OR message IS NULL)";
```

</TabItem>

<TabItem value='javascript'>

```javascript
const filter = 'message !~ "^DEBUG" OR message IS NULL';
```

</TabItem>

<TabItem value='csharp'>

```csharp
string filter = "message !~ \"^DEBUG\" OR message IS NULL";
```

</TabItem>

<TabItem value='bash'>

```bash
filter='message !~ "^DEBUG" OR message IS NULL'
```

</TabItem>

<TabItem value='shell'>

```shell
zilliz vector query --collection log_events --filter 'message !~ "^DEBUG" OR message IS NULL' --output-fields 'message,severity'
```

</TabItem>

</Tabs>

**JSON paths**

For JSON paths, regex filters behave differently when the path is missing, null, or resolves to a non-string value:

| Filter | Includes missing/null/non-string values? | Notes |
| --- | --- | --- |
| `json_field["path"] =~ "pattern"` | No | Matches only string values that satisfy the regex pattern. |
| `json_field["path"] !~ "pattern"` | Yes | Returns entities where the path is missing, null, non-string, or a string that does not match the regex pattern. |

## Accelerate pattern matching with indexes\{#accelerate-pattern-matching-with-indexes}

Pattern matching works without a scalar index. For acceleration options and their eligibility conditions, see [String-pattern index selection](./scalar-index-overview#String-pattern-indexes). For JSON path indexes, check the [JSON-specific prerequisites](./json-indexing#index-requirements).

<Admonition type="info" icon="📘" title="Notes">

Query planning can simplify a LIKE expression without wildcards to equality, or a simple anchored regex to equality, prefix, or suffix matching. For example, `name =~ "^abc$"` becomes an equality test and follows equality lookup support. Check index support for the operation after this simplification, not only for the operator written in the original expression.

</Admonition>
