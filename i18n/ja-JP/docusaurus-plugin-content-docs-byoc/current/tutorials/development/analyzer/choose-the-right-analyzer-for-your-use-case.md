---
title: "ユースケースに適したアナライザーを選択する | BYOC"
slug: /choose-the-right-analyzer-for-your-use-case
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "注意 | BYOC"
type: origin
displayed_sidebar: default
token: shared-choose-the-right-analyzer-for-your-use-case
sidebar_label: "ベストプラクティス"
sidebar_position: 6
custom_edit_url: "https://github.com/milvus-io/milvus-docs/edit/v3.0.x/site/en/userGuide/schema/analyzer/choose-the-right-analyzer-for-your-use-case.md"

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# ユースケースに適したアナライザーを選択する

<Admonition type="info" icon="📘" title="Notes">

このガイドでは、アナライザーの選択に関する実践的な意思決定に焦点を当てます。アナライザーのコンポーネントとアナライザーパラメーターの追加方法の技術的な詳細については、[アナライザーの概要](./analyzer-overview) を参照してください。

</Admonition>

## 2 分でアナライザーを理解する\{#understand-analyzers-in-2-minutes}

Zilliz Cloud では、アナライザーがこのフィールドに格納されたテキストを処理し、[全文検索](./full-text-search)（BM25）、[フレーズマッチ](./phrase-match)、[テキストマッチ](./text-match) などの機能で検索できるようにします。アナライザーは、生のコンテンツを検索可能なトークンに変換するテキストプロセッサーと考えることができます。

アナライザーは、シンプルな 2 段階のパイプラインで動作します：

![アナライザーのワークフロー](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/41710d020c90f9613273ac7934b40f938c00487224401e45d8efa6ff54596896.png)

1. **トークン化（必須）：** この最初の段階では、**トークナイザー** を適用して、連続するテキスト文字列をトークンと呼ばれる個別の意味のある単位に分割します。トークン化の方法は、言語とコンテンツの種類によって大きく異なります。

1. **トークンフィルタリング（任意）：** トークン化の後、**フィルター** を適用してトークンを変更、削除、または絞り込みます。これらの操作には、すべてのトークンを小文字に変換する、一般的な無意味な単語（ストップワードなど）を削除する、単語を語根形に還元する（ステミング）などがあります。

**例**：

```plaintext
Input: "Hello World!"
       1. Tokenization → ["Hello", "World", "!"]
       2. Lowercase & Punctuation Filtering → ["hello", "world"]
```

## アナライザーの選択が重要な理由\{#why-the-choice-of-analyzer-matters}

誤ったアナライザーを選択すると、関連するドキュメントが検索できなくなったり、無関係な結果が返されたりすることがあります。

次の表では、アナライザーの不適切な選択によって発生する一般的な問題をまとめ、検索問題の診断に役立つ実用的なソリューションを示します。

<table>
   <tr>
     <th><p>問題</p></th>
     <th><p>症状</p></th>
     <th><p>例（入力と出力）</p></th>
     <th><p>原因（不適切なアナライザー）</p></th>
     <th><p>解決策（適切なアナライザー）</p></th>
   </tr>
   <tr>
     <td><p>過剰なトークン化</p></td>
     <td><p>技術用語、識別子、URL に対するテキストクエリで、関連するドキュメントが見つかりません。</p></td>
     <td><ul><li><p><code>"user_id"</code> → <code>['user', 'id']</code></p></li><li><p><code>"C++"</code> → <code>['c']</code></p></li></ul></td>
     <td><p><a href="./standard-analyzer"><code>standard</code></a> アナライザー</p></td>
     <td><p><a href="./whitespace-tokenizer"><code>whitespace</code></a> トークナイザーを使用し、<a href="./alphanumonly-filter"><code>alphanumonly</code></a> フィルターと組み合わせます。</p></td>
   </tr>
   <tr>
     <td><p>トークン化の不足</p></td>
     <td><p>複数単語からなるフレーズの一部を検索しても、フレーズ全体を含むドキュメントが返されません。</p></td>
     <td><p><code>"state-of-the-art"</code> → <code>['state-of-the-art']</code></p></td>
     <td><p><a href="./whitespace-tokenizer"><code>whitespace</code></a> トークナイザーを使用するアナライザー</p></td>
     <td><p>句読点とスペースで分割するには <a href="./standard-tokenizer"><code>standard</code></a> トークナイザーを使用し、カスタムの <a href="./regex-filter">regex</a> フィルターを使用します。</p></td>
   </tr>
   <tr>
     <td><p>言語の不一致</p></td>
     <td><p>特定の言語の検索結果が意味不明または存在しません。</p></td>
     <td><p>中国語テキスト：<code>"机器学习"</code> → <code>['机器学习']</code>（1 トークン）</p></td>
     <td><p><a href="./english-analyzer"><code>english</code></a> アナライザー</p></td>
     <td><p><a href="./chinese-analyzer"><code>chinese</code></a> などの言語固有のアナライザーを使用します。</p></td>
   </tr>
   <tr>
     <td><p>入力方法の不一致</p></td>
     <td><p>ユーザーはピンインを入力しますが、インデックスされたテキストは中国語の文字を使用しています。</p></td>
     <td><p>中国語テキスト：<code>"足球"</code>、クエリテキスト：<code>"zuqiu"</code></p></td>
     <td><p>中国語の文字のトークンのみを出力するアナライザー</p></td>
     <td><p><a href="./jieba-tokenizer"><code>jieba</code></a> トークナイザーと <a href="./pinyin-filter"><code>pinyin</code></a> フィルターを備えたカスタムアナライザーを使用します。</p></td>
   </tr>
</table>

## 最初の質問：アナライザーを選択する必要がありますか？\{#first-question-do-you-need-to-choose-an-analyzer}

多くのユースケースでは、特別な操作は必要ありません。該当するかどうかを確認しましょう。

### デフォルトの動作：`standard` アナライザー\{#default-behavior-standard-analyzer}

全文検索などのテキスト検索機能を使用するときにアナライザーを指定しない場合、Zilliz Cloud は自動的に [`standard`](./standard-analyzer) アナライザーを使用します。

