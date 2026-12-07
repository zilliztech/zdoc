---
title: "パターンマッチング | BYOC"
slug: /pattern-match
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "スカラーフィルターで LIKE ワイルドカードパターンまたは RE2 正規表現を使用して文字列値を照合します。 | BYOC"
type: origin
displayed_sidebar: default
token: shared-pattern-match
sidebar_label: "パターンマッチング"
sidebar_position: 3
custom_edit_url: "https://github.com/milvus-io/milvus-docs/edit/v3.0.x/site/en/userGuide/search-query-get/boolean/pattern-matching.md"

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# パターンマッチング

Use `LIKE` for wildcard matching and `=~` or `!~` for [RE2](https://github.com/google/re2/wiki/syntax) regular expressions. These スカラー filters match string structures such as error codes, prefixes, email domains, or URL paths in `query`, `search`, and hybrid search.

<Admonition type="info" icon="📘" title="Notes">

These filters match string values. They do not change analyzer tokens or enable token-based `TEXT_MATCH` and `PHRASE_MATCH`. See [Regex Analyzer Filter](./regex-filter) and [Text Match](https://milvus.io/docs/keyword-match.md) for those mechanisms.

</Admonition>

パターンマッチング式は `filter` パラメーターに記述します。たとえば、次のクエリは `E1001` などのエラーコードを含むログメッセージに一致します：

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

残りの例では、`filter` に割り当てる式を示します。

<Admonition type="info" icon="📘" title="Notes">

左辺には、`message` などのコレクションフィールド、または `struct[0][subfield] =~ "E[0-9]{4}"` のように特定の要素インデックスにある StructArray サブフィールドを指定できます。詳細は、[StructArray Operators](./struct-array-filtering) を参照してください。

</Admonition>

## サポートされているフィールド型\{#supported-field-types}

パターンマッチングは文字列値で利用できます。

| 対象 | `LIKE` | 正規表現 `=~` / `!~` | 備考 |
| --- | --- | --- | --- |
| `VARCHAR` フィールド | はい | はい | 文字列フィールドに対するパターンマッチングの一般的な対象です。 |
| 文字列値を持つ `JSON` パス | はい | はい | 肯定的な一致には文字列値が必要です。インデックスの path/cast 設定については、[JSON インデックス](./json-indexing#understand-cast-types) を参照してください。 |
| `ARRAY<VARCHAR>` 要素 | はい | はい | `tags[0]` など、インデックスで特定の要素を指定して一致させます。パターンマッチングはすべての要素をスキャン**しません**。指定したインデックスの要素にのみ適用されます。 |
| 数値、Boolean、ベクトル、`TEXT`、その他の文字列以外の対象 | いいえ | いいえ | パターンには文字列値が必要です。 |

## LIKE または正規表現の選択\{#choose-like-or-regex}

文字列の完全等価には `==` を使用します。それ以外の場合は、次の表から演算子を選択してください：

| 要件 | 推奨される演算子 | 例 | 説明 |
| --- | --- | --- | --- |
| 文字列の完全等価 | `==` | `status == "active"` | 文字列 `active` との完全一致です。 |
| 単純な前方一致 | `LIKE` | `name LIKE "Prod%"` | `Prod` で始まる文字列に一致します。 |
| 単純な後方一致 | `LIKE` | `filename LIKE "%.json"` | `.json` で終わる文字列に一致します。 |
| 単純な部分一致 | `LIKE` | `description LIKE "%vector database%"` | 文字列内の任意の位置に `vector database` を含む値に一致します。 |
| 構造化されたコードまたは固定長パターンとの一致 | `=~` | `code =~ "E[0-9]{4}"` | `E1001` など、`E` の後に 4 桁の数字が続く文字列に大文字と小文字を区別して一致します。 |
| 大文字と小文字を区別しないパターンマッチング | `=~` と `(?i)` | `message =~ "(?i)error"` | `error`、`ERROR`、その他の大文字と小文字のバリエーションに一致します。 |
| 正規表現パターンに一致する値を除外 | `!~` | `message !~ "^DEBUG"` | `DEBUG` で始まる文字列を除外します。 |

## LIKE の使用\{#use-like}

`LIKE` 演算子は、文字列値に対する単純なワイルドカードマッチングに使用します。次のワイルドカードのみをサポートしています：

| ワイルドカード | 説明 |
| --- | --- |
| `%` | 0 個以上の文字に一致します。 |
| `_` | ちょうど 1 文字に一致します。 |

### 一般的な LIKE パターン\{#common-like-patterns}

`%` と `_` の位置を使用して、一致する文字列内で固定テキストが現れる位置を制御します。

| 要件 | パターン | フィルターの例 |
| --- | --- | --- |
| プレフィックスで始まる | `Prod%` | `filter = 'name LIKE "Prod%"'` |
| サフィックスで終わる | `%.json` | `filter = 'filename LIKE "%.json"'` |
| 部分文字列を含む | `%vector%` | `filter = 'description LIKE "%vector%"'` |
| 固定位置の 1 文字に一致する | `AB_%` | `filter = 'code LIKE "AB_%"'` |

### LIKE のマッチング動作\{#like-matching-behavior}

前方一致、後方一致、部分一致、固定位置の 1 文字一致には `LIKE` を使用します。`LIKE` は、`[0-9]` などの文字クラス、`error|failed` などの選択、`{4}` などの繰り返し回数、`^` や `$` などのアンカー、`(?i)` などの大文字と小文字を区別しないフラグをサポートしていません。これらのパターンには正規表現を使用してください。

### LIKE パターンでのワイルドカードのエスケープ\{#escaping-wildcards-in-a-like-pattern}

`%`、`_`、または `\` をリテラルとして一致させるには、バックスラッシュ（`\`）でその文字をエスケープします：

- `name LIKE r"\%"` はリテラル値 `%` に一致します。
- `name LIKE r"\_%"` はリテラル `_` で始まる値に一致します。
- `name LIKE r"\\%"` はリテラルのバックスラッシュで始まる値に一致します。

`r"..."` または `r'...'` と記述する raw 文字列リテラルでは、Zilliz Cloud のフィルター式内でバックスラッシュがそのまま保持されます。バックスラッシュを含む `LIKE` および正規表現パターンには、これらの使用をお勧めします。raw 文字列を使用しない場合、通常の文字列リテラルはパターンが評価される前にエスケープシーケンスを処理するため、より多くのバックスラッシュが必要になることがあります。

## 正規表現の使用 | PUBLIC\{#use-regex-or-public}

正規表現は、文字クラス、繰り返し、選択、アンカー、大文字と小文字を区別しないマッチングをサポートしています。`=~` または `!~` の右辺は文字列リテラルである必要があります：

| 演算子 | 意味 | 例 |
| --- | --- | --- |
| `=~` | 正規表現パターンを満たす値に一致します。 | `filter = 'message =~ "E[0-9]{4}"'` |
| `!~` | 正規表現パターンを満たす値を除外します。 | `filter = 'message !~ "^DEBUG"'` |

### raw 文字列リテラルの使用\{#using-raw-string-literals}

RE2 にバックスラッシュをそのまま渡し、通常のフィルター文字列での追加のエスケープを回避するには、raw 文字列リテラル（`r"..."` または `r'...'`）を使用します：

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

これは、`.json` で終わる文字列（`report.json` など）に一致します。

Zilliz Cloud のフィルター式で raw 文字列を使用しない場合、通常の文字列リテラルは正規表現パターンが評価される前にエスケープシーケンスを処理します。そのため、エスケープされたリテラル文字は、ホスト言語の文字列で追加のバックスラッシュが必要になる場合があります。

### 一般的な正規表現パターン\{#common-regex-patterns}

次の例では、Zilliz Cloud のフィルター式で一般的な RE2 構文を使用しています。完全な正規表現構文については、[RE2 構文](https://github.com/google/re2/wiki/syntax)リファレンスを参照してください。

| 要件 | パターン | フィルターの例 |
| --- | --- | --- |
| リテラルテキストを含む | `error` | `filter = 'message =~ "error"'` |
| プレフィックスで始まる | `^ERR` | `filter = 'code =~ "^ERR"'` |
| サフィックスで終わる | `\.json$` | `filter = 'filename =~ "\\.json$"'` |
| 数字のシーケンスに一致する | `[0-9]+` | `filter = 'message =~ "[0-9]+"'` |
| 固定桁数の数字に一致する | `[0-9]{4}` | `filter = 'code =~ "[0-9]{4}"'` |
| メールドメインに一致する | `@example\.com$` | `filter = 'email =~ "@example\\.com$"'` |
| 大文字と小文字を区別せずに一致する | `(?i)error` | `filter = 'message =~ "(?i)error"'` |
| 文字列全体に一致する | `^prod-[0-9]+$` | `filter = 'name =~ "^prod-[0-9]+$"'` |

複数の単語のいずれかに一致させるには、`|` による選択を使用します：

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

正規表現のメタ文字をリテラルとして一致させる場合は、正規表現パターン内でそれらをエスケープします。たとえば、リテラルのドット（正規表現では `\.`）に一致させるには、Python、Java、Go、または Node.js のソース文字列で `\\.` と記述します：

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

Zilliz Cloud は、無効な正規表現パターンや、[RE2](https://github.com/google/re2/wiki/syntax) でサポートされていない構文を拒否します。

</Admonition>

### マッチング動作\{#matching-behavior}

**部分文字列マッチング**

Zilliz Cloud の正規表現マッチングでは、部分文字列のセマンティクスが使用されます。パターンはフィールド値全体に一致する必要はありません。たとえば、次のフィルターは `E1001` と `failed with E1001 after retry` の両方に一致します：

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

フィールド値全体に一致させるには、`^` と `$` のアンカーを使用します：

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

**Nullable な VARCHAR フィールド**

正規表現フィルターは null 値に一致しません。これは `=~` と `!~` の両方に当てはまります。正規表現パターンを除外しつつ null 値を保持する場合は、`OR field IS NULL` を明示的に追加します：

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

**JSON パス**

JSON パスでは、パスが存在しない場合、null の場合、または文字列以外の値に解決される場合、正規表現フィルターの動作が異なります：

| フィルター | 欠落/null/non-string 値を含むか | 備考 |
| --- | --- | --- |
| `json_field["path"] =~ "pattern"` | いいえ | 正規表現パターンを満たす文字列値にのみ一致します。 |
| `json_field["path"] !~ "pattern"` | はい | パスが欠落している、null である、文字列以外である、または正規表現パターンに一致しない文字列であるエンティティを返します。 |

## インデックスによるパターンマッチングの高速化\{#accelerate-pattern-matching-with-indexes}

パターンマッチングはスカラーインデックスなしでも機能します。高速化のオプションとその適用条件については、[文字列パターンインデックスの選択](./scalar-index-overview#String-pattern-indexes) を参照してください。JSON パスインデックスについては、[JSON 固有の前提条件](./json-indexing#index-requirements) を確認してください。

<Admonition type="info" icon="📘" title="Notes">

クエリプランニングでは、ワイルドカードを含まない LIKE 式を等価比較に、または単純なアンカー付き正規表現を等価比較、前方一致、後方一致に簡略化できます。たとえば、`name =~ "^abc$"` は等価テストになり、等価検索のサポートに従います。元の式に記述された演算子だけでなく、この簡略化後の操作に対するインデックスのサポートを確認してください。

</Admonition>
