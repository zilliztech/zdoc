---
title: "ICU | Cloud"
slug: /icu-tokenizer
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "icu トークナイザーは、ソフトウェアの国際化に向けた主要なツールを提供する Internationalization Components of Unicode（ICU）オープンソースプロジェクトを基盤として構築されています。ICU の単語分割アルゴリズムを使用することで、このトークナイザーは世界の大半の言語においてテキストを正確に単語へ分割できます。 | Cloud"
type: origin
displayed_sidebar: default
token: shared-icu-tokenizer
sidebar_label: "ICU"
sidebar_position: 5
custom_edit_url: "https://github.com/milvus-io/milvus-docs/edit/v3.0.x/site/en/userGuide/schema/analyzer/tokenizer/icu-tokenizer.md"

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# ICU

`icu` トークナイザーは、ソフトウェアの国際化に向けた主要なツールを提供する [Internationalization Components of Unicode](http://site.icu-project.org/)（ICU）オープンソースプロジェクトを基盤として構築されています。ICU の単語分割アルゴリズムを使用することで、このトークナイザーは世界の大半の言語においてテキストを正確に単語へ分割できます。

<Admonition type="info" icon="📘" title="Notes">

`icu` トークナイザーは、句読点とスペースを出力内の個別のトークンとして保持します。たとえば、`"Привет! Как дела?"` は `["Привет", "!", " ", "Как", " ", "дела", "?"]` になります。こうした単独の句読点トークンを削除するには、[`removepunct`](./remove-punct-filter) フィルターを使用してください。

</Admonition>

## 設定\{#configuration}

`icu` トークナイザーを使用するアナライザーを構成するには、`analyzer_params` で `tokenizer` を `icu` に設定します。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
analyzer_params = {
    "tokenizer": "icu",
}
```

</TabItem>

<TabItem value='java'>

```java
Map<String, Object> analyzerParams = new HashMap<>();
analyzerParams.put("tokenizer", "icu");
```

</TabItem>

<TabItem value='go'>

```go
analyzerParams := map[string]any{"tokenizer": "icu"}
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;
use serde_json::json;

let analyzer_params = json!({ "tokenizer": "icu" });
```

</TabItem>

<TabItem value='c++'>

```cpp
nlohmann::json analyzer_params = {
    {"tokenizer", "icu"}
};
```

</TabItem>

<TabItem value='javascript'>

```javascript
const analyzer_params = {
    tokenizer: "icu",
};
```

</TabItem>

<TabItem value='bash'>

```bash
# restful
analyzerParams='{
  "tokenizer": "icu"
}'
```

</TabItem>

</Tabs>

<NextChannel action="include">

`icu` トークナイザーは、Milvus v3.0.x と互換性があるクラスターで、`tokenizer` のオブジェクト形式を使用してオプションのパラメーターを受け付けます。これらのパラメーターを使用するには、`tokenizer` の値として、`type` を `icu` に設定したオブジェクトを指定し、以下に示すパラメーターを追加します。

<table>
   <tr>
     <th><p>パラメーター</p></th>
     <th><p>説明</p></th>
     <th><p>デフォルト値</p></th>
   </tr>
   <tr>
     <td><p><code>position_mode</code></p></td>
     <td><p>トークン位置の数え方です。フレーズマッチングと近接マッチングに影響します。指定可能な値は次のとおりです。</p><ul><li><p><code>"char"</code>：位置は Unicode 文字を数えます。各トークンは自身の文字数と同じ数の位置にまたがり、区切りトークンはテキスト内でカバーする位置を占有します。</p></li><li><p><code>"token"</code>：位置は出力されたトークンを数えます。句読点やスペースなどの区切りトークンを含め、各トークンはちょうど 1 つの位置を占有します。</p></li></ul><p>その他の値を指定すると、スキーマ検証に失敗します。</p></td>
     <td><p><code>"char"</code></p></td>
   </tr>
   <tr>
     <td><p><code>skip_none</code></p></td>
     <td><p>ブール値のフラグです。<code>true</code> の場合、文字、数字、絵文字のいずれでもないセグメント（空白や単独の句読点）は、フィルターの実行前に削除され、出力内のいずれの位置も占有しません。これは、<a href="./remove-punct-filter">removepunct</a> フィルターの代替です。</p></td>
     <td><p><code>false</code></p></td>
   </tr>
   <tr>
     <td><p><code>keep_types</code></p></td>
     <td><p>保持するトークンタイプの空でないリストです。その他のタイプのセグメントは削除されます。指定可能な値は <code>"letter"</code>、<code>"number"</code>、<code>"emoji"</code>、<code>"none"</code> です。<code>skip_none</code> と異なり、<code>keep_types</code> によって削除されたトークンは引き続き位置を占有するため、残ったトークンはフィルターを使用しない場合と同じ位置を維持します。空のリスト、または文字列のリストではない値を指定すると、スキーマ検証に失敗します。</p></td>
     <td><p>未設定（すべてのタイプを保持）</p></td>
   </tr>
</table>

`position_mode` を `"char"`（デフォルト）に設定した場合、トークン位置は入力内の文字オフセットです。`"Привет! Как дела?"` の場合、出力されるトークンは位置 `0`、`6`、`7`、`8`、`11`、`12`、`16` を占有します。これらの位置は、各トークンの開始文字オフセットです。`position_mode` を `"token"` に設定した場合、同じトークンは連続する位置 `0` から `6` を占有します。どちらのモードでも同じトークンが出力され、異なるのは位置だけです。

次の例は、パラメーターを組み合わせたものです。区切りを削除して文字のみを保持し、位置をトークン単位で数えます。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
analyzer_params = {
    "tokenizer": {
        "type": "icu",
        "position_mode": "token",
        "skip_none": True,
        "keep_types": ["letter"],
    }
}
```