`standard` アナライザーは次の処理を行います：

- スペースと句読点でテキストを分割します。

- すべてのトークンを小文字に変換します。

- 一般的な英語のストップワードの組み込みセットと、ほとんどの句読点を削除します。

**変換例**：

```plaintext
Input:  "The Milvus vector database is built for scale!"
Output: ['the', 'milvus', 'vector', 'database', 'is', 'built', 'scale']
```

### 判断基準：クイックチェック\{#decision-criteria-a-quick-check}

この表を使用して、デフォルトの `standard` アナライザーが要件を満たすかどうかをすばやく判断します。満たさない場合は、別のパスを選択する必要があります。

<table>
   <tr>
     <th><p>コンテンツ</p></th>
     <th><p>standard アナライザーで問題ありませんか？</p></th>
     <th><p>理由</p></th>
     <th><p>必要な対応</p></th>
   </tr>
   <tr>
     <td><p>英語のブログ投稿</p></td>
     <td><p>✅ はい</p></td>
     <td><p>デフォルトの動作で十分です。</p></td>
     <td><p>デフォルトを使用します（設定は不要です）。</p></td>
   </tr>
   <tr>
     <td><p>中国語のドキュメント</p></td>
     <td><p>❌ いいえ</p></td>
     <td><p>中国語の単語にはスペースがないため、1 つのトークンとして処理されます。</p></td>
     <td><p>組み込みの <a href="./chinese-analyzer"><code>chinese</code></a> アナライザーを使用します。</p></td>
   </tr>
   <tr>
     <td><p>アラビア語のドキュメント</p></td>
     <td><p>❌ いいえ</p></td>
     <td><p>アラビア語のテキストには、文字の異形、発音記号、タトゥイール、アラビア・インド数字、一般的なアラビア語のストップワードが含まれる場合があり、言語固有の処理が必要です。</p></td>
     <td><p>組み込みの <a href="./arabic-analyzer"><code>arabic</code></a> アナライザーを使用します。</p></td>
   </tr>
   <tr>
     <td><p>タイ語のドキュメント</p></td>
     <td><p>❌ いいえ</p></td>
     <td><p>タイ語のテキストは通常、単語間にスペースを使用しないため、言語固有の単語分割が必要です。</p></td>
     <td><p>組み込みの <a href="./thai-analyzer"><code>thai</code></a> アナライザーを使用します。</p></td>
   </tr>
   <tr>
     <td><p>技術ドキュメント</p></td>
     <td><p>❌ いいえ</p></td>
     <td><p><code>C++</code> などの用語から句読点が削除されます。</p></td>
     <td><p><a href="./whitespace-tokenizer"><code>whitespace</code></a> トークナイザーと <a href="./alphanumonly-filter"><code>alphanumonly</code></a> フィルターを備えたカスタムアナライザーを作成します。</p></td>
   </tr>
   <tr>
     <td><p>French/Spanish テキストなど、スペースで区切る言語</p></td>
     <td><p>⚠️ 場合による</p></td>
     <td><p>アクセント付き文字（<code>café</code> と <code>cafe</code>）が一致しない場合があります。</p></td>
     <td><p>より良い結果を得るには、<a href="./ascii-folding-filter"><code>asciifolding</code></a> を備えたカスタムアナライザーをお勧めします。</p></td>
   </tr>
   <tr>
     <td><p>多言語または不明な言語</p></td>
     <td><p>❌ いいえ</p></td>
     <td><p><code>standard</code> アナライザーには、異なる文字セットとトークン化ルールを処理するために必要な言語固有のロジックがありません。</p></td>
     <td><p>Unicode 対応のトークン化には、<a href="./icu-tokenizer"><code>icu</code></a> トークナイザーを備えたカスタムアナライザーを使用します。 </p><p>または、多言語コンテンツをより正確に処理するために、<a href="./multi-language-analyzers">多言語アナライザー</a> の構成や <a href="./language-identifier-tokenizer">言語識別子</a> の使用を検討してください。</p></td>
   </tr>
</table>

デフォルトの `standard` アナライザーが要件を満たせない場合は、別のアナライザーを実装する必要があります。2 つのパスがあります：

