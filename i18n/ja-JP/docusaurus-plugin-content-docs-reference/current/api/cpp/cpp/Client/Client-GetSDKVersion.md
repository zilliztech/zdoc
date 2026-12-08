---
title: "GetSDKVersion() | C++"
slug: /cpp/cpp/Client-GetSDKVersion
sidebar_label: "GetSDKVersion()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、SDK のバージョンを返します。 | C++"
type: docx
token: ZPS0ddywzo9DObxXS9Rc7yornDc
sidebar_position: 7
keywords: 
  - k nearest neighbor algorithm
  - ANNS
  - ベクトル search
  - knn algorithm
  - zilliz
  - zilliz cloud
  - cloud
  - GetSDKVersion()
  - cppv30
displayed_sidebar: cppSidebar

---

# GetSDKVersion()

SDK のバージョンを取得します。

```cpp
Status GetSDKVersion(std::string& version)
```

**パラメータ:**

- **version** (*std::string&*)

    返される SDK バージョン番号を格納する変数を指定します。

## リクエスト構文\{#request-syntax}

```cpp
auto status = client->GetSDKVersion(version);
```

**リクエストメソッド:**

該当しません。この操作はバージョンを `std::string` 出力引数に書き込み、リクエストオブジェクトはありません。

**戻り値:**

*[Status](./Client-Status)*

`status.IsOk()` を参照して、処理の成功を確認します。

**エラー処理:**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を介して報告されます。SDK は内部例外を非 OK の [Status](./Client-Status) に変換します。パブリック API 呼び出しは例外をスローしません。失敗の詳細を確認するには、`status.IsOk()` と `status.Message()` を調べてください。[Status](./Client-Status) を参照してください。

## 例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

// print the SDK version
std::string version;
client->GetSDKVersion(version);
std::cout << "The CPP SDK version is: " << version << std::endl;
```
