---
title: "alterAlias() | Node.js"
slug: /node/node/Collections-alterAlias
sidebar_label: "alterAlias()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "この操作は、あるコレクションのエイリアスを別のコレクションに再割り当てします。 | Node.js"
type: docx
token: DXTLdtFCso7fo6xJHShc7XLpngh
sidebar_position: 1
keywords: 
  - ナレッジベース
  - 自然言語処理
  - AI チャットボット
  - コサイン距離
  - zilliz
  - zilliz cloud
  - クラウド
  - alterAlias()
  - nodejs30
displayed_sidebar: nodeSidebar

---

import Admonition from '@theme/Admonition';

# alterAlias()

この操作は、あるコレクションのエイリアスを別のコレクションに再割り当てします。

```javascript
await milvusClient.alterAlias(data)
```

## リクエスト構文\{#request-syntax}

```javascript
await milvusClient.alterAlias({
   alias: string,
   db_name: string
   collection_name: string,
   timeout?: number
 })
```

**パラメータ:**

<NextChannel action="exclude">

- **alias** (*string*) -

    **[REQUIRED]**

    コレクションのエイリアスです。なお、このエイリアスは事前に存在している必要があることに注意してください。

    <Admonition type="info" icon="📘" title="Notes">
    
    コレクションエイリアスは、コレクションに付ける追加の名前です。コレクションエイリアスは、コードに一切変更を加えずにアプリケーションを新しいコレクションに切り替えたい場合に便利です。
    
    Milvus では、コレクションエイリアスはグローバルに一意な識別子です。1 つのエイリアスは、厳密に 1 つのコレクションにのみ割り当てることができます。逆に、1 つのコレクションは複数のエイリアスを持つことができます。
    
    以下は、あるコレクションのエイリアスを別のコレクションに再割り当てする例です。
    
    `collection_1` と `collection_2` の 2 つのコレクションがあるとします。また、`bob` という名前のコレクションエイリアスがあり、これはもともと `collection_1` に割り当てられていました。
    
    - `collection_1` のエイリアス = ["bob"]
    
    - `collection_2` のエイリアス = []
    
    `alter_alias("collection_2", "bob")` を呼び出した後:
    
    - `collection_1` のエイリアス = []
    
    - `collection_2` のエイリアス = ["bob"]
    
    </Admonition>

- **db_name** (*string*) -

    対象のコレクションを保持するデータベースの名前です。

- **collection_name** (*string*) -

    **[REQUIRED]**

    エイリアスを再割り当てする対象のコレクションの名前です。

- **timeout** (*number*)  

    この操作のタイムアウト時間です。 

    これを **None** に設定すると、何らかの応答が到着した時点、またはエラーが発生した時点でこの操作はタイムアウトします。

</NextChannel>

<NextChannel action="include">

- **alias** (*string*)

    **[REQUIRED]**

    コレクションのエイリアスです。なお、このエイリアスは事前に存在している必要があることに注意してください。

    <Admonition type="info" icon="📘" title="Notes">
    
    コレクションエイリアスは、コレクションに付ける追加の名前です。コレクションエイリアスは、コードに一切変更を加えずにアプリケーションを新しいコレクションに切り替えたい場合に便利です。
    
    Milvus では、コレクションエイリアスはグローバルに一意な識別子です。1 つのエイリアスは、厳密に 1 つのコレクションにのみ割り当てることができます。逆に、1 つのコレクションは複数のエイリアスを持つことができます。
    
    以下は、あるコレクションのエイリアスを別のコレクションに再割り当てする例です。
    
    `collection_1` と `collection_2` の 2 つのコレクションがあるとします。また、`bob` という名前のコレクションエイリアスがあり、これはもともと `collection_1` に割り当てられていました。
    
    - `collection_1` のエイリアス = ["bob"]
    
    - `collection_2` のエイリアス = []
    
    `alter_alias("collection_2", "bob")` を呼び出した後:
    
    - `collection_1` のエイリアス = []
    
    - `collection_2` のエイリアス = ["bob"]
    
    </Admonition>

- **db_name** (*string*)

    対象のコレクションを保持するデータベースの名前です。

- **collection_name** (*string*)

    **[REQUIRED]**

    エイリアスを再割り当てする対象のコレクションの名前です。

- **timeout** (*number*)  

    この操作のタイムアウト時間です。 

    これを **None** に設定すると、何らかの応答が到着した時点、またはエラーが発生した時点でこの操作はタイムアウトします。

</NextChannel>

**戻り値:**

*Promise\<ResStatus\>*

このメソッドは、**ResStatus** オブジェクトに解決される promise を返します。

```javascript
{
    code: number,
    error_code: string | number,
    reason: string
}
```

**パラメータ:**

<NextChannel action="exclude">

- **code** (*number*) -

    操作結果を示すコードです。この操作が成功した場合は **0** のままです。

- **error_code** (*string* | *number*) -

    発生したエラーを示すエラーコードです。この操作が成功した場合は **Success** のままです。 

- **reason** (*string*) - 

    報告されたエラーの理由を示します。この操作が成功した場合は空文字列のままです。

</NextChannel>

<NextChannel action="include">

- **code** (*number*)

    操作結果を示すコードです。この操作が成功した場合は **0** のままです。

- **error_code** (*string* | *number*)

    発生したエラーを示すエラーコードです。この操作が成功した場合は **Success** のままです。 

- **reason** (*string*)

    報告されたエラーの理由を示します。この操作が成功した場合は空文字列のままです。

</NextChannel>

**例外:**

- **Error**

    この例外は、この操作中に何らかのエラーが発生した場合にスローされます。

## 例\{#example}

```javascript
const milvusClient = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});
const resStatus = await milvusClient.alterAlias({
   alias: 'my_collection_alias',
   collection_name: 'my_collection',
});
```