</TabItem>

<TabItem value='java'>

```java
Map<String, Object> analyzerParams = new HashMap<>();
analyzerParams.put("tokenizer", new HashMap<String, Object>() {{
  put("type", "icu");
  put("position_mode", "token");
  put("skip_none", true);
  put("keep_types", Collections.singletonList("letter"));
}});
```

</TabItem>

<TabItem value='go'>

```go
analyzerParams := map[string]any{
  "tokenizer": map[string]any{
    "type":          "icu",
    "position_mode": "token",
    "skip_none":     true,
    "keep_types":    []any{"letter"},
  },
}
```

</TabItem>

<TabItem value='rust'>

```rust
let analyzer_params = serde_json::json!({
    "tokenizer": {
        "type": "icu",
        "position_mode": "token",
        "skip_none": true,
        "keep_types": ["letter"]
    }
});
```

</TabItem>

<TabItem value='c++'>

```cpp
nlohmann::json analyzer_params = {
    {"tokenizer", {
        {"type", "icu"},
        {"position_mode", "token"},
        {"skip_none", true},
        {"keep_types", {"letter"}}
    }}
};
```

</TabItem>

<TabItem value='javascript'>

```javascript
const analyzer_params = {
    tokenizer: {
        type: "icu",
        position_mode: "token",
        skip_none: true,
        keep_types: ["letter"],
    },
};
```

</TabItem>

<TabItem value='bash'>

```bash
# restful
analyzerParams='{
  "tokenizer": {
    "type": "icu",
    "position_mode": "token",
    "skip_none": true,
    "keep_types": ["letter"]
  }
}'
```

</TabItem>

</Tabs>

入力 `"hello, 123 world!"` の場合、この設定では `hello` が位置 `0`、`world` が位置 `2` に出力されます。`skip_none` は位置を占有せずにカンマとスペースを削除し、`123` は `keep_types` によって除外されますが、引き続き位置 `1` を占有します。

`icu` トークナイザーは、最初の文字が Unicode の `Emoji` または `Extended_Pictographic` プロパティを持つセグメントを、`emoji` トークンとして分類します。これには、国旗シーケンス、キーキャップ、および異体字セレクターとゼロ幅ジョイナーで結合された複数コードポイントのシーケンスが含まれます。曖昧な基本文字（数字の `0`-`9`、`#`、`*`、および文字 `©`、`®`、`™`、`〰`、`〽`）は、異体字セレクター（`U+FE0F`）またはキーキャップ（`U+20E3`）が後ろに続く場合にのみ、`emoji` としてカウントされます。それ以外の場合は、数字が `number` になるなど、通常の単語タイプに従って分類されます。文字や数字とは独立して `emoji` を保持または削除するには、`keep_types` を使用します。

</NextChannel>

`icu` トークナイザーは、1 つ以上のフィルターと組み合わせて使用できます。たとえば、次のコードは `icu` トークナイザーと [remove punct filter](./remove-punct-filter) を使用するアナライザーを定義しています。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
analyzer_params = {
    "tokenizer": "icu",
    "filter": ["removepunct"]
}
```

</TabItem>

<TabItem value='java'>

```java
Map<String, Object> analyzerParams = new HashMap<>();
analyzerParams.put("tokenizer", "icu");
analyzerParams.put("filter", Collections.singletonList("removepunct"));
```

</TabItem>

<TabItem value='go'>

```go
analyzerParams := map[string]any{"tokenizer": "icu", "filter": []string{"removepunct"}}
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;
use serde_json::json;