- [組み込みアナライザーを使用する](./choose-the-right-analyzer-for-your-use-case#path-a-use-built-in-analyzers) または

- [カスタムアナライザーを作成する](./choose-the-right-analyzer-for-your-use-case#path-b-create-a-custom-analyzer)

## パス A：組み込みアナライザーを使用する\{#path-a-use-built-in-analyzers}

組み込みアナライザーは、一般的な言語向けに事前設定されたソリューションです。デフォルトの standard アナライザーが完全に適合しない場合に、最も簡単に始められる方法です。

### 使用可能な組み込みアナライザー\{#available-built-in-analyzers}

<table>
   <tr>
     <th><p>アナライザー</p></th>
     <th><p>言語サポート</p></th>
     <th><p>コンポーネント</p></th>
     <th><p>備考</p></th>
   </tr>
   <tr>
     <td><p><a href="./standard-analyzer"><code>standard</code></a></p></td>
     <td><p>スペースで区切るほとんどの言語（英語、フランス語、ドイツ語、スペイン語など）</p></td>
     <td><ul><li><p>トークナイザー：<code>standard</code></p></li><li><p>フィルター：<code>lowercase</code></p></li></ul></td>
     <td><p>初期のテキスト処理向けの汎用アナライザーです。単一言語のシナリオでは、言語固有のアナライザー（<code>english</code> など）の方が優れたパフォーマンスを提供します。</p></td>
   </tr>
   <tr>
     <td><p><a href="./english-analyzer"><code>english</code></a></p></td>
     <td><p>英語専用（Dedicated）のアナライザーで、ステミングとストップワードの削除を適用し、英語の意味マッチングを向上させます。</p></td>
     <td><ul><li><p>トークナイザー：<code>standard</code></p></li><li><p>フィルター：<code>lowercase</code>、<code>stemmer</code>、<code>stop</code></p></li></ul></td>
     <td><p>英語のみのコンテンツでは、<code>standard</code> よりも推奨されます。</p></td>
   </tr>
   <tr>
     <td><p><a href="./chinese-analyzer"><code>chinese</code></a></p></td>
     <td><p>中国語</p></td>
     <td><ul><li><p>トークナイザー：<code>jieba</code></p></li><li><p>フィルター：<code>cnalphanumonly</code></p></li></ul></td>
     <td><p>現在、デフォルトでは簡体字中国語の辞書を使用しています。</p></td>
   </tr>
   <tr>
     <td><p><a href="./arabic-analyzer"><code>arabic</code></a></p></td>
     <td><p>アラビア語</p></td>
     <td><ul><li><p>トークナイザー：<code>standard</code></p></li><li><p>フィルター：<code>lowercase</code>、<code>decimaldigit</code>、<code>arabic_normalization</code>、<code>stemmer</code>、<code>stop</code></p></li></ul></td>
     <td><p>アラビア語テキストには、<code>standard</code> よりも推奨されます。</p></td>
   </tr>
   <tr>
     <td><p><a href="./thai-analyzer"><code>thai</code></a></p></td>
     <td><p>タイ語</p></td>
     <td><ul><li><p>トークナイザー：<code>thai</code></p></li><li><p>フィルター：<code>lowercase</code>、<code>decimaldigit</code>、<code>stop</code></p></li></ul></td>
     <td><p>タイ語テキストには、<code>standard</code> や空白ベースのトークン化よりも推奨されます。</p></td>
   </tr>
</table>

### 実装例\{#implementation-example}

組み込みアナライザーを使用するには、フィールドスキーマを定義するときに `analyzer_params` でそのタイプを指定するだけです。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
# Using built-in English analyzer
analyzer_params = {
    "type": "english"
}

# Applying analyzer config to target VARCHAR field in your collection schema
schema.add_field(
    field_name='text',
    datatype=DataType.VARCHAR,
    max_length=200,
    enable_analyzer=True,
    # highlight-next-line
    analyzer_params=analyzer_params,
)
```

</TabItem>

<TabItem value='java'>

```java
Map<String, Object> analyzerParams = new HashMap<>();
analyzerParams.put("type", "english");

schema.addField(AddFieldReq.builder()
        .fieldName("text")
        .dataType(DataType.VarChar)
        .maxLength(200)
        .enableAnalyzer(true)
        .analyzerParams(analyzerParams)
        .build());
```

</TabItem>

<TabItem value='go'>

```go
analyzerParams := map[string]any{"type": "english"}

schema.WithField(entity.NewField().
    WithName("text").
    WithDataType(entity.FieldTypeVarChar).
    WithMaxLength(200).
    WithEnableAnalyzer(true).
    WithAnalyzerParams(analyzerParams))
```

</TabItem>

<TabItem value='rust'>

```rust
let analyzer_params = serde_json::json!({"type": "english"});
let schema = CollectionSchema::new().add_field(FieldSchema::new()
    .name("text")
    .data_type(DataType::VarChar)
    .max_length(200)
    .enable_analyzer(true)
    .analyzer_params(analyzer_params));
```

</TabItem>

<TabItem value='c++'>

```cpp
nlohmann::json analyzer_params = {{"type", "english"}};
schema->AddField(milvus::FieldSchema("text", milvus::DataType::VARCHAR)
                     .WithMaxLength(200)
                     .EnableAnalyzer(true)
                     .WithAnalyzerParams(analyzer_params));
```

</TabItem>

<TabItem value='javascript'>

```javascript
const analyzer_params = { type: "english" };

const schema = [
  {
    name: "text",
    data_type: DataType.VarChar,
    max_length: 200,
    enable_analyzer: true,
    analyzer_params,
  },
];
```

</TabItem>

<TabItem value='csharp'>

```csharp
// Using built-in English analyzer
Dictionary<string, object> analyzerParams = new()
{
    ["type"] = "english"
};

// Applying analyzer config to target VARCHAR field in your collection schema
schema.Fields.Add(FieldSchema.CreateVarchar("text", 200, enableAnalyzer: true, analyzerParams: analyzerParams));
```

</TabItem>

<TabItem value='bash'>

```bash
export textField='{
  "fieldName": "text",
  "dataType": "VarChar",
  "elementTypeParams": {
    "max_length": 200,
    "enable_analyzer": true,
    "analyzer_params": "{\"type\":\"english\"}"
  }
}'
```

</TabItem>

</Tabs>

<Admonition type="info" icon="📘" title="Notes">

詳細な使用方法については、[全文検索](./full-text-search)、[テキストマッチ](./text-match)、または [フレーズマッチ](./phrase-match) を参照してください。

</Admonition>

## パス B：カスタムアナライザーを作成する\{#path-b-create-a-custom-analyzer}

[組み込みオプション](./choose-the-right-analyzer-for-your-use-case#available-built-in-analyzers) がニーズを満たさない場合は、トークナイザーと一連のフィルターを組み合わせてカスタムアナライザーを作成できます。これにより、テキスト処理パイプラインを完全に制御できます。

### ステップ 1：言語に基づいてトークナイザーを選択する\{#step-1-select-the-tokenizer-based-on-language}

コンテンツの主要言語に基づいてトークナイザーを選択します。

#### 西洋言語\{#western-languages}

スペースで区切る言語では、次のオプションを使用できます。

<table>
   <tr>
     <th><p>トークナイザー</p></th>
     <th><p>動作</p></th>
     <th><p>最適な用途</p></th>
     <th><p>例</p></th>
   </tr>
   <tr>
     <td><p><a href="./standard-tokenizer"><code>standard</code></a></p></td>
     <td><p>スペースと句読点に基づいてテキストを分割します</p></td>
     <td><p>一般的なテキスト、混在した句読点</p></td>
     <td><ul><li><p>入力：<code>"Hello, world! Visit example.com"</code></p></li><li><p>出力：<code>['Hello', 'world', 'Visit', 'example', 'com']</code></p></li></ul></td>
   </tr>
   <tr>
     <td><p><a href="./whitespace-tokenizer"><code>whitespace</code></a></p></td>
     <td><p>空白文字のみで分割します</p></td>
     <td><p>前処理済みのコンテンツ、ユーザーが書式設定したテキスト</p></td>
     <td><ul><li><p>入力：<code>"user_id = get_user_data()"</code></p></li><li><p>出力：<code>['user_id', '=', 'get_user_data()']</code></p></li></ul></td>
   </tr>
</table>

#### 東アジア言語\{#east-asian-languages}

単語間でスペースを一貫して使用しない言語では、適切な単語分割のために専用のトークナイザーが必要です：

##### 中国語\{#chinese}

<table>
   <tr>
     <th><p>トークナイザー</p></th>
     <th><p>動作</p></th>
     <th><p>最適な用途</p></th>
     <th><p>例</p></th>
   </tr>
   <tr>
     <td><p><a href="./jieba-tokenizer"><code>jieba</code></a></p></td>
     <td><p>インテリジェントアルゴリズムによる中国語の辞書ベースの分割</p></td>
     <td><p><strong>中国語コンテンツに推奨</strong> - 辞書とインテリジェントアルゴリズムを組み合わせ、中国語向けに特別に設計されています</p></td>
     <td><ul><li><p>入力：<code>"机器学习是人工智能的一个分支"</code></p></li><li><p>出力：<code>['机器', '学习', '是', '人工', '智能', '人工智能', '的', '一个', '分支']</code></p></li></ul></td>
   </tr>
   <tr>
     <td><p><a href="./lindera-tokenizer"><code>lindera</code></a></p></td>
     <td><p>中国語辞書（<a href="https://cc-cedict.org/wiki/">cc-cedict</a>）を使用した純粋な辞書ベースの形態素解析</p></td>
     <td><p><code>jieba</code> と比較して、中国語テキストをより汎用的な方法で処理します</p></td>
     <td><ul><li><p>入力：<code>"机器学习算法"</code></p></li><li><p>出力：<code>["机器", "学习", "算法"]</code></p></li></ul></td>
   </tr>
</table>

##### タイ語\{#thai}

ほとんどのタイ語テキストには、組み込みの [`thai`](./thai-analyzer) アナライザーを使用します。カスタムアナライザーパイプラインを構築する必要がある場合にのみ、スタンドアロンの [`thai`](./thai-tokenizer) トークナイザーを使用します。

<table>
   <tr>
     <th><p>トークナイザー</p></th>
     <th><p>動作</p></th>
     <th><p>最適な用途</p></th>
     <th><p>例</p></th>
   </tr>
   <tr>
     <td><p><a href="./thai-tokenizer"><code>thai</code></a></p></td>
     <td><p>タイ語テキストを単語トークンに分割し、空白と句読点のみのセグメントをフィルターで除外します</p></td>
     <td><p>タイ語または Thai/English 混在テキスト用のカスタムアナライザーパイプライン</p></td>
     <td><ul><li><p>入力：<code>"สวัสดี! ทดสอบ, ระบบ Milvus"</code></p></li><li><p>出力：<code>['สวัสดี', 'ทดสอบ', 'ระบบ', 'Zilliz Cloud']</code></p></li></ul></td>
   </tr>
</table>

##### 日本語と韓国語\{#japanese-and-korean}

<table>
   <tr>
     <th><p>言語</p></th>
     <th><p>トークナイザー</p></th>
     <th><p>辞書のオプション</p></th>
     <th><p>最適な用途</p></th>
     <th><p>例</p></th>
   </tr>
   <tr>
     <td><p>日本語</p></td>
     <td><p><a href="./lindera-tokenizer"><code>lindera</code></a></p></td>
     <td><p><a href="https://taku910.github.io/mecab/">ipadic</a>（汎用）、<a href="https://github.com/neologd/mecab-ipadic-neologd">ipadic-neologd</a>（現代語）、<a href="https://clrd.ninjal.ac.jp/unidic/">unidic</a>（学術）</p></td>
     <td><p>固有名詞を処理する形態素解析</p></td>
     <td><ul><li><p>入力：<code>"東京都渋谷区"</code></p></li><li><p>出力：<code>["東京", "都", "渋谷", "区"]</code></p></li></ul></td>
   </tr>
   <tr>
     <td><p>韓国語</p></td>
     <td><p><a href="./lindera-tokenizer"><code>lindera</code></a></p></td>
     <td><p><a href="https://bitbucket.org/eunjeon/mecab-ko-dic/src/master/">ko-dic</a></p></td>
     <td><p>韓国語の形態素解析</p></td>
     <td><ul><li><p>入力：<code>"안녕하세요"</code></p></li><li><p>出力：<code>["안녕", "하", "세요"]</code></p></li></ul></td>
   </tr>
</table>

#### 多言語または不明な言語\{#multilingual-or-unknown-languages}

ドキュメント内で言語が予測できない、または混在しているコンテンツの場合：

<table>
   <tr>
     <th><p>トークナイザー</p></th>
     <th><p>動作</p></th>
     <th><p>最適な用途</p></th>
     <th><p>例</p></th>
   </tr>
   <tr>
     <td><p><a href="./icu-tokenizer"><code>icu</code></a></p></td>
     <td><p>Unicode 対応のトークン化（International Components for Unicode）</p></td>
     <td><p>混在した文字体系、不明な言語、または単純なトークン化で十分な場合</p></td>
     <td><ul><li><p>入力：<code>"Hello 世界 مرحبا"</code></p></li><li><p>出力：<code>['Hello', ' ', '世界', ' ', 'مرحبا']</code></p></li></ul></td>
   </tr>
</table>

**icu を使用する場合**：

- 言語の識別が現実的でない混在言語。

- [多言語アナライザー](./multi-language-analyzers) または [言語識別子](./language-identifier-tokenizer) のオーバーヘッドを避けたい場合。

- コンテンツの主要言語が明確で、全体的な意味にほとんど寄与しない外国語の単語がときどき含まれる場合（例：時折ブランド名や日本語・フランス語の技術用語が含まれる英語テキスト）。

**代替アプローチ**：多言語コンテンツをより正確に処理するには、多言語アナライザーまたは言語識別子の使用を検討してください。詳細については、[多言語アナライザー](./multi-language-analyzers) または [言語識別子](./language-identifier-tokenizer) を参照してください。

### ステップ 2：精度を高めるフィルターを追加する\{#step-2-add-filters-for-precision}

[トークナイザーを選択](./choose-the-right-analyzer-for-your-use-case#step-1-select-the-tokenizer-based-on-language) した後、具体的な検索要件とコンテンツの特性に基づいてフィルターを適用します。

#### 一般的に使用されるフィルター\{#commonly-used-filters}

これらのフィルターは、スペースで区切るほとんどの言語構成（英語、フランス語、ドイツ語、スペイン語など）に不可欠であり、検索品質を大幅に向上させます。

<table>
   <tr>
     <th><p>フィルター</p></th>
     <th><p>動作</p></th>
     <th><p>使用する場合</p></th>
     <th><p>例</p></th>
   </tr>
   <tr>
     <td><p><a href="./lowercase-filter"><code>lowercase</code></a></p></td>
     <td><p>すべてのトークンを小文字に変換します</p></td>
     <td><p>汎用 - 大文字と小文字の区別があるすべての言語に適用されます</p></td>
     <td><ul><li><p>入力：<code>["Apple", "iPhone"]</code></p></li><li><p>出力：<code>[['apple'], ['iphone']]</code></p></li></ul></td>
   </tr>
   <tr>
     <td><p><a href="./stemmer-filter"><code>stemmer</code></a></p></td>
     <td><p>単語を語根形に還元します</p></td>
     <td><p>単語の屈折がある言語（英語、フランス語、ドイツ語など）</p></td>
     <td><p>英語の場合：</p><ul><li><p>入力：<code>["running", "runs", "ran"]</code></p></li><li><p>出力：<code>[['run'], ['run'], ['ran']]</code></p></li></ul></td>
   </tr>
   <tr>
     <td><p><a href="./stop-filter"><code>stop</code></a></p></td>
     <td><p>一般的な無意味な単語を削除します</p></td>
     <td><p>ほとんどの言語 - スペースで区切る言語に特に効果的です</p></td>
     <td><ul><li><p>入力：<code>["the", "quick", "brown", "fox"]</code></p></li><li><p>出力：<code>[[], ['quick'], ['brown'], ['fox']]</code></p></li></ul></td>
   </tr>
</table>

<Admonition type="info" icon="📘" title="Notes">

東アジア言語（中国語、日本語、韓国語など）の場合は、代わりに [言語固有のフィルター](./choose-the-right-analyzer-for-your-use-case#language-specific-filters) に注目してください。これらの言語は通常、テキスト処理に異なるアプローチを使用しており、ステミングの効果がほとんどない場合があります。

</Admonition>

#### テキスト正規化フィルター\{#text-normalization-filters}

これらのフィルターはテキストのばらつきを標準化し、マッチングの一貫性を向上させます。

<table>
   <tr>
     <th><p>フィルター</p></th>
     <th><p>動作</p></th>
     <th><p>使用する場合</p></th>
     <th><p>例</p></th>
   </tr>
   <tr>
     <td><p><a href="./ascii-folding-filter"><code>asciifolding</code></a></p></td>
     <td><p>アクセント付き文字を ASCII 相当の文字に変換します</p></td>
     <td><p>国際的なコンテンツ、ユーザー生成コンテンツ</p></td>
     <td><ul><li><p>入力：<code>["café", "naïve", "résumé"]</code></p></li><li><p>出力：<code>[['cafe'], ['naive'], ['resume']]</code></p></li></ul></td>
   </tr>
</table>

#### トークンフィルタリング\{#token-filtering}

文字の内容または長さに基づいて、保持するトークンを制御します。

<table>
   <tr>
     <th><p>フィルター</p></th>
     <th><p>動作</p></th>
     <th><p>使用する場合</p></th>
     <th><p>例</p></th>
   </tr>
   <tr>
     <td><p><a href="./remove-punct-filter"><code>removepunct</code></a></p></td>
     <td><p>句読点を含むトークンを削除します</p></td>
     <td><p><code>jieba</code>、<code>lindera</code>、<code>icu</code> トークナイザーの出力をクリーンアップします。これらのトークナイザーは句読点を単独のトークンとして返します。<code>don't</code> や <code>3.5kg</code> など、単語内に句読点を含むトークンは完全に削除されます。それらを保持するには、<a href="./regex-filter"><code>regex</code></a> フィルターを使用します</p></td>
     <td><ul><li><p>入力：<code>["Hello", "!", "world"]</code></p></li><li><p>出力：<code>[['Hello'], ['world']]</code></p></li><li><p>入力：<code>["don't", "buy"]</code></p></li><li><p>出力：<code>[['buy']]</code></p></li></ul></td>
   </tr>
   <tr>
     <td><p><a href="./alphanumonly-filter"><code>alphanumonly</code></a></p></td>
     <td><p>英字と数字のみを保持します</p></td>
     <td><p>技術コンテンツ、クリーンなテキスト処理</p></td>
     <td><ul><li><p>入力：<code>["user123", "test@email.com"]</code></p></li><li><p>出力：<code>[['user123'], ['test', 'email', 'com']]</code></p></li></ul></td>
   </tr>
   <tr>
     <td><p><a href="./length-filter"><code>length</code></a></p></td>
     <td><p>指定した長さの範囲外のトークンを削除します</p></td>
     <td><p>ノイズ（過度に長いトークン）をフィルターで除外します</p></td>
     <td><ul><li><p>入力：<code>["a", "very", "extraordinarily"]</code></p></li><li><p>出力：<code>[['a'], ['very'], []]</code>（<strong>max=10</strong> の場合）</p></li></ul></td>
   </tr>
   <tr>
     <td><p><a href="./regex-filter"><code>regex</code></a></p></td>
     <td><p>カスタムのパターンベースのフィルタリング</p></td>
     <td><p>ドメイン固有のトークン要件</p></td>
     <td><ul><li><p>入力：<code>["test123", "prod456"]</code></p></li><li><p>出力：<code>[[], ['prod456']]</code>（<strong>expr="^prod"</strong> の場合）</p></li></ul></td>
   </tr>
</table>

#### 言語固有のフィルター\{#language-specific-filters}

これらのフィルターは、特定の言語特性を処理します。

<table>
   <tr>
     <th><p>フィルター</p></th>
     <th><p>言語</p></th>
     <th><p>動作</p></th>
     <th><p>例</p></th>
   </tr>
   <tr>
     <td><p><a href="./decompounder-filter"><code>decompounder</code></a></p></td>
     <td><p>ドイツ語</p></td>
     <td><p>複合語を検索可能なコンポーネントに分割します</p></td>
     <td><ul><li><p>入力：<code>["dampfschifffahrt"]</code></p></li><li><p>出力：<code>[['dampf', 'schiff', 'fahrt']]</code></p></li></ul></td>
   </tr>
   <tr>
     <td><p><a href="./cnalphanumonly-filter">cnalphanumonly</a></p></td>
     <td><p>中国語</p></td>
     <td><p>中国語の文字と英数字を保持します</p></td>
     <td><ul><li><p>入力：<code>["Hello", "世界", "123", "!@#"]</code></p></li><li><p>出力：<code>[['Hello'], ['世界'], ['123'], []]</code></p></li></ul></td>
   </tr>
   <tr>
     <td><p><a href="./cncharonly-filter"><code>cncharonly</code></a></p></td>
     <td><p>中国語</p></td>
     <td><p>中国語の文字のみを保持します</p></td>
     <td><ul><li><p>入力：<code>["Hello", "世界", "123"]</code></p></li><li><p>出力：<code>[[], ['世界'], []]</code></p></li></ul></td>
   </tr>
   <tr>
     <td><p><a href="./pinyin-filter"><code>pinyin</code></a></p></td>
     <td><p>中国語</p></td>
     <td><p>中国語のトークンに対してピンインのトークン形式を出力します</p></td>
     <td><ul><li><p>入力：<code>["中文"]</code></p></li><li><p>出力：<code>[['中文', 'zhong', 'wen']]</code></p></li></ul></td>
   </tr>
</table>

### ステップ 3：組み合わせて実装する\{#step-3-combine-and-implement}

カスタムアナライザーを作成するには、`analyzer_params` ディクショナリーでトークナイザーとフィルターのリストを定義します。フィルターは、リストに記載された順序で適用されます。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
# Example: A custom analyzer for technical content
analyzer_params = {
    "tokenizer": "whitespace",
    "filter": ["lowercase", "alphanumonly"]
}

# Applying analyzer config to target VARCHAR field in your collection schema
schema.add_field(
    field_name='text',
    datatype=DataType.VARCHAR,
    max_length=200,
    enable_analyzer=True,
    # highlight-next-line
    analyzer_params=analyzer_params,
)
```

</TabItem>

<TabItem value='java'>

```java
Map<String, Object> analyzerParams = new HashMap<>();
analyzerParams.put("tokenizer", "whitespace");
analyzerParams.put("filter", Arrays.asList("lowercase", "alphanumonly"));

schema.addField(AddFieldReq.builder()
        .fieldName("text")
        .dataType(DataType.VarChar)
        .maxLength(200)
        .enableAnalyzer(true)
        .analyzerParams(analyzerParams)
        .build());
```

</TabItem>

<TabItem value='go'>

```go
analyzerParams := map[string]any{
    "tokenizer": "whitespace",
    "filter": []any{"lowercase", "alphanumonly"},
}

schema.WithField(entity.NewField().
    WithName("text").
    WithDataType(entity.FieldTypeVarChar).
    WithMaxLength(200).
    WithEnableAnalyzer(true).
    WithAnalyzerParams(analyzerParams))
```

</TabItem>

<TabItem value='rust'>

```rust
let analyzer_params = serde_json::json!({
    "tokenizer": "whitespace",
    "filter": ["lowercase", "alphanumonly"]
});
let schema = CollectionSchema::new().add_field(FieldSchema::new()
    .name("text")
    .data_type(DataType::VarChar)
    .max_length(200)
    .enable_analyzer(true)
    .analyzer_params(analyzer_params));
```

</TabItem>

<TabItem value='c++'>

```cpp
nlohmann::json analyzer_params = {
    {"tokenizer", "whitespace"},
    {"filter", {"lowercase", "alphanumonly"}}
};
schema->AddField(milvus::FieldSchema("text", milvus::DataType::VARCHAR)
                     .WithMaxLength(200)
                     .EnableAnalyzer(true)
                     .WithAnalyzerParams(analyzer_params));
```

</TabItem>

<TabItem value='javascript'>

```javascript
const analyzer_params = {
  tokenizer: "whitespace",
  filter: ["lowercase", "alphanumonly"],
};

const schema = [
  {
    name: "text",
    data_type: DataType.VarChar,
    max_length: 200,
    enable_analyzer: true,
    analyzer_params,
  },
];
```

</TabItem>

<TabItem value='csharp'>

```csharp
// Example: A custom analyzer for technical content
Dictionary<string, object> analyzerParams = new()
{
    ["tokenizer"] = "whitespace",
    ["filter"] = new List<object> { "lowercase", "alphanumonly" }
};

// Applying analyzer config to target VARCHAR field in your collection schema
schema.Fields.Add(FieldSchema.CreateVarchar("text", 200, enableAnalyzer: true, analyzerParams: analyzerParams));
```

</TabItem>

<TabItem value='bash'>

```bash
export textField='{
  "fieldName": "text",
  "dataType": "VarChar",
  "elementTypeParams": {
    "max_length": 200,
    "enable_analyzer": true,
    "analyzer_params": "{\"tokenizer\":\"whitespace\",\"filter\":[\"lowercase\",\"alphanumonly\"]}"
  }
}'
```

</TabItem>

</Tabs>

### 最終ステップ：`run_analyzer` でテストする\{#final-test-with-runanalyzer}

コレクションに適用する前に、必ず構成を検証してください。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
# Sample text to analyze
sample_text = "The Milvus vector database is built for scale!"

# Run analyzer with the defined configuration
result = client.run_analyzer(sample_text, analyzer_params)
print("Analyzer output:", result)
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import java.util.HashMap;
import java.util.Map;
import java.util.Arrays;
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.vector.request.RunAnalyzerReq;
import io.milvus.v2.service.vector.response.RunAnalyzerResp;
import java.util.ArrayList;
import java.util.List;

ConnectConfig config = ConnectConfig.builder().uri("YOUR_CLUSTER_ENDPOINT").token("YOUR_CLUSTER_TOKEN").build();
MilvusClientV2 client = new MilvusClientV2(config);

List<String> texts = new ArrayList<>();
texts.add("The Milvus vector database is built for scale!");
RunAnalyzerResp resp = client.runAnalyzer(RunAnalyzerReq.builder()
        .texts(texts)
        .analyzerParams(analyzerParams)
        .build());
System.out.println(resp.getResults());
```

</TabItem>

<TabItem value='go'>

```go
import (
    "context"
    "encoding/json"
    "fmt"

    "github.com/milvus-io/milvus/client/v3/entity"
    "github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx := context.Background()
client, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
    Address: "YOUR_CLUSTER_ENDPOINT",
    APIKey:  "YOUR_CLUSTER_TOKEN",
})
if err != nil {
    fmt.Println(err.Error())
}

