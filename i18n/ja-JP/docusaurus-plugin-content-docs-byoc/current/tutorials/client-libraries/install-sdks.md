---
title: "SDK のインストール | BYOC"
slug: /install-sdks
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud は、マネージド Milvus ベクトルデータベースをサービスとして提供しています。クラスターへの接続を容易にする 6 つの SDK オプションがあります Python](./install-sdks#install-pymilvus-python-sdk), [Java](./install-sdks#install-java-sdk), [Go](./install-sdks#install-go-sdk), [Node.js](./install-sdks#install-nodejs-sdk), [C++](./install-sdks#install-c-sdk), [Rust. | BYOC"
type: origin
displayed_sidebar: default
token: cloud-install-sdks
sidebar_label: "SDK のインストール"
sidebar_position: 1
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/install-sdks/source.md"

---

import Admonition from '@theme/Admonition';

# SDK のインストール

Zilliz Cloud は、マネージド Milvus ベクトルデータベースをサービスとして提供しています。クラスターへの接続を容易にする 6 つの SDK オプションとして、[Python](./install-sdks#install-pymilvus-python-sdk)、[Java](./install-sdks#install-java-sdk)、[Go](./install-sdks#install-go-sdk)、[Node.js](./install-sdks#install-nodejs-sdk)、[C++](./install-sdks#install-c-sdk)、[Rust](./install-sdks#install-rust-sdk) があります。



<Admonition type="info" title="Notes">

- Zilliz Cloud は、バージョンの互換性を確保するためにクラスターを継続的にアップグレードします。詳細については、[Manage Organization Settings](/docs/byoc/organization-settings) ページを参照してください。SDK のバージョンの不一致により接続の問題が発生した場合は、表示されるプロンプトに従って互換性のある SDK バージョンに戻してください。メンテナンス後に通知しますので、その後は安心して SDK をアップグレードできます。

- 以下に示すすべての SDK には、安定版とベータ版の両方があります。安定版は一般的なクラスターを対象とし、ベータ版はベータクラスターに対応します。クラスターをベータ版にアップグレードした場合は、SDK もベータ版にアップグレードしていることを確認してください。

</Admonition>


## SDK の互換性\{#sdk-compatibility}

次の表に、各 Milvus バージョンに対応する互換性のある SDK バージョンを示します。

| **SDK** | **Milvus 3.0.x** | **Milvus 2.6.x** | **Milvus 2.5.x** |
| --- | --- | --- | --- |
| **Python SDK** | `3.0.3` | `2.6.17` | `2.5.18` |
| **Node.js SDK** | `3.0.6` | `2.6.17` | `2.5.13` |
| **Java SDK** | `3.0.12` | `2.6.24` | `2.5.15` |
| **Go SDK** | `3.0.0` | `2.6.5` | `2.5.6` |
| **C++ SDK** | `3.0.4` | `2.6.6` | -- |
| **Rust SDK** | `3.0.3` | `2.6.1` | -- |

## PyMilvus のインストール：Python SDK\{#install-pymilvus-python-sdk}

PyMilvus は Milvus の Python SDK です。[GitHub のソースコード](https://github.com/milvus-io/pymilvus) を参照してください。

<Admonition type="info" title="Notes">

インストールする前に、**Python** のバージョンが **3.8** を超えていることを確認してください。

</Admonition>

```bash
# Install or update PyMilvus to the latest v3.0.x
pip install --upgrade pymilvus==3.0.4

# Install the Model library for embedding operations (optional)
pip install pymilvus[model]

# Verify the installed version
python -c "from pymilvus import __version__; print(__version__)"
```

## Node.js SDK のインストール\{#install-nodejs-sdk}

Milvus の Node.js SDK には、**npm** または **yarn** を使用します。[GitHub のソースコード](https://github.com/milvus-io/milvus-sdk-node) を参照してください。

<Admonition type="info" title="Notes">

インストールする前に、**Node.js** のバージョンが **18** 以上であることを確認してください。

</Admonition>

```bash
npm install @zilliz/milvus2-sdk-node
# Alternatively,
yarn add @zilliz/milvus2-sdk-node

# Upgrade to the latest version
npm update @zilliz/milvus2-sdk-node
# Alternatively,
yarn upgrade @zilliz/milvus2-sdk-node

# Verify installation
npm list | grep @zilliz/milvus2-sdk-node
# or
yarn list | grep @zilliz/milvus2-sdk-node
```

この SDK は、CommonJS モジュールまたは ES6 モジュールとして使用できます。通常、`npm init` プロジェクトでは CommonJS を使用します。`npm init es6` のプロジェクトでは、ES6 が推奨されます。

```javascript
// Import the SDK as a CommonJS module
const { MilvusClient } = require("@zilliz/milvus2-sdk-node")

// Import the SDK as an ES6 module
import { MilvusClient } from "@zilliz/milvus2-sdk-node"
```

## Java SDK のインストール\{#install-java-sdk}

SDK を取得するには、Apache Maven または Gradle/Grails を使用します。[GitHub のソースコード](https://github.com/milvus-io/milvus-sdk-java) を参照してください。

- Apache Maven の場合は、`pom.xml` の依存関係に以下を追加します：

    ```xml
    <!-- Install the Java SDK compatible with Milvus v3.0.x -->
    <dependency>
        <groupId>io.milvus</groupId>
        <artifactId>milvus-sdk-java</artifactId>
        <version>3.0.15</version>
    </dependency>
    <!-- Optional: to use BulkWriter, also add -->
    <dependency>
        <groupId>io.milvus</groupId>
        <artifactId>milvus-sdk-java-bulkwriter</artifactId>
        <version>3.0.15</version>
    </dependency>
    ```

- Gradle/Grails, の場合は、次を実行します：

    ```bash
    # Install the Java SDK compatible with Milvus v3.0.x
    implementation 'io.milvus:milvus-sdk-java:3.0.15'
    # Optional: to use BulkWriter, also add
    implementation 'io.milvus:milvus-sdk-java-bulkwriter:3.0.15'
    ```

## Go SDK のインストール\{#install-go-sdk}

Go SDK は `go get` で利用できます。[GitHub のソースコード](https://github.com/milvus-io/milvus) を参照してください。

```bash
# Install the Go SDK compatible with Milvus v3.0.x
go get -u github.com/milvus-io/milvus/client/v3
```

## C++ SDK のインストール\{#install-c-sdk}

C++ SDK は次のように利用できます。[GitHub のソースコード](https://github.com/milvus-io/milvus-sdk-cpp) を参照してください。

```shell
# Install the C++ SDK (Milvus 3.0.x, release v3.0.7) from source
git clone https://github.com/milvus-io/milvus-sdk-cpp.git
cd milvus-sdk-cpp
git checkout v3.0.7
bash scripts/install_deps.sh
make

# install the sdk
make install       # install to /usr/local
```

```shell
# Install the C++ SDK (Milvus 3.0.x, release v3.0.7) with Conan
conan install . --build=missing -s build_type=Release
cmake --preset conan-release
cmake --build build/Release
```

```shell
# Alternative: consume the published C++ SDK package via Conan
# Add the Milvus Conan remote first (one-time)
conan remote add milvus-artifactor \
  https://milvus01.jfrog.io/artifactory/api/conan/default-conan-local2 \
  --force --allowed-packages "milvus-sdk-cpp/*"
conan install --requires="milvus-sdk-cpp/3.0.7@milvus/dev" --build=never
```

または、[GitHub Releases ページ](https://github.com/milvus-io/milvus-sdk-cpp/releases/tag/v3.0.4) からプラットフォーム用のビルド済みバイナリパッケージをダウンロードできます（アセット名は `libmilvus-3.0.4-<arch>-<OS>.deb`、`.rpm`、または `.tar.gz`）。

## Rust SDK のインストール\{#install-rust-sdk}

Milvus の Rust SDK には、[Cargo](https://crates.io/crates/milvus-sdk-rust) を使用します。ソースコードは [GitHub](https://github.com/milvus-io/milvus-sdk-rust) で参照できます。

```shell
# Add the Rust SDK to your Cargo.toml
[dependencies]
milvus-sdk-rust = "3.0.6"
```

## C# SDK のインストール\{#install-c-sdk-1}

```bash
# Install the C# SDK compatible with Milvus v3.0.x
dotnet add package Milvus.Client.V2 --version 3.0.3
```