let analyzer_params = json!({
    "tokenizer": "icu",
    "filter": ["removepunct"]
});
```

</TabItem>

<TabItem value='c++'>

```cpp
nlohmann::json analyzer_params = {
    {"tokenizer", "icu"},
    {"filter", {"removepunct"}}
};
```

</TabItem>

<TabItem value='javascript'>

```javascript
const analyzer_params = {
    tokenizer: "icu",
    filter: ["removepunct"],
};
```

</TabItem>

<TabItem value='bash'>

```bash
# restful
analyzerParams='{
  "tokenizer": "icu",
  "filter": ["removepunct"]
}'
```

</TabItem>

</Tabs>

`analyzer_params` を定義した後、コレクションスキーマを定義するときに、これらを `VARCHAR` フィールドに適用できます。これにより、Zilliz Cloud は指定されたアナライザーを使用してそのフィールド内のテキストを処理し、効率的なトークン化とフィルタリングを実現できます。詳細については、[使用例](./analyzer-overview#example-use) を参照してください。

## 例\{#examples}

アナライザー設定をコレクションスキーマに適用する前に、`run_analyzer` メソッドを使用してその動作を確認してください。

### アナライザー設定\{#analyzer-configuration}

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
analyzer_params = {
    "tokenizer": "icu",
}
```

</TabItem>

<TabItem value='java'>

```java
Map<String, Object> analyzerParams = new HashMap<>();
analyzerParams.put("tokenizer", "icu");
```

</TabItem>

<TabItem value='go'>

```go
analyzerParams := map[string]any{"tokenizer": "icu"}
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;
use serde_json::json;

let analyzer_params = json!({ "tokenizer": "icu" });
```

</TabItem>

<TabItem value='c++'>

```cpp
nlohmann::json analyzer_params = {
    {"tokenizer", "icu"}
};
```

</TabItem>

<TabItem value='javascript'>

```javascript
const analyzer_params = {
    tokenizer: "icu",
};
```

</TabItem>

<TabItem value='bash'>

```bash
# restful
analyzerParams='{
  "tokenizer": "icu"
}'
```

</TabItem>

</Tabs>

### `run_analyzer` による検証\{#verification-using-runanalyzer}

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
from pymilvus import (
    MilvusClient,
)

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# Sample text to analyze
sample_text = "Привет! Как дела?"

# Run the icu analyzer with the defined configuration
result = client.run_analyzer(sample_text, analyzer_params)
print("ICU analyzer output:", result)
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.vector.request.RunAnalyzerReq;
import io.milvus.v2.service.vector.response.RunAnalyzerResp;

ConnectConfig config = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();
MilvusClientV2 client = new MilvusClientV2(config);

List<String> texts = new ArrayList<>();
texts.add("Привет! Как дела?");

RunAnalyzerResp resp = client.runAnalyzer(RunAnalyzerReq.builder()
        .texts(texts)
        .analyzerParams(analyzerParams)
        .build());
List<RunAnalyzerResp.AnalyzerResult> results = resp.getResults();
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
    APIKey:  "YOUR_CLUSTER_TOKEN",
})
if err != nil {
    fmt.Println(err.Error())
    // handle error
}

texts := []string{"Привет! Как дела?"}
option := milvusclient.NewRunAnalyzerOption(texts...).
    WithAnalyzerParams(analyzerParams)

result, err := client.RunAnalyzer(ctx, option)
if err != nil {
    fmt.Println(err.Error())
    // handle error
}
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;
use serde_json::json;

let config = ConnectConfig::new().uri("YOUR_CLUSTER_ENDPOINT").token("YOUR_CLUSTER_TOKEN");
let client = ClientV2::new(&config).await?;

let analyzer_params = json!({ "tokenizer": "icu" });
let result = client
    .run_analyzer(
        RunAnalyzerRequest::builder()
            .texts(vec!["Привет! Как дела?"])
            .analyzer_params(analyzer_params)
            .build()?,
    )
    .await?;

println!("ICU analyzer output: {:?}", result.results());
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

std::string text = "Привет! Как дела?";
auto request = milvus::RunAnalyzerRequest()
                       .AddText(text)
                       .WithAnalyzerParams(analyzer_params);

milvus::RunAnalyzerResponse response;
status = client->RunAnalyzer(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
import { MilvusClient } from "@zilliz/milvus2-sdk-node";

const client = new MilvusClient({
    address: "YOUR_CLUSTER_ENDPOINT",
    token: "YOUR_CLUSTER_TOKEN",
});

const sample_text = "Привет! Как дела?";

// Run the icu analyzer with the defined configuration
const result = await client.runAnalyzer({
    text: sample_text,
    analyzer_params,
});
console.log("ICU analyzer output:", result);
```

</TabItem>

<TabItem value='bash'>

```bash
# restful
curl --request POST \
     --url "YOUR_CLUSTER_ENDPOINT/v2/vectordb/common/run_analyzer" \
     --header "Authorization: Bearer YOUR_CLUSTER_TOKEN" \
     --header "Content-Type: application/json" \
     -d '{
        "text": ["Привет! Как дела?"],
        "analyzerParams": "{\"tokenizer\": \"icu\"}"
     }'
```

</TabItem>

</Tabs>

### 期待される出力\{#expected-output}

```plaintext
['Привет', '!', ' ', 'Как', ' ', 'дела', '?']
```