bs, _ := json.Marshal(analyzerParams)
texts := []string{"The Milvus vector database is built for scale!"}
option := milvusclient.NewRunAnalyzerOption(texts...).
    WithAnalyzerParamsStr(string(bs))
result, err := client.RunAnalyzer(ctx, option)
if err != nil {
    fmt.Println(err.Error())
}

for _, r := range result {
    for _, token := range r.Tokens {
        fmt.Println("Analyzer output:", token.Text)
    }
}
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;
use serde_json::json;

    let resp = client.run_analyzer(RunAnalyzerRequest::builder()
        .texts(vec!["The Milvus vector database is built for scale!"])
        .analyzer_params(analyzer_params)
        .build()?).await?;
    println!("{:?}", resp.results());
```

</TabItem>

<TabItem value='c++'>

```cpp
#include "milvus/MilvusClientV2.h"
#include <iostream>

milvus::RunAnalyzerRequest request;
request.WithAnalyzerParams(analyzer_params);
request.AddText("The Milvus vector database is built for scale!");

milvus::RunAnalyzerResponse response;
status = client->RunAnalyzer(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
import { DataType, MilvusClient } from "@zilliz/milvus2-sdk-node";

const client = new MilvusClient({ address: "YOUR_CLUSTER_ENDPOINT", token: "YOUR_CLUSTER_TOKEN" });

const result = await client.runAnalyzer({
  text: "The Milvus vector database is built for scale!",
  analyzer_params,
});
console.log(result.results);
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2.Types;
using Milvus.Client.V2;
using Milvus.Client.V2.Requests.Utility;
using Milvus.Client.V2.Responses.Utility;
using System.Collections.Generic;

MilvusClientV2 client = new(new ConnectConfig
{
    Uri = "YOUR_CLUSTER_ENDPOINT",
    Username = "root",
    Password = "Milvus"
});

// Sample text to analyze
string sampleText = "The Milvus vector database is built for scale!";

// Run analyzer with the defined configuration
RunAnalyzerResp result = await client.RunAnalyzerAsync(new RunAnalyzerReq
{
    AnalyzerParams = analyzerParams,
    Texts = [sampleText]
});

Console.WriteLine("Analyzer output: " + string.Join(", ", result.Results.SelectMany(r => r.Tokens).Select(t => t.Token)));
```

</TabItem>

<TabItem value='bash'>

```bash
curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/common/run_analyzer" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
--data '{
  "text": ["The Milvus vector database is built for scale!"],
  "analyzerParams": "{\"type\": \"english\"}"
}'
```

</TabItem>

</Tabs>

確認すべき一般的な問題：

- **トークン化の過剰**：技術用語が正しく分割されない

- **トークン化の不足**：フレーズが適切に分割されない

- **トークンの欠落**：重要な用語がフィルタリングによって除外される

詳細な使用方法については、[run_analyzer](https://milvus.io/api-reference/pymilvus/v2.6.x/MilvusClient/CollectionSchema/run_analyzer.md) を参照してください。

## ユースケース別の推奨構成\{#recommended-configurations-by-use-case}

このセクションでは、Zilliz Cloud でアナライザーを使用する際の一般的なユースケース向けに、推奨されるトークナイザーとフィルターの構成を示します。コンテンツの種類と検索要件に最も適合する組み合わせを選択してください。

<Admonition type="info" icon="📘" title="Notes">

アナライザーをコレクションに適用する前に、[`run_analyzer`](https://milvus.io/api-reference/pymilvus/v2.6.x/MilvusClient/CollectionSchema/run_analyzer.md) を使用してテキスト分析のパフォーマンスをテストし、検証することをお勧めします。

</Admonition>

### アクセント記号を含む言語（フランス語、スペイン語、ドイツ語など）\{#languages-with-accent-marks-french-spanish-german-etc}

小文字変換、言語固有のステミング、ストップワードの削除を備えた `standard` トークナイザーを使用します。この構成は、`language` パラメーターと `stop_words` パラメーターを変更することで、他のヨーロッパの言語にも使用できます。

```python
# French example
analyzer_params = {
    "tokenizer": "standard",
    "filter": [
        "lowercase",
        "asciifolding",  # Handle accent marks
        {
            "type": "stemmer",
            "language": "french"
        },
        {
            "type": "stop",
            "stop_words": ["_french_"]
        }
    ]
}

