---
title: "CacheConfig | C++"
slug: /cpp/cpp/Client-CacheConfig
sidebar_label: "CacheConfig"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "このクラスは、プロセス内 SDK キャッシュを調整するための静的なエントリーポイントを提供します。スキーマキャッシュとコレクションタイムスタンプキャッシュはプロセス全体のシングルトンであり、コレクションごとのエントリーを保持する上限付き LRU を維持します。どちらもデフォルトでは `DEFAULT_CAPACITY`（4096）エントリーで、設定された容量を超えると、最も最近使用されていないエントリーをエビクトします。 | C++"
type: origin
token: shared-Client-CacheConfig
displayed_sidebar: cppSidebar

---

# CacheConfig

このクラスは、プロセス内 SDK キャッシュを調整するための静的なエントリーポイントを提供します。スキーマキャッシュとコレクションタイムスタンプキャッシュはプロセス全体のシングルトンであり、コレクションごとのエントリーを保持する上限付き LRU を維持します。どちらもデフォルトでは `DEFAULT_CAPACITY`（4096）エントリーで、設定された容量を超えると、最も最近使用されていないエントリーをエビクトします。

```cpp
class CacheConfig {
 public:
    static Status SetCapacity(size_t capacity);
    static size_t GetCapacity();
};
```

**メソッド：**

- `static Status SetCapacity(size_t capacity)`

    両方のキャッシュに対して、キャッシュされるコレクションスキーマとタイムスタンプの最大数を設定します。`capacity` は 0 より大きい必要があります。現在のサイズより小さくすると、エントリーが直ちにエビクトされます。容量が有効でない場合は、`INVALID_ARGUMENT` [Status](./Client-Status) を返します。

- `static size_t GetCapacity()`

    キャッシュされるコレクションスキーマとタイムスタンプの現在の最大数を返します。両方のキャッシュは、`SetCapacity()` を通じて設定した場合、同じ値を共有します。

**注記：**

- コレクションタイムスタンプキャッシュは、`SESSION` 整合性レベルを支えます。クライアントが追跡するコレクション数が設定された数を超えると、最も最近使用されていないタイムスタンプがエビクトされ、それらのコレクションの `SESSION` 読み取りは、後続の変更で新しいタイムスタンプが保存されるまで、結果整合性にフォールバックします。これは、両方のキャッシュを 4096 に制限する pymilvus と同じ動作です。
- 2つのキャッシュは意図的に1つの共有容量でサイズ設定されています。容量を増やすと、`SESSION` のカバレッジとスキーマの保持が同時に向上します。非常に大きな `SESSION` ワーキングセットを必要とする呼び出し元は、追加のスキーマメモリとコレクション数の兼ね合いを検討する必要があります。

## 例\{#example}

高負荷のワークロードを開始する前に共有キャッシュ容量を引き上げ、その後、値を読み戻します。

```cpp
#include "milvus/MilvusClientV2.h"

auto status = milvus::CacheConfig::SetCapacity(8192);
if (!status.IsOk()) {
    std::cerr << status.Message() << std::endl;
}

std::cout << "Cache capacity: " << milvus::CacheConfig::GetCapacity() << std::endl;
```