# For other languages, modify the language parameter:
# "language": "spanish" for Spanish
# "language": "german" for German
# "stop_words": ["_spanish_"] or ["_german_"] accordingly
```

### 英語コンテンツ\{#english-content}

英語テキストを包括的にフィルタリングして処理する場合に使用します。組み込みの [`english`](./english-analyzer) アナライザーも使用できます：

```python
analyzer_params = {
    "tokenizer": "standard",
    "filter": [
        "lowercase",
        {
            "type": "stemmer",
            "language": "english"
        },
        {
            "type": "stop",
            "stop_words": ["_english_"]
        }
    ]
}

# Equivalent built-in shortcut:
analyzer_params = {
    "type": "english"
}
```

### 中国語コンテンツ\{#chinese-content}

`jieba` トークナイザーを使用し、中国語の文字、ラテン文字、数字のみを保持する文字フィルターを適用します。

```python
analyzer_params = {
    "tokenizer": "jieba",
    "filter": ["cnalphanumonly"]
}

# Equivalent built-in shortcut:
analyzer_params = {
    "type": "chinese"
}
```

<Admonition type="info" icon="📘" title="Notes">

簡体字中国語の場合、`cnalphanumonly` は中国語の文字、英数字、数字以外のすべてのトークンを削除します。これにより、句読点が検索品質に影響を与えるのを防ぎます。

</Admonition>

ユーザーがピンインを入力して中国語のテキストを検索する可能性がある場合は、組み込みの `chinese` アナライザーの代わりに、`jieba` トークナイザーと [`pinyin`](./pinyin-filter) フィルターを備えたカスタムアナライザーを使用します。

```python
analyzer_params = {
    "tokenizer": "jieba",
    "filter": ["pinyin"]
}
```

### 日本語コンテンツ\{#japanese-content}

日本語辞書とフィルターを備えた `lindera` トークナイザーを使用して、句読点をクリーンアップし、トークンの長さを制御します：

```python
analyzer_params = {
    "tokenizer": {
        "type": "lindera",
        "dict": "ipadic"  # Options: ipadic, ipadic-neologd, unidic
    },
    "filter": [
        "removepunct",  # Remove tokens containing punctuation
        {
            "type": "length",
            "min": 1,
            "max": 20
        }
    ]
}
```

### 韓国語コンテンツ\{#korean-content}

日本語と同様に、韓国語辞書を備えた `lindera` トークナイザーを使用します：

```json
analyzer_params = {
    "tokenizer": {
        "type": "lindera",
        "dict": "ko-dic"
    },
    "filter": [
        "removepunct",
        {
            "type": "length",
            "min": 1,
            "max": 20
        }
    ]
}
```

### 混在または多言語コンテンツ\{#mixed-or-multilingual-content}

複数の言語にまたがるコンテンツや、文字体系が予測できないコンテンツを扱う場合は、`icu` アナライザーから始めてください。この Unicode 対応アナライザーは、混在した文字体系と記号を効果的に処理します。

**基本的な多言語構成（ステミングなし）**：

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
analyzer_params = {
    "tokenizer": "icu",
    "filter": ["lowercase", "asciifolding"]
}
```

</TabItem>

<TabItem value='java'>

```java
Map<String, Object> analyzerParams = new HashMap<>();
analyzerParams.put("tokenizer", "icu");
analyzerParams.put("filter", Arrays.asList("lowercase", "asciifolding"));
```

</TabItem>

<TabItem value='go'>

```go
analyzerParams := map[string]any{
    "tokenizer": "icu",
    "filter": []any{"lowercase", "asciifolding"},
}
```

</TabItem>

<TabItem value='rust'>

```rust
let analyzer_params = serde_json::json!({
    "tokenizer": "icu",
    "filter": ["lowercase", "asciifolding"]
});
```

</TabItem>

<TabItem value='c++'>

```cpp
nlohmann::json analyzer_params = {
    {"tokenizer", "icu"},
    {"filter", {"lowercase", "asciifolding"}}
};
```

</TabItem>

<TabItem value='javascript'>

```javascript
const analyzer_params = {
  tokenizer: "icu",
  filter: ["lowercase", "asciifolding"],
};
```

</TabItem>

<TabItem value='csharp'>

```csharp
Dictionary<string, object> analyzerParams = new()
{
    ["tokenizer"] = "icu",
    ["filter"] = new List<object> { "lowercase", "asciifolding" }
};
```

</TabItem>

<TabItem value='bash'>

```bash
export analyzerParams='{
  "tokenizer": "icu",
  "filter": ["lowercase", "asciifolding"]
}'
```

</TabItem>

</Tabs>

**高度な多言語処理**：

言語ごとのトークン動作をより細かく制御するには：

- **多言語アナライザー** 構成を使用します。詳細については、[多言語アナライザー](./multi-language-analyzers) を参照してください。

- コンテンツに **言語識別子** を実装します。詳細については、[言語識別子](./language-identifier-tokenizer) を参照してください。


## テキスト検索機能と統合する\{#integrate-with-text-retrieval-features}

アナライザーを選択したら、Zilliz Cloud が提供するテキスト検索機能と統合できます。

- **全文検索**

    アナライザーは、スパースベクトルの生成を通じて BM25 ベースの全文検索に直接影響します。インデックス作成とクエリの両方で同じアナライザーを使用し、一貫したトークン化を確保します。言語固有のアナライザーは、通常、汎用のアナライザーよりも優れた BM25 スコアリングを提供します。実装の詳細については、[全文検索](./full-text-search) を参照してください。

- **テキストマッチ**

    テキストマッチ操作は、アナライザーの出力に基づいて、クエリとインデックス付けされたコンテンツの間で正確なトークンマッチングを実行します。実装の詳細については、[テキストマッチ](./text-match) を参照してください。

- **フレーズマッチ**

    フレーズマッチでは、フレーズの境界と意味を維持するために、複数単語の表現全体で一貫したトークン化が必要です。実装の詳細については、[フレーズマッチ](./phrase-match) を参照してください。

## Zilliz Cloud でアナライザーを構成してプレビューする\{#configure-and-preview-analyzers-in-zilliz-cloud}

Zilliz Cloud では、コードを記述せずに、[Zilliz Cloud コンソール](https://cloud.zilliz.com/) から直接テキストアナライザーを構成してテストできます。

<Supademo id="cmfxfue5c41ld10k86la66x1v" title=""  />

<Procedures>

1. 対象クラスターの **Overview** ページに移動します。

1. **Create コレクション** をクリックします。

1. コレクション名、ベクトルフィールド、varchar フィールドを設定します。

1. varchar フィールドの横にある **Settings** ボタンをクリックします。

1. **Analyzer** をオンにします。

1. アナライザーを構成します。

1. **Test** をクリックすると、アナライザーを適用した結果を確認できます。

1. **Save** をクリックします。

</Procedures>
